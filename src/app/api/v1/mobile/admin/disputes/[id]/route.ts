import { Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { apiError, authenticateMobile, failure, single } from "@/lib/mobile/http";

const schema = z.object({
  status: z.enum(["RESOLVED", "DISMISSED"]),
  resolutionNotes: z.string().trim().min(5).max(2000),
}).strict();

// Administrative mediation only. This route never initiates a refund or payout.
export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const auth = await authenticateMobile(request);
    if ("response" in auth) return auth.response;
    if (auth.user.role !== "ADMIN") return failure(403, "FORBIDDEN", "Admin access required.");
    const { id } = await context.params;
    if (!id || id.length > 100) return failure(400, "VALIDATION_ERROR", "Invalid dispute ID.");
    let body: unknown;
    try { body = await request.json(); }
    catch { return failure(400, "VALIDATION_ERROR", "Invalid JSON body."); }
    const parsed = schema.safeParse(body);
    if (!parsed.success) return failure(400, "VALIDATION_ERROR", "Status and mediation notes are required. Refunds are not supported.");
    const { status, resolutionNotes } = parsed.data;
    const dispute = await prisma.dispute.findUnique({
      where: { id },
      select: { id: true, contractId: true, initiatorId: true, respondentId: true, status: true },
    });
    if (!dispute) return failure(404, "NOT_FOUND", "Dispute not found.");
    if (!["OPEN", "UNDER_REVIEW"].includes(dispute.status)) return failure(409, "CONFLICT", "Dispute is already closed.");

    const result = await prisma.$transaction(async (tx) => {
      const claim = await tx.dispute.updateMany({
        where: { id, status: { in: ["OPEN", "UNDER_REVIEW"] } },
        data: { status, resolutionNotes, resolvedByAdminId: auth.user.id, refundAmount: 0, resolvedAt: new Date() },
      });
      if (claim.count !== 1) return null;
      const remaining = await tx.dispute.count({
        where: { contractId: dispute.contractId, status: { in: ["OPEN", "UNDER_REVIEW"] } },
      });
      if (remaining === 0) await tx.contract.updateMany({
        where: { id: dispute.contractId, status: "DISPUTED" }, data: { status: "ACTIVE" },
      });
      await tx.notification.createMany({ data: [dispute.initiatorId, dispute.respondentId].map(userId => ({
        userId, title: "Hasil Mediasi Sengketa",
        message: `Admin telah menyelesaikan mediasi: ${resolutionNotes}`,
        type: "DISPUTE_OPENED", link: "/dashboard",
      })) });
      await tx.auditLog.create({ data: {
        userId: auth.user.id, action: "DISPUTE_RESOLVED", entityType: "Dispute", entityId: id,
        details: JSON.stringify({ resolutionStatus: status, refundAmount: 0 }),
      } });
      return tx.dispute.findUnique({ where: { id }, select: {
        id: true, status: true, resolutionNotes: true, resolvedAt: true, resolvedByAdminId: true, refundAmount: true,
      } });
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    if (!result) return failure(409, "CONFLICT", "Dispute changed. Refresh and try again.");
    return single(result);
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2034") {
      return failure(409, "CONFLICT", "Dispute changed. Refresh and try again.");
    }
    return apiError(error);
  }
}
