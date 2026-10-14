import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { milestoneReviewSchema } from "@/lib/validations";
import { releaseMilestonePayout } from "@/lib/payment";
import { logAudit } from "@/lib/audit";

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== "CLIENT") {
      return NextResponse.json(
        { error: "Hanya klien yang dapat mereview milestone" },
        { status: 403 }
      );
    }

    const body = await req.json();
    const parsed = milestoneReviewSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Data review tidak valid" },
        { status: 400 }
      );
    }

    const { milestoneId, action, revisionNotes } = parsed.data;

    const milestone = await prisma.milestone.findUnique({
      where: { id: milestoneId },
      include: {
        contract: {
          include: {
            client: true,
            talent: true,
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

    if (milestone.contract.clientId !== user.id) {
      return NextResponse.json(
        { error: "Anda bukan pemilik project untuk milestone ini" },
        { status: 403 }
      );
    }

    if (action === "APPROVE") {
      const payoutResult = await releaseMilestonePayout(milestoneId, user.id);

      await logAudit({
        userId: user.id,
        action: "MILESTONE_APPROVE",
        entityType: "Milestone",
        entityId: milestone.id,
        details: { amount: milestone.amount, isCompleted: payoutResult.isContractCompleted },
      });

      return NextResponse.json({
        success: true,
        action: "APPROVED",
        isContractCompleted: payoutResult.isContractCompleted,
        message: "Milestone berhasil disetujui! Dana telah dicairkan ke saldo talenta.",
      });
    } else {
      // REQUEST_REVISION
      if (!revisionNotes || revisionNotes.trim().length < 5) {
        return NextResponse.json(
          { error: "Harap masukkan catatan detail perbaikan revisi minimal 5 karakter" },
          { status: 400 }
        );
      }

      const updated = await prisma.milestone.update({
        where: { id: milestoneId },
        data: {
          status: "REVISION_REQUESTED",
          revisionNotes,
        },
      });

      // Notify Talent
      await prisma.notification.create({
        data: {
          userId: milestone.contract.talentId,
          title: "Permintaan Revisi Milestone ✍️",
          message: `Klien meminta revisi untuk milestone "${milestone.title}": "${revisionNotes}". Silakan lakukan perbaikan dan serahkan kembali.`,
          type: "REVISION_REQUESTED",
          link: `/projects/${milestone.projectId}`,
        },
      });

      await logAudit({
        userId: user.id,
        action: "MILESTONE_REVISION",
        entityType: "Milestone",
        entityId: milestone.id,
        details: { revisionNotes },
      });

      return NextResponse.json({
        success: true,
        action: "REVISION_REQUESTED",
        milestone: updated,
        message: "Permintaan revisi berhasil dikirim ke talenta.",
      });
    }
  } catch (error: any) {
    console.error("Milestone review error:", error);
    return NextResponse.json(
      { error: error?.message || "Gagal memproses review milestone" },
      { status: 500 }
    );
  }
}
