import { prisma } from "@/lib/prisma";
import { apiError, failure, parseStringList, single } from "@/lib/mobile/http";
export async function GET(
  _: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const r = await prisma.service.findFirst({
      where: { OR: [{ id }, { slug: id }], isActive: true },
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
    });
    if (!r) return failure(404, "NOT_FOUND", "Service not found.");
    return single({
      ...r,
      features: parseStringList(r.features),
      startingPrice: Math.round(r.startingPrice),
      provider: {
        id: r.talentProfile.user.id,
        name: r.talentProfile.user.name,
        avatarUrl: r.talentProfile.user.avatarUrl,
        location: r.talentProfile.user.city,
        title: r.talentProfile.title,
        rating: r.talentProfile.rating,
        reviewCount: r.talentProfile.reviewCount,
      },
    });
  } catch (e) {
    return apiError(e);
  }
}
