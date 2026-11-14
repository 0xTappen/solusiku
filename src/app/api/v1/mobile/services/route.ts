import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  apiError,
  failure,
  paginated,
  parsePagination,
  parseStringList,
} from "@/lib/mobile/http";
export async function GET(request: Request) {
  try {
    const u = new URL(request.url),
      p = parsePagination(u.searchParams);
    if (!p) return failure(400, "VALIDATION_ERROR", "Invalid pagination.");
    const q = (u.searchParams.get("q") ?? "").trim().slice(0, 120),
      category = u.searchParams.get("category");
    const where: Prisma.ServiceWhereInput = {
      isActive: true,
      ...(category ? { category } : {}),
      ...(q
        ? {
            OR: [
              { title: { contains: q, mode: "insensitive" } },
              { description: { contains: q, mode: "insensitive" } },
              { category: { contains: q, mode: "insensitive" } },
            ],
          }
        : {}),
    };
    const [rows, total] = await prisma.$transaction([
      prisma.service.findMany({
        where,
        skip: p.skip,
        take: p.limit,
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          title: true,
          slug: true,
          description: true,
          category: true,
          startingPrice: true,
          deliveryDays: true,
          revisionCount: true,
          coverImage: true,
          features: true,
          talentProfile: {
            select: {
              user: {
                select: { id: true, name: true, avatarUrl: true, city: true },
              },
              title: true,
              rating: true,
              reviewCount: true,
            },
          },
        },
      }),
      prisma.service.count({ where }),
    ]);
    return paginated(
      rows.map((r) => ({
        id: r.id,
        title: r.title,
        slug: r.slug,
        description: r.description,
        category: r.category,
        startingPrice: Math.round(r.startingPrice),
        deliveryDays: r.deliveryDays,
        revisionCount: r.revisionCount,
        coverImage: r.coverImage,
        features: parseStringList(r.features),
        provider: {
          id: r.talentProfile.user.id,
          name: r.talentProfile.user.name,
          avatarUrl: r.talentProfile.user.avatarUrl,
          location: r.talentProfile.user.city,
          title: r.talentProfile.title,
          rating: r.talentProfile.rating,
          reviewCount: r.talentProfile.reviewCount,
        },
      })),
      p.page,
      p.limit,
      total,
    );
  } catch (e) {
    return apiError(e);
  }
}
