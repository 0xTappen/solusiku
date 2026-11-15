import { prisma } from "@/lib/prisma";
import { apiError, authenticateMobile, failure, single } from "@/lib/mobile/http";

export async function GET(request: Request) {
  try {
    const auth = await authenticateMobile(request);
    if ("response" in auth) return auth.response;
    if (auth.user.role !== "ADMIN") return failure(403, "FORBIDDEN", "Admin access required.");
    const [totalUsers, unverifiedUsers, inactiveUsers, totalProjects, openDisputes, reviewDisputes, recentDisputes] = await prisma.$transaction([
      prisma.user.count(),
      prisma.user.count({ where: { role: { in: ["CLIENT", "TALENT"] }, isVerified: false } }),
      prisma.user.count({ where: { isActive: false } }),
      prisma.project.count(),
      prisma.dispute.count({ where: { status: "OPEN" } }),
      prisma.dispute.count({ where: { status: "UNDER_REVIEW" } }),
      prisma.dispute.findMany({
        select: { id: true, reason: true, status: true, createdAt: true, contract: { select: { project: { select: { title: true } } } } },
        orderBy: { createdAt: "desc" }, take: 5,
      }),
    ]);
    return single({
      totalUsers, unverifiedUsers, inactiveUsers, totalProjects, openDisputes, reviewDisputes,
      recentDisputes: recentDisputes.map(({ contract, ...row }) => ({ ...row, projectTitle: contract.project.title })),
    });
  } catch (error) { return apiError(error); }
}
