import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { logAudit } from "@/lib/audit";
import { dispatchNotificationPush } from "@/lib/mobile/push";
import { apiError, authenticateMobile, failure, single } from "@/lib/mobile/http";

const activeStatuses = ["OPEN", "UNDER_REVIEW"];

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const auth = await authenticateMobile(request);
    if ("response" in auth) return auth.response;
    const { id } = await context.params;
    const contract = await prisma.contract.findFirst({
      where: { projectId: id, OR: [{ clientId: auth.user.id }, { talentId: auth.user.id }] },
      select: { id: true },
    });
    if (!contract) return failure(404, "NOT_FOUND", "Contract not found.");
    const disputes = await prisma.dispute.findMany({
      where: { contractId: contract.id },
      select: {
        id: true, contractId: true, milestoneId: true, initiatorId: true,
        respondentId: true, reason: true, description: true, evidenceUrl: true,
        status: true, resolutionNotes: true, refundAmount: true,
        createdAt: true, resolvedAt: true,
      },
      orderBy: { createdAt: "desc" },
    });
    return single(disputes);
  } catch (error) {
    return apiError(error);
  }
}

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const auth = await authenticateMobile(request);
    if ("response" in auth) return auth.response;
    const { id } = await context.params;
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object" || Array.isArray(body))
      return failure(400, "VALIDATION_ERROR", "Invalid dispute data.");
    const { milestoneId, reason, description, evidenceUrl } = body;
    if (typeof milestoneId !== "string" || !milestoneId.trim() ||
        typeof reason !== "string" || reason.trim().length < 3 || reason.length > 200 ||
        typeof description !== "string" || description.trim().length < 20 || description.length > 5000 ||
        (evidenceUrl !== undefined && (typeof evidenceUrl !== "string" || evidenceUrl.length > 2000 ||
          (evidenceUrl.trim() && !/^https?:\/\//i.test(evidenceUrl.trim()))))) {
      return failure(400, "VALIDATION_ERROR", "Valid milestone, reason (3+ chars), description (20+ chars), and optional URL required.");
    }
    const result = await prisma.$transaction(async (tx) => {
      const contract = await tx.contract.findFirst({
        where: { projectId: id, OR: [{ clientId: auth.user.id }, { talentId: auth.user.id }] },
        select: { id: true, clientId: true, talentId: true, status: true },
      });
      if (!contract) return { error: failure(404, "NOT_FOUND", "Contract not found.") };
      if (contract.status !== "ACTIVE")
        return { error: failure(409, "CONFLICT", "Contract is not active or is disputed.") };
      const milestone = await tx.milestone.findFirst({
        where: { id: milestoneId.trim(), contractId: contract.id, projectId: id },
        select: { id: true, status: true },
      });
      if (!milestone) return { error: failure(404, "NOT_FOUND", "Milestone not found in this contract.") };
      if (milestone.status === "APPROVED")
        return { error: failure(409, "CONFLICT", "Approved milestones cannot be disputed.") };
      if (await tx.dispute.count({ where: { contractId: contract.id, status: { in: activeStatuses } } }))
        return { error: failure(409, "CONFLICT", "An active dispute already exists for this contract.") };
      const claim = await tx.contract.updateMany({
        where: { id: contract.id, status: "ACTIVE" }, data: { status: "DISPUTED" },
      });
      if (claim.count !== 1)
        return { error: failure(409, "CONFLICT", "Contract changed. Refresh and retry.") };
      const dispute = await tx.dispute.create({
        data: {
          contractId: contract.id, milestoneId: milestone.id, initiatorId: auth.user.id,
          respondentId: auth.user.id === contract.clientId ? contract.talentId : contract.clientId,
          reason: reason.trim(), description: description.trim(),
          evidenceUrl: evidenceUrl?.trim() || null, status: "OPEN",
        },
      });

      return { dispute };
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    if ("error" in result) return result.error;
    const dispute = result.dispute!;
    // Notification/audit are secondary: the committed hold must remain effective if either fails.
    try {
      const admins = await prisma.user.findMany({ where: { role: "ADMIN" }, select: { id: true } });
      for (const admin of admins) {
        const notification = await prisma.notification.create({ data: {
          userId: admin.id, title: "Sengketa Milestone Baru",
          message: `${auth.user.name} mengajukan sengketa untuk milestone ${milestoneId}.`,
          type: "DISPUTE_OPENED", link: "/dashboard/admin",
        } });
        try { await dispatchNotificationPush(notification); } catch (error) {
          console.error("Dispute push failed", error);
        }
      }
      await logAudit({ userId: auth.user.id, action: "DISPUTE_RAISED", entityType: "Dispute", entityId: dispute.id,
        details: { contractId: dispute.contractId, milestoneId: dispute.milestoneId, reason: dispute.reason } });
    } catch (error) { console.error("Dispute notification/audit failed", error); }
    return single(dispute, 201);
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2034")
      return failure(409, "CONFLICT", "Dispute changed concurrently. Refresh and retry.");
    return apiError(error);
  }
}

