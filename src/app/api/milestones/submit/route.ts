import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { milestoneSubmissionSchema } from "@/lib/validations";
import { logAudit } from "@/lib/audit";

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== "TALENT") {
      return NextResponse.json(
        { error: "Hanya talenta yang dapat menyerahkan hasil pekerjaan milestone" },
        { status: 403 }
      );
    }

    const body = await req.json();
    const parsed = milestoneSubmissionSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Data penyerahan tidak valid" },
        { status: 400 }
      );
    }

    const { milestoneId, submissionNotes, submissionUrl, submissionAttachment } = parsed.data;

    const milestone = await prisma.milestone.findUnique({
      where: { id: milestoneId },
      include: {
        contract: {
          include: {
            client: true,
            project: true,
          },
        },
      },
    });

    if (!milestone) {
      return NextResponse.json(
        { error: "Milestone tidak ditemukan" },
        { status: 404 }
      );
    }

    if (milestone.contract.talentId !== user.id) {
      return NextResponse.json(
        { error: "Anda bukan talenta yang ditugaskan untuk contract ini" },
        { status: 403 }
      );
    }

    const updated = await prisma.milestone.update({
      where: { id: milestoneId },
      data: {
        status: "SUBMITTED",
        submissionNotes,
        submissionUrl: submissionUrl || null,
        submissionAttachment: submissionAttachment || null,
      },
    });

    // Notify Client
    await prisma.notification.create({
      data: {
        userId: milestone.contract.clientId,
        title: "Pekerjaan Milestone Diserahkan! 🚀",
        message: `Talenta ${user.name} telah menyerahkan hasil pekerjaan untuk milestone "${milestone.title}". Silakan review dan beri persetujuan atau catatan revisi.`,
        type: "MILESTONE_SUBMITTED",
        link: `/projects/${milestone.projectId}`,
      },
    });

    await logAudit({
      userId: user.id,
      action: "MILESTONE_SUBMITTED",
      entityType: "Milestone",
      entityId: milestone.id,
      details: { submissionNotes },
    });

    return NextResponse.json({
      success: true,
      milestone: updated,
      message: "Hasil pekerjaan milestone berhasil diserahkan ke klien!",
    });
  } catch (error) {
    console.error("Submit milestone error:", error);
    return NextResponse.json(
      { error: "Gagal menyerahkan milestone" },
      { status: 500 }
    );
  }
}
