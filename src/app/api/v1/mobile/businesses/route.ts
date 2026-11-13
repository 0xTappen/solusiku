import { prisma } from "@/lib/prisma";
import {
  apiError,
  failure,
  paginated,
  parsePagination,
} from "@/lib/mobile/http";
export async function GET(request: Request) {
  try {
    const u = new URL(request.url),
      p = parsePagination(u.searchParams);
    if (!p) return failure(400, "VALIDATION_ERROR", "Invalid pagination.");
    const q = (u.searchParams.get("q") ?? "").trim().slice(0, 120),
      industry = u.searchParams.get("industry"),
      city = u.searchParams.get("location");
    const where: any = {
      user: { role: "CLIENT", isActive: true },
      ...(industry ? { industry } : {}),
      ...(city ? { city: { contains: city, mode: "insensitive" } } : {}),
      ...(q
        ? {
            OR: [
              { companyName: { contains: q, mode: "insensitive" } },
              { industry: { contains: q, mode: "insensitive" } },
              { description: { contains: q, mode: "insensitive" } },
            ],
          }
        : {}),
    };
    const [rows, total] = await prisma.$transaction([
      prisma.businessProfile.findMany({
        where,
        skip: p.skip,
        take: p.limit,
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          userId: true,
          companyName: true,
          industry: true,
          description: true,
          city: true,
          user: { select: { isVerified: true } },
        },
      }),
      prisma.businessProfile.count({ where }),
    ]);
    const data = await Promise.all(
      rows.map(async (r) => ({
        id: r.id,
        businessName: r.companyName,
        industry: r.industry,
        description: r.description,
        location: r.city,
        verificationStatus: r.user.isVerified ? "VERIFIED" : "UNVERIFIED",
        publicProjectCount: await prisma.project.count({
          where: {
            clientId: r.userId,
            status: { in: ["OPEN", "IN_PROGRESS", "COMPLETED"] },
          },
        }),
      })),
    );
    return paginated(data, p.page, p.limit, total);
  } catch (e) {
    return apiError(e);
  }
}
