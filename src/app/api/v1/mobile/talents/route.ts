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
      category = u.searchParams.get("category"),
      skill = u.searchParams.get("skill"),
      city = u.searchParams.get("location"),
      availability = u.searchParams.get("availability"),
      minRating = u.searchParams.has("minRating")
        ? Number(u.searchParams.get("minRating"))
        : undefined,
      minRate = u.searchParams.has("minRate")
        ? Number(u.searchParams.get("minRate"))
        : undefined,
      maxRate = u.searchParams.has("maxRate")
        ? Number(u.searchParams.get("maxRate"))
        : undefined,
      minExperience = u.searchParams.has("minExperience")
        ? Number(u.searchParams.get("minExperience"))
        : undefined;
    for (const n of [minRating, minRate, maxRate, minExperience])
      if (n !== undefined && !Number.isFinite(n))
        return failure(
          400,
          "VALIDATION_ERROR",
          "Numeric filters must be valid numbers.",
        );
    const where: Prisma.TalentProfileWhereInput = {
      user: { role: "TALENT", isActive: true },
      ...(category ? { category } : {}),
      ...(availability ? { availabilityStatus: availability } : {}),
      ...(city
        ? {
            user: {
              role: "TALENT",
              isActive: true,
              city: { contains: city, mode: "insensitive" },
            },
          }
        : {}),
      ...(minRating !== undefined ? { rating: { gte: minRating } } : {}),
      ...(minRate !== undefined || maxRate !== undefined
        ? {
            hourlyRate: {
              ...(minRate !== undefined ? { gte: minRate } : {}),
              ...(maxRate !== undefined ? { lte: maxRate } : {}),
            },
          }
        : {}),
      ...(minExperience !== undefined
        ? { experienceYears: { gte: minExperience } }
        : {}),
      ...(skill
        ? {
            skills: {
              some: {
                skill: { name: { contains: skill, mode: "insensitive" } },
              },
            },
          }
        : {}),
      ...(q
        ? {
            OR: [
              { title: { contains: q, mode: "insensitive" } },
              { bio: { contains: q, mode: "insensitive" } },
              { user: { name: { contains: q, mode: "insensitive" } } },
            ],
          }
        : {}),
    };
    const [rows, total] = await prisma.$transaction([
      prisma.talentProfile.findMany({
        where,
        skip: p.skip,
        take: p.limit,
        orderBy: { rating: "desc" },
        select: {
          id: true,
          title: true,
          bio: true,
          category: true,
          hourlyRate: true,
          experienceYears: true,
          availabilityStatus: true,
          rating: true,
          reviewCount: true,
          completedProjects: true,
          user: {
            select: { id: true, name: true, avatarUrl: true, city: true },
          },
          skills: {
            select: { skill: { select: { name: true, category: true } } },
          },
          portfolios: {
            take: 3,
            orderBy: { createdAt: "desc" },
            select: {
              id: true,
              title: true,
              description: true,
              category: true,
              tags: true,
              imageUrl: true,
            },
          },
        },
      }),
      prisma.talentProfile.count({ where }),
    ]);
    return paginated(
      rows.map((r) => ({
        id: r.user.id,
        name: r.user.name,
        avatarUrl: r.user.avatarUrl,
        location: r.user.city,
        title: r.title,
        bio: r.bio,
        category: r.category,
        skills: r.skills.map((s) => s.skill),
        portfolioSummary: r.portfolios.map((x) => ({
          id: x.id,
          title: x.title,
          description: x.description,
          category: x.category,
          technologyStack: parseStringList(x.tags),
          imageUrl: x.imageUrl,
        })),
        rating: r.rating,
        reviewCount: r.reviewCount,
        completedProjects: r.completedProjects,
        availability: r.availabilityStatus,
        startingRate: Math.round(r.hourlyRate),
        experienceYears: r.experienceYears,
      })),
      p.page,
      p.limit,
      total,
    );
  } catch (e) {
    return apiError(e);
  }
}
