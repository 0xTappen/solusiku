import { prisma } from "@/lib/prisma";
import { apiError, authenticateMobile, failure, paginated, parsePagination } from "@/lib/mobile/http";

export async function GET(request: Request) {
  try {
    const auth = await authenticateMobile(request);
    if ("response" in auth) return auth.response;
    if (auth.user.role !== "ADMIN") return failure(403, "FORBIDDEN", "Admin access required.");
    const query = new URL(request.url).searchParams;
    const page = parsePagination(query);
    if (!page) return failure(400, "VALIDATION_ERROR", "Invalid pagination.");
    const status = query.get("status") ?? "OPEN";
    if (!["OPEN", "UNDER_REVIEW", "RESOLVED", "DISMISSED", "all"].includes(status)) return failure(400, "VALIDATION_ERROR", "Invalid status filter.");
    const where = status === "all" ? {} : { status };
    const [rows, total] = await prisma.$transaction([
      prisma.dispute.findMany({ where, select: {
        id: true, contractId: true, milestoneId: true, reason: true, description: true, evidenceUrl: true,
        status: true, resolutionNotes: true, refundAmount: true, createdAt: true, resolvedAt: true,
        contract: { select: { project: { select: { title: true } } } },
        initiator: { select: { id: true, name: true, role: true } },
        respondent: { select: { id: true, name: true, role: true } },
        resolvedByAdmin: { select: { name: true } },
      }, orderBy: { createdAt: "desc" }, skip: page.skip, take: page.limit }),
      prisma.dispute.count({ where }),
    ]);
    return paginated(rows.map(({ contract, ...row }) => ({ ...row, projectTitle: contract.project.title })), page.page, page.limit, total);
  } catch (error) { return apiError(error); }
}
