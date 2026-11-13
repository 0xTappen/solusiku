import { prisma } from "@/lib/prisma";
import { apiError, failure, single } from "@/lib/mobile/http";
export async function GET(
  _: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const r = await prisma.businessProfile.findFirst({
      where: {
        OR: [{ id }, { userId: id }],
        user: { role: "CLIENT", isActive: true },
      },
      select: {
        id: true,
        userId: true,
        companyName: true,
        industry: true,
        description: true,
        city: true,
        user: { select: { isVerified: true } },
      },
    });
    if (!r) return failure(404, "NOT_FOUND", "Business not found.");
    const count = await prisma.project.count({
      where: {
        clientId: r.userId,
        status: { in: ["OPEN", "IN_PROGRESS", "COMPLETED"] },
      },
    });
    return single({
      id: r.id,
      businessName: r.companyName,
      industry: r.industry,
      description: r.description,
      location: r.city,
      verificationStatus: r.user.isVerified ? "VERIFIED" : "UNVERIFIED",
      publicProjectCount: count,
    });
  } catch (e) {
    return apiError(e);
  }
}
