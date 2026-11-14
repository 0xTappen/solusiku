import { prisma } from "@/lib/prisma";
import { apiError, failure, parseStringList, single } from "@/lib/mobile/http";
export async function GET(
  _: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const r = await prisma.talentProfile.findFirst({
      where: { userId: id, user: { role: "TALENT", isActive: true } },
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
        user: { select: { id: true, name: true, avatarUrl: true, city: true } },
        skills: {
          select: { skill: { select: { name: true, category: true } } },
        },
        portfolios: {
          take: 10,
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
    });
    if (!r) return failure(404, "NOT_FOUND", "Talent not found.");
    return single({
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
    });
  } catch (e) {
    return apiError(e);
  }
}
