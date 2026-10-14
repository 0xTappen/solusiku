import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { proposalSchema } from "@/lib/validations";
import { PLATFORM_FEE_PERCENT } from "@/lib/payment";
import { logAudit } from "@/lib/audit";

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== "TALENT") {
      return NextResponse.json(
        { error: "Hanya talenta yang dapat mengajukan penawaran/proposal" },
        { status: 403 }
      );
    }

    const body = await req.json();
    const parsed = proposalSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Data proposal tidak valid" },
        { status: 400 }
      );
    }

    const { projectId, coverLetter, proposedBudget, proposedDuration, aiAssisted, milestonesPlan } = parsed.data;

    const project = await prisma.project.findUnique({
      where: { id: projectId },
      include: { client: true },
    });

    if (!project) {
      return NextResponse.json(
        { error: "Project tidak ditemukan" },
        { status: 404 }
      );
    }

    if (project.status !== "OPEN") {
      return NextResponse.json(
        { error: "Project ini sudah tidak menerima proposal baru" },
        { status: 400 }
      );
    }

    // Check if talent already submitted
    const existing = await prisma.proposal.findUnique({
      where: {
        projectId_talentId: {
          projectId,
          talentId: user.id,
        },
      },
    });

    if (existing) {
      return NextResponse.json(
        { error: "Anda sudah mengajukan proposal untuk project ini" },
        { status: 409 }
      );
    }

    const proposal = await prisma.proposal.create({
      data: {
        projectId,
        talentId: user.id,
        coverLetter,
        proposedBudget,
        proposedDuration,
        aiAssisted,
        milestonesPlan,
        status: "PENDING",
      },
    });

    // Notify client
    await prisma.notification.create({
      data: {
        userId: project.clientId,
        title: "Proposal Baru Masuk!",
        message: `${user.name} mengajukan penawaran sebesar Rp ${proposedBudget.toLocaleString("id-ID")} untuk project "${project.title}".`,
        type: "PROPOSAL_RECEIVED",
        link: `/projects/${project.id}`,
      },
    });

    return NextResponse.json({
      success: true,
      proposal,
      message: "Proposal berhasil dikirimkan!",
    });
  } catch (error) {
    console.error("Submit proposal error:", error);
    return NextResponse.json(
      { error: "Gagal mengirim proposal" },
      { status: 500 }
    );
  }
}

// ACCEPT PROPOSAL -> FORMS CONTRACT & MILESTONES
export async function PUT(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== "CLIENT") {
      return NextResponse.json(
        { error: "Hanya klien pemilik project yang dapat memilih talenta" },
        { status: 403 }
      );
    }

    const body = await req.json();
    const { proposalId } = body;

    const proposal = await prisma.proposal.findUnique({
      where: { id: proposalId },
      include: {
        project: true,
        talent: true,
      },
    });

    if (!proposal) {
      return NextResponse.json(
        { error: "Proposal tidak ditemukan" },
        { status: 404 }
      );
    }

    if (proposal.project.clientId !== user.id) {
      return NextResponse.json(
        { error: "Anda bukan pemilik project ini" },
        { status: 403 }
      );
    }

    const totalAmount = proposal.proposedBudget;
    const platformFee = Math.round(totalAmount * PLATFORM_FEE_PERCENT);
    const talentEarnings = totalAmount - platformFee;

    // 1. Update proposal status to ACCEPTED
    await prisma.proposal.update({
      where: { id: proposal.id },
      data: { status: "ACCEPTED" },
    });

    // 2. Reject other proposals for this project
    await prisma.proposal.updateMany({
      where: {
        projectId: proposal.projectId,
        id: { not: proposal.id },
      },
      data: { status: "REJECTED" },
    });

    // 3. Update project status to IN_PROGRESS and assign selectedTalentId
    await prisma.project.update({
      where: { id: proposal.projectId },
      data: {
        status: "IN_PROGRESS",
        selectedTalentId: proposal.talentId,
      },
    });

    // 4. Create Contract
    const contract = await prisma.contract.create({
      data: {
        projectId: proposal.projectId,
        clientId: user.id,
        talentId: proposal.talentId,
        proposalId: proposal.id,
        totalAmount,
        platformFee,
        talentEarnings,
        status: "ACTIVE",
      },
    });

    // 5. Create Milestones from plan or standard default 2-milestone structure
    let parsedPlan: any[] = [];
    if (proposal.milestonesPlan) {
      try {
        parsedPlan = JSON.parse(proposal.milestonesPlan);
      } catch (e) {
        console.warn("Could not parse milestonesPlan:", e);
      }
    }

    if (parsedPlan && parsedPlan.length > 0) {
      for (let i = 0; i < parsedPlan.length; i++) {
        const item = parsedPlan[i];
        const pct = item.amountPercentage || Math.round(100 / parsedPlan.length);
        const milestoneAmount = Math.round((totalAmount * pct) / 100);
        await prisma.milestone.create({
          data: {
            contractId: contract.id,
            projectId: proposal.projectId,
            title: item.title || `Milestone ${i + 1}`,
            description: item.description || `Pelaksanaan pekerjaan fase ${i + 1}`,
            order: i + 1,
            amount: milestoneAmount,
            status: "PENDING",
          },
        });
      }
    } else {
      // Default 2 milestones (50% - 50%)
      const half = Math.round(totalAmount / 2);
      await prisma.milestone.create({
        data: {
          contractId: contract.id,
          projectId: proposal.projectId,
          title: "Milestone 1: Perancangan Fondasi & Mockup Awal",
          description: "Desain sistem, persiapan arsitektur data, dan validasi spesifikasi dengan klien.",
          order: 1,
          amount: half,
          status: "PENDING",
        },
      });

      await prisma.milestone.create({
        data: {
          contractId: contract.id,
          projectId: proposal.projectId,
          title: "Milestone 2: Implementasi Fitur, Testing & Serah Terima",
          description: "Pengembangan fitur menyeluruh, integrasi, pelatihan singkat, dan penyerahan hasil.",
          order: 2,
          amount: totalAmount - half,
          status: "PENDING",
        },
      });
    }

    // 6. Notify Talent
    await prisma.notification.create({
      data: {
        userId: proposal.talentId,
        title: "Selamat! Proposal Anda Diterima 🎉",
        message: `Klien ${user.name} telah menerima proposal Anda untuk project "${proposal.project.title}". Kontrak dan milestone telah dibuat.`,
        type: "PROPOSAL_ACCEPTED",
        link: `/projects/${proposal.projectId}`,
      },
    });

    await logAudit({
      userId: user.id,
      action: "PROPOSAL_ACCEPTED",
      entityType: "Contract",
      entityId: contract.id,
      details: { talentId: proposal.talentId, totalAmount },
    });

    return NextResponse.json({
      success: true,
      contractId: contract.id,
      message: "Talenta berhasil dipilih! Kontrak dan milestone telah aktif.",
    });
  } catch (error) {
    console.error("Accept proposal error:", error);
    return NextResponse.json(
      { error: "Gagal memproses persetujuan proposal" },
      { status: 500 }
    );
  }
}
