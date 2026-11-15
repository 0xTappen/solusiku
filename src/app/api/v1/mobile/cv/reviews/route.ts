import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { authenticateMobile, failure, single } from "@/lib/mobile/http";
import { analyzeCVWithOpenCode } from "@/lib/cv/analyzer";
import { sanitizeCandidateCVText } from "@/lib/cv/extractor";

export const maxDuration = 90; // AI review can take up to 60 seconds. Hosting plan may impose a lower cap.

const schema = z.object({
  cvText: z.string().trim().min(50).max(50000),
  targetRole: z.string().trim().min(1).max(150),
  experienceLevel: z.enum(["FRESH_GRAD", "JUNIOR", "MID", "SENIOR", "LEAD"]).default("JUNIOR"),
  specialization: z.string().trim().max(150).optional(),
  workArrangement: z.enum(["REMOTE", "HYBRID", "ONSITE", "ANY"]).optional(),
  targetJobDescription: z.string().trim().max(10000).optional(),
  fileName: z.string().trim().max(255).optional(),
  fileType: z.enum(["MANUAL", "PDF", "DOCX", "TXT"]).default("MANUAL"),
}).strict();

export async function POST(request: Request) {
  const auth = await authenticateMobile(request);
  if ("response" in auth) return auth.response;
  if (auth.user.role !== "TALENT" && auth.user.role !== "ADMIN") return failure(403, "FORBIDDEN", "Fitur CV Review hanya untuk IT Talent.");
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return failure(400, "VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Input tidak valid.");
  const input = { ...parsed.data, cvText: sanitizeCandidateCVText(parsed.data.cvText) };
  try {
    const count = await prisma.cVAnalysisUsage.count({ where: { userId: auth.user.id, createdAt: { gte: new Date(Date.now() - 600_000) } } });
    if (count >= 6 && auth.user.role !== "ADMIN") return failure(429, "RATE_LIMITED", "Maksimal 6 analisis per 10 menit.");
    const analysis = await analyzeCVWithOpenCode(input);
    const review = await prisma.cVReview.create({ data: {
      userId: auth.user.id, fileName: input.fileName || "Teks CV", fileType: input.fileType,
      targetRole: input.targetRole, experienceLevel: input.experienceLevel,
      specialization: input.specialization, workArrangement: input.workArrangement,
      targetJobDescription: input.targetJobDescription, extractedText: input.cvText.slice(0, 10000),
      overallScore: analysis.overallScore, scoreLabel: analysis.scoreLabel,
      summaryFeedback: analysis.summaryFeedback, atsReadinessScore: analysis.atsReadiness.score,
      atsIssues: JSON.stringify(analysis.atsReadiness), roleRelevanceData: JSON.stringify(analysis.roleAlignment),
      freshGradHighlights: analysis.freshGradAnalysis ? JSON.stringify(analysis.freshGradAnalysis) : null,
      rawAnalysis: JSON.stringify(analysis.rawAnalysis), status: "COMPLETED",
      categoryScores: { create: analysis.categoryScores.map((score) => ({
        category: score.category, score: score.score, weight: score.weight, reasoning: score.reasoning,
        findings: JSON.stringify({ strengths: score.strengths, areasToImprove: score.areasToImprove }),
      })) },
      recommendations: { create: analysis.recommendations.map((rec) => ({
        section: rec.section, priority: rec.priority, issue: rec.issue,
        explanation: rec.explanation, suggestion: rec.suggestion,
        originalSnippet: rec.originalSnippet || "", improvedSnippet: rec.improvedSnippet || "", status: "PENDING",
      })) },
      versions: { create: { versionNumber: 1, score: analysis.overallScore, scoreLabel: analysis.scoreLabel,
        changesSummary: "Hasil analisis awal OpenCode AI", snapshot: JSON.stringify({ categoryScores: analysis.categoryScores, recommendations: analysis.recommendations }) } },
    } });
    await prisma.cVAnalysisUsage.create({ data: { userId: auth.user.id, reviewId: review.id, model: analysis.modelUsed, requestStatus: "SUCCESS", tokenUsage: analysis.tokenUsage, latencyMs: analysis.latencyMs } });
    return single({ reviewId: review.id, overallScore: review.overallScore, scoreLabel: review.scoreLabel }, 201);
  } catch (error) {
    console.error("Mobile CV review failed", error);
    try { await prisma.cVAnalysisUsage.create({ data: { userId: auth.user.id, model: process.env.OPENCODE_MODEL || "opencode", requestStatus: "FAILED", tokenUsage: 0, latencyMs: 0, errorMessage: error instanceof Error ? error.message : "Unknown error" } }); } catch (logError) { console.error("CV usage log failed", logError); }
    return failure(503, "ANALYSIS_FAILED", "Analisis AI belum tersedia atau gagal. Coba lagi nanti.");
  }
}

export async function GET(request: Request) {
  const auth = await authenticateMobile(request);
  if ("response" in auth) return auth.response;
  try {
    const reviews = await prisma.cVReview.findMany({ where: { userId: auth.user.id }, orderBy: { createdAt: "desc" }, take: 30,
      select: { id: true, fileName: true, targetRole: true, experienceLevel: true, overallScore: true, atsReadinessScore: true, scoreLabel: true, createdAt: true } });
    return single(reviews);
  } catch (error) { console.error("Mobile CV reviews list failed", error); return failure(500, "INTERNAL_ERROR", "Riwayat analisis gagal dimuat."); }
}

