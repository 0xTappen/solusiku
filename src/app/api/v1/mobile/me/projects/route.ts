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
    const url = new URL(request.url),
      page = parsePagination(url.searchParams);
    if (!page) return failure(400, "VALIDATION_ERROR", "Invalid pagination.");
    const where = { clientId: auth.user.id };
    const [rows, total] = await prisma.$transaction([
      prisma.project.findMany({
        where,
        skip: page.skip,
        take: page.limit,
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          title: true,
          category: true,
          budgetMin: true,
          budgetMax: true,
          status: true,
          createdAt: true,
        },
      }),
      prisma.project.count({ where }),
    ]);
    return paginated(
      rows.map((r) => ({
        ...r,
        budgetMin: Math.round(r.budgetMin),
        budgetMax: Math.round(r.budgetMax),
        createdAt: r.createdAt.toISOString(),
      })),
      page.page,
      page.limit,
      total,
    );
  } catch (error) {
    return apiError(error);
  }
}
