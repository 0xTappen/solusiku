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
    const u = new URL(request.url),
      p = parsePagination(u.searchParams);
    if (!p) return failure(400, "VALIDATION_ERROR", "Invalid pagination.");
    const [rows, total] = await prisma.$transaction([
      prisma.notification.findMany({
        where: { userId: a.user.id },
        skip: p.skip,
        take: p.limit,
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          title: true,
          message: true,
          type: true,
          link: true,
          isRead: true,
          createdAt: true,
        },
      }),
      prisma.notification.count({ where: { userId: a.user.id } }),
    ]);
    return paginated(
      rows.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() })),
      p.page,
      p.limit,
      total,
    );
  } catch (e) {
    return apiError(e);
  }
}
