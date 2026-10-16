import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ reviewId: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { reviewId } = await params;

  try {
    const review = await prisma.cVReview.findUnique({
      where: { id: reviewId },
      include: {
        categoryScores: {
          orderBy: { createdAt: "asc" },
        },
        recommendations: {
          orderBy: [{ priority: "asc" }, { createdAt: "asc" }],
        },
        versions: {
          orderBy: { versionNumber: "desc" },
        },
        usages: {
          orderBy: { createdAt: "desc" },
          take: 5,
        },
      },
    });

    if (!review) {
      return NextResponse.json(
        { error: "Review CV tidak ditemukan." },
        { status: 404 }
      );
    }

    // Authorization: User must own the review or be an ADMIN
    if (review.userId !== user.id && user.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Akses ditolak: Anda tidak memiliki akses ke dokumen ini." },
        { status: 403 }
      );
    }

    const safeJsonParse = (val: string | null | undefined, fallback: any = null) => {
      if (!val) return fallback;
      try {
        return JSON.parse(val);
      } catch {
        return fallback;
      }
    };

    const parsedCategoryScores = review.categoryScores.map((cs) => {
      const findings = safeJsonParse(cs.findings, {});
      return {
        ...cs,
        strengths: Array.isArray(findings.strengths) ? findings.strengths : [],
        improvements: Array.isArray(findings.areasToImprove)
          ? findings.areasToImprove
          : Array.isArray(findings.improvements)
          ? findings.improvements
          : [],
      };
    });

    const raw = safeJsonParse(review.rawAnalysis, {});
    const roleAlignment = safeJsonParse(review.roleRelevanceData, {});
    const atsReadiness = safeJsonParse(review.atsIssues, {});
    const freshGrad = safeJsonParse(review.freshGradHighlights, null);

    const enrichedReview = {
      ...review,
      targetLevel: review.experienceLevel,
      summary: review.summaryFeedback,
      workPreference: review.workArrangement,
      categoryScores: parsedCategoryScores,
      roleAlignmentAnalysis: {
        matchedSkills: roleAlignment?.matchedSkills || [],
        missingSkills: roleAlignment?.missingOrRecommendedSkills || roleAlignment?.missingSkills || [],
        recommendations: roleAlignment?.alignmentSummary || roleAlignment?.recommendations || "",
        ...roleAlignment,
      },
      atsAnalysis: {
        standardHeadingsPresent: atsReadiness?.standardHeadingsFound || atsReadiness?.standardHeadingsPresent || [],
        formattingRisks: atsReadiness?.formattingRisks || [],
        suggestedFixes: atsReadiness?.actionableFixes || atsReadiness?.suggestedFixes || [],
        ...atsReadiness,
      },
      freshGradAnalysis: freshGrad
        ? {
            academicProjectImpact: freshGrad.academicProjectStrengths || freshGrad.academicProjectImpact || "",
            foundationalCSKnowledge: freshGrad.entryLevelAdvice || freshGrad.foundationalCSKnowledge || "",
            growthPotential: freshGrad.growthPotential || "",
            ...freshGrad,
          }
        : null,
      profileSuggestions: raw?.suggestedProfileUpdates || raw?.profileSuggestions || null,
    };

    return NextResponse.json({
      success: true,
      review: enrichedReview,
      ...enrichedReview,
    });
  } catch (error: any) {
    console.error("Get CV Review error:", error);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat memuat data review CV." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ reviewId: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { reviewId } = await params;

  try {
    const review = await prisma.cVReview.findUnique({
      where: { id: reviewId },
    });

    if (!review) {
      return NextResponse.json(
        { error: "Review CV tidak ditemukan." },
        { status: 404 }
      );
    }

    if (review.userId !== user.id && user.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Akses ditolak: Anda tidak memiliki wewenang untuk menghapus review ini." },
        { status: 403 }
      );
    }

    await prisma.cVReview.delete({
      where: { id: reviewId },
    });

    return NextResponse.json({
      success: true,
      message: "Review CV berhasil dihapus.",
    });
  } catch (error: any) {
    console.error("Delete CV Review error:", error);
    return NextResponse.json(
      { error: "Gagal menghapus review CV." },
      { status: 500 }
    );
  }
}
