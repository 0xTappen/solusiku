import { prisma } from "@/lib/prisma";
import {
  apiError,
  authenticateMobile,
  failure,
  paginated,
  parsePagination,
} from "@/lib/mobile/http";
export async function GET(request: Request) {
  try {
    const auth = await authenticateMobile(request);
    if ("response" in auth) return auth.response;
    if (auth.user.role !== "TALENT" && auth.user.role !== "CLIENT")
      return failure(403, "FORBIDDEN", "This role cannot view proposals.");
    const url = new URL(request.url),
      p = parsePagination(url.searchParams);
    if (!p) return failure(400, "VALIDATION_ERROR", "Invalid pagination.");
    const where =
      auth.user.role === "TALENT"
        ? { talentId: auth.user.id }
        : { project: { clientId: auth.user.id } };
    const [rows, total] = await prisma.$transaction([
      prisma.proposal.findMany({
        where,
        skip: p.skip,
        take: p.limit,
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          projectId: true,
          talentId: true,
          coverLetter: true,
          proposedBudget: true,
          proposedDuration: true,
          status: true,
          createdAt: true,
          project: { select: { id: true, title: true } },
          talent: { select: { id: true, name: true, avatarUrl: true } },
        },
      }),
      prisma.proposal.count({ where }),
    ]);
    return paginated(
      rows.map((r) => ({
        ...r,
        proposedBudget: Math.round(r.proposedBudget),
        createdAt: r.createdAt.toISOString(),
      })),
      p.page,
      p.limit,
      total,
    );
  } catch (error) {
    return apiError(error);
  }
}
