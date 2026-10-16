import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized: Admin access required" }, { status: 403 });
  }

  try {
    const totalReviews = await prisma.cVReview.count();
    const reviews = await prisma.cVReview.findMany({
      take: 50,
      orderBy: { createdAt: "desc" },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        categoryScores: true,
        usages: true,
      },
    });

    // Score stats
    const avgScoreResult = await prisma.cVReview.aggregate({
      _avg: { overallScore: true, atsReadinessScore: true },
      _min: { overallScore: true },
      _max: { overallScore: true },
    });

    // Usage logs
    const usages = await prisma.cVAnalysisUsage.findMany({
      take: 50,
      orderBy: { createdAt: "desc" },
      include: {
        user: { select: { name: true, email: true } },
      },
    });

    const totalTokens = await prisma.cVAnalysisUsage.aggregate({
      _sum: { tokenUsage: true },
      _avg: { latencyMs: true },
    });

    return NextResponse.json({
      success: true,
      metrics: {
        totalReviews,
        avgScore: avgScoreResult._avg.overallScore || 0,
        avgAtsScore: avgScoreResult._avg.atsReadinessScore || 0,
        minScore: avgScoreResult._min.overallScore || 0,
        maxScore: avgScoreResult._max.overallScore || 0,
        totalTokensUsed: totalTokens._sum.tokenUsage || 0,
        avgLatencyMs: Math.round(totalTokens._avg.latencyMs || 0),
      },
      recentReviews: reviews,
      recentUsages: usages,
    });
  } catch (error: any) {
    console.error("Admin CV reviews error:", error);
    return NextResponse.json(
      { error: "Gagal mengambil data analitik CV review." },
      { status: 500 }
    );
  }
}
