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
    const a = await authenticateMobile(request);
    if ("response" in a) return a.response;
    const p = parsePagination(new URL(request.url).searchParams);
    if (!p) return failure(400, "VALIDATION_ERROR", "Invalid pagination.");
    const where =
      a.user.role === "TALENT"
        ? { talentId: a.user.id }
        : { clientId: a.user.id };
    if (a.user.role !== "CLIENT" && a.user.role !== "TALENT")
      return failure(403, "FORBIDDEN", "Role cannot access contracts.");
    const [rows, total] = await prisma.$transaction([
      prisma.contract.findMany({
        where,
        skip: p.skip,
        take: p.limit,
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          projectId: true,
          clientId: true,
          talentId: true,
          totalAmount: true,
          status: true,
          startDate: true,
          endDate: true,
          project: { select: { title: true } },
          milestones: {
            orderBy: { order: "asc" },
            select: {
              id: true,
              title: true,
              order: true,
              amount: true,
              status: true,
              dueDate: true,
            },
          },
        },
      }),
      prisma.contract.count({ where }),
    ]);
    return paginated(
      rows.map((r) => ({
        ...r,
        totalAmount: Math.round(r.totalAmount),
        startDate: r.startDate.toISOString(),
        endDate: r.endDate?.toISOString() ?? null,
        milestones: r.milestones.map((m) => ({
          ...m,
          amount: Math.round(m.amount),
          dueDate: m.dueDate?.toISOString() ?? null,
        })),
      })),
      p.page,
      p.limit,
      total,
    );
  } catch (e) {
    return apiError(e);
  }
}
