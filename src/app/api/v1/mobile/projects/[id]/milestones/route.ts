import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { releaseMilestonePayout } from "@/lib/payment";
import { dispatchNotificationPush } from "@/lib/mobile/push";
import {
  apiError,
  authenticateMobile,
  failure,
  paginated,
  single,
} from "@/lib/mobile/http";
export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const a = await authenticateMobile(request);
    if ("response" in a) return a.response;
    const { id } = await context.params;
    const project = await prisma.project.findUnique({
      where: { id },
      select: {
        id: true,
        status: true,
        clientId: true,
        selectedTalentId: true,
        contracts: { select: { clientId: true, talentId: true } },
      },
    });
    if (
      !project ||
      !(
        project.clientId === a.user.id ||
        project.selectedTalentId === a.user.id ||
        project.contracts.some(
          (c) => c.clientId === a.user.id || c.talentId === a.user.id,
        )
      )
    )
      return failure(404, "NOT_FOUND", "Project not found.");
    const u = new URL(request.url),
      page = Number(u.searchParams.get("page") ?? 1),
      limit = Number(u.searchParams.get("limit") ?? 12);
    if (
      !Number.isSafeInteger(page) ||
      page < 1 ||
      !Number.isSafeInteger(limit) ||
      limit < 1 ||
      limit > 50
    )
      return failure(400, "VALIDATION_ERROR", "Invalid pagination.");
    const where = { projectId: id };
    const [rows, total] = await prisma.$transaction([
      prisma.milestone.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { order: "asc" },
        select: {
          id: true,
          title: true,
          description: true,
          order: true,
          amount: true,
          dueDate: true,
          status: true,
          submissionNotes: true,
          submissionUrl: true,
          createdAt: true,
          updatedAt: true,
        },
      }),
      prisma.milestone.count({ where }),
    ]);
    return paginated(
      rows.map((r) => ({
        ...r,
        amount: Math.round(r.amount),
        dueDate: r.dueDate?.toISOString() ?? null,
        createdAt: r.createdAt.toISOString(),
        updatedAt: r.updatedAt.toISOString(),
      })),
      page,
      limit,
      total,
    );
  } catch (e) {
    return apiError(e);
  }
}

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const auth = await authenticateMobile(request);
    if ("response" in auth) return auth.response;
    const { id } = await context.params;
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object" || Array.isArray(body) ||
        typeof body.milestoneId !== "string" || !body.milestoneId.trim() ||
        !["PAY", "SUBMIT", "APPROVE"].includes(body.action))
      return failure(400, "VALIDATION_ERROR", "Valid milestoneId and action are required.");

    const milestone = await prisma.milestone.findFirst({
      where: { id: body.milestoneId, projectId: id },
      include: {
        contract: { select: { id: true, status: true, clientId: true, talentId: true } },
      },
    });
    if (!milestone) return failure(404, "NOT_FOUND", "Milestone not found.");
    if (milestone.contract.clientId !== auth.user.id && milestone.contract.talentId !== auth.user.id)
      return failure(404, "NOT_FOUND", "Milestone not found.");
    if (body.action === "PAY")
      return failure(400, "USE_CHECKOUT", "Use the verified Midtrans checkout endpoint. No deposit was made.");
    if (milestone.contract.status !== "ACTIVE" ||
        await prisma.dispute.count({ where: { contractId: milestone.contractId, status: { in: ["OPEN", "UNDER_REVIEW"] } } }))
      return failure(409, "DISPUTE_HOLD", "This contract is disputed. Milestone actions are on hold.");

    if (body.action === "SUBMIT") {
      if (auth.user.role !== "TALENT" || milestone.contract.talentId !== auth.user.id)
        return failure(403, "FORBIDDEN", "Only the assigned talent can submit deliverables.");
      if (milestone.status !== "FUNDED" && milestone.status !== "REVISION_REQUESTED")
        return failure(409, "CONFLICT", "Milestone must be funded or awaiting revision.");
      if (body.submissionUrl !== undefined &&
          (typeof body.submissionUrl !== "string" || body.submissionUrl.length > 2000))
        return failure(400, "VALIDATION_ERROR", "Invalid submission URL.");
      if (body.submissionNotes !== undefined &&
          (typeof body.submissionNotes !== "string" || body.submissionNotes.length > 5000))
        return failure(400, "VALIDATION_ERROR", "Invalid submission notes.");
      const result = await prisma.$transaction(async (tx) => {
        const contract = await tx.contract.findUnique({ where: { id: milestone.contractId }, select: { status: true } });
        if (contract?.status !== "ACTIVE" ||
            await tx.dispute.count({ where: { contractId: milestone.contractId, status: { in: ["OPEN", "UNDER_REVIEW"] } } }))
          return null;
        const updated = await tx.milestone.updateMany({
          where: { id: milestone.id, contractId: milestone.contractId,
            status: { in: ["FUNDED", "REVISION_REQUESTED"] } },
          data: { status: "SUBMITTED", submissionUrl: body.submissionUrl || null,
            submissionNotes: body.submissionNotes || "Hasil pengerjaan dikirim via Solusiku Mobile" },
        });
        return updated.count ? tx.milestone.findUnique({ where: { id: milestone.id } }) : null;
      }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
      if (!result) return failure(409, "CONFLICT", "Milestone changed or contract is disputed.");
      try {
        const notification = await prisma.notification.create({ data: {
          userId: milestone.contract.clientId,
          title: "Hasil Kerja Milestone Diserahkan",
          message: `Talenta telah menyerahkan deliverable untuk "${milestone.title}". Silakan periksa.`,
          type: "MILESTONE_SUBMITTED", link: "/me/contracts",
        } });
        await dispatchNotificationPush(notification);
      } catch (error) { console.error("Milestone notification failed", error); }
      return single(result);
    }
    if (auth.user.role !== "CLIENT" || milestone.contract.clientId !== auth.user.id)
      return failure(403, "FORBIDDEN", "Only the project owner can approve milestones.");
    if (milestone.status !== "SUBMITTED")
      return failure(409, "CONFLICT", "Only submitted milestones can be approved.");
    const paid = await prisma.payment.count({ where: {
      status: "PAID", transaction: { milestoneId: milestone.id, contractId: milestone.contractId,
        status: "SUCCESS", type: "ESCROW_HOLD" },
    } });
    if (!paid) return failure(409, "PAYMENT_REQUIRED", "Verified deposit required before approval.");
    // Shared payout helper performs the atomic release and repeats the guards to close races.
    const result = await releaseMilestonePayout(milestone.id, auth.user.id);
    return single({ approved: true, contractCompleted: result.isContractCompleted });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2034")
      return failure(409, "CONFLICT", "Milestone changed concurrently. Refresh and retry.");
    if (error instanceof Error && /disput|status|paid|bayar|pembayaran|sudah|aktif|submitted|funded/i.test(error.message))
      return failure(409, "CONFLICT", error.message);
    return apiError(error);
  }
}

