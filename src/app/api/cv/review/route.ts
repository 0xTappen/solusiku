import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { analyzeCVWithOpenCode, CVReviewInput } from "@/lib/cv/analyzer";

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (user.role !== "TALENT" && user.role !== "ADMIN") {
    return NextResponse.json(
      { error: "Fitur CV Review hanya tersedia untuk akun IT Talent." },
      { status: 403 }
    );
  }

  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const {
    cvText,
    targetRole,
    experienceLevel = "JUNIOR",
    specialization,
    workArrangement,
    targetJobDescription,
    fileName,
    fileType = "MANUAL",
  } = body;

  if (!cvText || typeof cvText !== "string" || cvText.trim().length < 50) {
    return NextResponse.json(
      { error: "Teks CV harus memiliki panjang minimal 50 karakter." },
      { status: 400 }
    );
  }

  if (cvText.length > 50000) {
    return NextResponse.json(
      { error: "Ukuran teks CV terlalu panjang (maksimum 50.000 karakter)." },
      { status: 400 }
    );
  }

  if (!targetRole || typeof targetRole !== "string" || targetRole.trim().length === 0) {
    return NextResponse.json(
      { error: "Target IT Role wajib diisi (misal: Frontend Developer, DevOps Engineer)." },
      { status: 400 }
    );
  }

  // Rate limiting: max 6 requests per 10 minutes per talent
  const tenMinutesAgo = new Date(Date.now() - 10 * 60 * 1000);
  const recentAnalysesCount = await prisma.cVAnalysisUsage.count({
    where: {
      userId: user.id,
      createdAt: { gte: tenMinutesAgo },
    },
  });

  if (recentAnalysesCount >= 6 && user.role !== "ADMIN") {
    return NextResponse.json(
      {
        error: "Batas analisis CV tercapai (maksimal 6 analisis per 10 menit). Silakan tunggu beberapa menit.",
        code: "RATE_LIMITED",
      },
      { status: 429 }
    );
  }

  const input: CVReviewInput = {
    cvText: cvText.trim(),
    targetRole: targetRole.trim(),
    experienceLevel: experienceLevel as any,
    specialization: specialization?.trim() || undefined,
    workArrangement: workArrangement as any,
    targetJobDescription: targetJobDescription?.trim() || undefined,
    fileName: fileName?.trim() || undefined,
  };

  try {
    // Call OpenCode AI for analysis
    const analysis = await analyzeCVWithOpenCode(input);

    // Save review record to database
    const review = await prisma.cVReview.create({
      data: {
        userId: user.id,
        fileName: input.fileName || "Teks CV",
        fileType,
        targetRole: input.targetRole,
        experienceLevel: input.experienceLevel,
        specialization: input.specialization,
        workArrangement: input.workArrangement,
        targetJobDescription: input.targetJobDescription,
        extractedText: input.cvText.slice(0, 10000), // retain preview
        overallScore: analysis.overallScore,
        scoreLabel: analysis.scoreLabel,
        summaryFeedback: analysis.summaryFeedback,
        atsReadinessScore: analysis.atsReadiness.score,
        atsIssues: JSON.stringify(analysis.atsReadiness),
        roleRelevanceData: JSON.stringify(analysis.roleAlignment),
        freshGradHighlights: analysis.freshGradAnalysis
          ? JSON.stringify(analysis.freshGradAnalysis)
          : null,
        rawAnalysis: JSON.stringify(analysis.rawAnalysis),
        status: "COMPLETED",
        categoryScores: {
          create: analysis.categoryScores.map((cs) => ({
            category: cs.category,
            score: cs.score,
            weight: cs.weight,
            reasoning: cs.reasoning,
            findings: JSON.stringify({
              strengths: cs.strengths,
              areasToImprove: cs.areasToImprove,
            }),
          })),
        },
        recommendations: {
          create: analysis.recommendations.map((rec) => ({
            section: rec.section,
            priority: rec.priority,
            issue: rec.issue,
            explanation: rec.explanation,
            suggestion: rec.suggestion,
            originalSnippet: rec.originalSnippet || "",
            improvedSnippet: rec.improvedSnippet || "",
            status: "PENDING",
          })),
        },
        versions: {
          create: {
            versionNumber: 1,
            score: analysis.overallScore,
            scoreLabel: analysis.scoreLabel,
            changesSummary: "Hasil analisis awal OpenCode AI",
            snapshot: JSON.stringify({
              categoryScores: analysis.categoryScores,
              recommendations: analysis.recommendations,
            }),
          },
        },
      },
    });

    // Record usage log
    await prisma.cVAnalysisUsage.create({
      data: {
        userId: user.id,
        reviewId: review.id,
        model: analysis.modelUsed,
        requestStatus: "SUCCESS",
        tokenUsage: analysis.tokenUsage,
        latencyMs: analysis.latencyMs,
      },
    });

    return NextResponse.json({
      success: true,
      reviewId: review.id,
      overallScore: review.overallScore,
      scoreLabel: review.scoreLabel,
    });
  } catch (error: any) {
    console.error("CV Review processing error:", error);

    // Record failed usage log
    try {
      await prisma.cVAnalysisUsage.create({
        data: {
          userId: user.id,
          model: process.env.OPENCODE_MODEL || "opencode",
          requestStatus: "FAILED",
          tokenUsage: 0,
          latencyMs: 0,
          errorMessage: error.message || "Unknown error during AI generation",
        },
      });
    } catch (logErr) {
      console.error("Failed to log CV usage:", logErr);
    }

    return NextResponse.json(
      {
        error: error.message || "Terjadi kesalahan saat memproses analisis CV dengan OpenCode AI.",
        code: error.code || "ANALYSIS_FAILED",
      },
      { status: error.statusCode || 500 }
    );
  }
}

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const reviews = await prisma.cVReview.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      include: {
        categoryScores: true,
        _count: {
          select: { recommendations: true },
        },
      },
    });

    const mappedReviews = reviews.map((rev) => ({
      ...rev,
      targetLevel: rev.experienceLevel,
      summary: rev.summaryFeedback,
      workPreference: rev.workArrangement,
    }));

    return NextResponse.json({
      success: true,
      reviews: mappedReviews,
    });
  } catch (error: any) {
    console.error("List CV reviews error:", error);
    return NextResponse.json(
      { error: "Gagal mengambil riwayat CV review." },
      { status: 500 }
    );
  }
}
