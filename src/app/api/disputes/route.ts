import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { disputeSchema } from "@/lib/validations";
import { logAudit } from "@/lib/audit";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    let where: any = {};
    if (user.role !== "ADMIN") {
      where = {
        OR: [{ initiatorId: user.id }, { respondentId: user.id }],
      };
    }

    const disputes = await prisma.dispute.findMany({
      where,
      include: {
        contract: {
          include: {
            project: true,
            client: { select: { id: true, name: true, email: true } },
            talent: { select: { id: true, name: true, email: true } },
          },
        },
        milestone: true,
        initiator: { select: { id: true, name: true, role: true } },
        respondent: { select: { id: true, name: true, role: true } },
        resolvedByAdmin: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ success: true, disputes });
  } catch (error) {
    console.error("Disputes GET error:", error);
    return NextResponse.json({ error: "Gagal memuat sengketa/dispute" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json();
    const parsed = disputeSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Data dispute tidak valid" },
        { status: 400 }
      );
    }

    const { contractId, milestoneId, reason, description, evidenceUrl } = parsed.data;
    if (reason.length > 200 || description.length > 5000 ||
        (evidenceUrl && (evidenceUrl.length > 2000 || !/^https?:\/\//i.test(evidenceUrl)))) {
      return NextResponse.json({ error: "Detail sengketa terlalu panjang atau URL bukti tidak valid" }, { status: 400 });
    }

    const contract = await prisma.contract.findUnique({
      where: { id: contractId },
    });

    if (!contract) {
      return NextResponse.json({ error: "Kontrak tidak ditemukan" }, { status: 404 });
    }

    if (contract.clientId !== user.id && contract.talentId !== user.id) {
      return NextResponse.json({ error: "Kontrak tidak ditemukan" }, { status: 404 });
    }
    if (contract.status !== "ACTIVE") {
      return NextResponse.json({ error: "Kontrak tidak aktif atau sudah disengketakan" }, { status: 409 });
    }
    if (!milestoneId || !(await prisma.milestone.findFirst({
      where: { id: milestoneId, contractId: contract.id, status: { not: "APPROVED" } },
      select: { id: true },
    }))) {
      return NextResponse.json({ error: "Milestone tidak valid untuk kontrak ini" }, { status: 400 });
    }
    if (await prisma.dispute.count({ where: { contractId, status: { in: ["OPEN", "UNDER_REVIEW"] } } })) {
      return NextResponse.json({ error: "Sengketa kontrak masih aktif" }, { status: 409 });
    }
    const respondentId = contract.clientId === user.id ? contract.talentId : contract.clientId;

    const dispute = await prisma.$transaction(async (tx) => {
      const claim = await tx.contract.updateMany({
        where: { id: contractId, status: "ACTIVE" }, data: { status: "DISPUTED" },
      });
      if (claim.count !== 1) return null;
      if (await tx.dispute.count({ where: { contractId, status: { in: ["OPEN", "UNDER_REVIEW"] } } })) return null;
      return tx.dispute.create({ data: {
        contractId, milestoneId, initiatorId: user.id, respondentId,
        reason, description, evidenceUrl: evidenceUrl || null, status: "OPEN",
      } });
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    if (!dispute) return NextResponse.json({ error: "Sengketa sudah aktif" }, { status: 409 });
    try {
    // Notification and audit failure must not roll back an already committed hold.
    const admins = await prisma.user.findMany({ where: { role: "ADMIN" } });
    for (const admin of admins) {
      await prisma.notification.create({
        data: {
          userId: admin.id,
          title: "Sengketa/Dispute Baru Perlu Mediasi",
          message: `${user.name} mengajukan dispute untuk kontrak ${contractId}: "${reason}"`,
          type: "DISPUTE_OPENED",
          link: "/dashboard/admin",
        },
      });
    }

    await logAudit({
      userId: user.id,
      action: "DISPUTE_RAISED",
      entityType: "Dispute",
      entityId: dispute.id,
      details: { contractId, reason },
    });

    } catch (error) { console.error("Dispute notification/audit failed", error); }

    return NextResponse.json({
      success: true,
      dispute,
      message: "Laporan dispute berhasil dikirim ke tim mediasi Solusiku.",
    });
  } catch (error) {
    console.error("Disputes POST error:", error);
    return NextResponse.json({ error: "Gagal membuat dispute" }, { status: 500 });
  }
}

// ADMIN RESOLVE DISPUTE
export async function PUT(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== "ADMIN") {
      return NextResponse.json({ error: "Hanya Admin yang dapat memediasi sengketa" }, { status: 403 });
    }

    const body = await req.json();
    const { disputeId, resolutionNotes, resolutionStatus, refundAmount } = body;

    if (typeof disputeId !== "string" || !disputeId ||
        !["RESOLVED", "DISMISSED"].includes(resolutionStatus) ||
        typeof resolutionNotes !== "string" || resolutionNotes.trim().length < 5 ||
        Number(refundAmount ?? 0) !== 0) {
      return NextResponse.json({ error: "Resolusi tidak valid. Refund/payout belum tersedia; hanya mediasi tanpa transfer dana." }, { status: 400 });
    }
    const dispute = await prisma.dispute.findUnique({
      where: { id: disputeId },
      include: { contract: true },
    });

    if (!dispute) {
      return NextResponse.json({ error: "Dispute tidak ditemukan" }, { status: 404 });
    }

    if (!["OPEN", "UNDER_REVIEW"].includes(dispute.status)) {
      return NextResponse.json({ error: "Sengketa sudah diselesaikan" }, { status: 409 });
    }
    const resolved = await prisma.$transaction(async (tx) => {
      const claim = await tx.dispute.updateMany({
        where: { id: disputeId, status: { in: ["OPEN", "UNDER_REVIEW"] } },
        data: { status: resolutionStatus, resolutionNotes: resolutionNotes.trim(),
          resolvedByAdminId: user.id, refundAmount: 0, resolvedAt: new Date() },
      });
      if (claim.count !== 1) return null;
      const active = await tx.dispute.count({ where: { contractId: dispute.contractId,
        status: { in: ["OPEN", "UNDER_REVIEW"] } } });
      if (!active) await tx.contract.updateMany({
        where: { id: dispute.contractId, status: "DISPUTED" }, data: { status: "ACTIVE" },
      });
      return tx.dispute.findUnique({ where: { id: disputeId } });
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    if (!resolved) return NextResponse.json({ error: "Sengketa berubah. Muat ulang." }, { status: 409 });

    try {
    // Notify parties
    await prisma.notification.create({
      data: {
        userId: dispute.initiatorId,
        title: "Hasil Mediasi Sengketa",
        message: `Admin telah menyelesaikan mediasi: ${resolutionNotes}`,
        type: "DISPUTE_OPENED",
        link: "/dashboard/client",
      },
    });

    await prisma.notification.create({
      data: {
        userId: dispute.respondentId,
        title: "Hasil Mediasi Sengketa",
        message: `Admin telah menyelesaikan mediasi: ${resolutionNotes}`,
        type: "DISPUTE_OPENED",
        link: "/dashboard/talent",
      },
    });

    await logAudit({
      userId: user.id,
      action: "DISPUTE_RESOLVED",
      entityType: "Dispute",
      entityId: dispute.id,
      details: { resolutionStatus, refundAmount: 0 },
    });

    } catch (error) { console.error("Resolution notification/audit failed", error); }

    return NextResponse.json({
      success: true,
      dispute: resolved,
      message: "Sengketa berhasil diselesaikan oleh admin.",
    });
  } catch (error) {
    console.error("Disputes PUT error:", error);
    return NextResponse.json({ error: "Gagal memproses resolusi sengketa" }, { status: 500 });
  }
}
