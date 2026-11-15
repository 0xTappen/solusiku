import { prisma } from "@/lib/prisma";
import { authenticateMobile, failure, single } from "@/lib/mobile/http";

const parse = (value: string | null) => { try { return value ? JSON.parse(value) : null; } catch { return null; } };
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await authenticateMobile(request);
  if ("response" in auth) return auth.response;
  const { id } = await params;
  try {
    const review = await prisma.cVReview.findFirst({ where: { id, userId: auth.user.id }, include: {
      categoryScores: { orderBy: { createdAt: "asc" } },
      recommendations: { orderBy: [{ priority: "asc" }, { createdAt: "asc" }] },
    } });
    if (!review) return failure(404, "NOT_FOUND", "Analisis CV tidak ditemukan.");
    return single({
      id: review.id, fileName: review.fileName, targetRole: review.targetRole,
      experienceLevel: review.experienceLevel, createdAt: review.createdAt,
      overallScore: review.overallScore, scoreLabel: review.scoreLabel,
      summaryFeedback: review.summaryFeedback, atsReadinessScore: review.atsReadinessScore,
      atsAnalysis: parse(review.atsIssues), roleAlignmentAnalysis: parse(review.roleRelevanceData),
      freshGradAnalysis: parse(review.freshGradHighlights),
      categoryScores: review.categoryScores.map((score) => ({ category: score.category, score: score.score,
        reasoning: score.reasoning, ...parse(score.findings) })),
      recommendations: review.recommendations.map((rec) => ({ id: rec.id, section: rec.section,
        priority: rec.priority, issue: rec.issue, explanation: rec.explanation, suggestion: rec.suggestion,
        originalSnippet: rec.originalSnippet, improvedSnippet: rec.improvedSnippet, status: rec.status })),
    });
  } catch (error) { console.error("Mobile CV review detail failed", error); return failure(500, "INTERNAL_ERROR", "Hasil analisis gagal dimuat."); }
}
