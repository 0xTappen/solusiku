import { NextResponse } from "next/server";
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

    const contract = await prisma.contract.findUnique({
      where: { id: contractId },
    });

    if (!contract) {
      return NextResponse.json({ error: "Kontrak tidak ditemukan" }, { status: 404 });
    }

    const respondentId = contract.clientId === user.id ? contract.talentId : contract.clientId;

    const dispute = await prisma.dispute.create({
      data: {
        contractId,
        milestoneId: milestoneId || null,
        initiatorId: user.id,
        respondentId,
        reason,
        description,
        evidenceUrl: evidenceUrl || null,
        status: "OPEN",
      },
    });

    // Mark contract as disputed
    await prisma.contract.update({
      where: { id: contractId },
      data: { status: "DISPUTED" },
    });

    // Notify Admins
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

    const dispute = await prisma.dispute.findUnique({
      where: { id: disputeId },
      include: { contract: true },
    });

    if (!dispute) {
      return NextResponse.json({ error: "Dispute tidak ditemukan" }, { status: 404 });
    }

    const resolved = await prisma.dispute.update({
      where: { id: disputeId },
      data: {
        status: resolutionStatus || "RESOLVED",
        resolutionNotes,
        resolvedByAdminId: user.id,
        refundAmount: Number(refundAmount) || 0,
        resolvedAt: new Date(),
      },
    });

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
      details: { resolutionStatus, refundAmount },
    });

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
