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
    const status = query.get("status") ?? "unverified";
    if (!["unverified", "inactive", "all"].includes(status)) return failure(400, "VALIDATION_ERROR", "Invalid status filter.");
    const where = {
      role: { in: ["CLIENT", "TALENT"] },
      ...(status === "unverified" ? { isVerified: false } : status === "inactive" ? { isActive: false } : {}),
    };
    const [rows, total] = await prisma.$transaction([
      prisma.user.findMany({ where, select: {
        id: true, name: true, role: true, city: true, isVerified: true, isActive: true, createdAt: true,
        talentProfile: { select: { title: true } }, businessProfile: { select: { companyName: true } },
      }, orderBy: { createdAt: "desc" }, skip: page.skip, take: page.limit }),
      prisma.user.count({ where }),
    ]);
    return paginated(rows.map(({ talentProfile, businessProfile, ...row }) => ({ ...row, title: talentProfile?.title ?? businessProfile?.companyName ?? null })), page.page, page.limit, total);
  } catch (error) { return apiError(error); }
}
