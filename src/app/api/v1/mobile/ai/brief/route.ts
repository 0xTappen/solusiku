import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { authenticateMobile, failure, single } from "@/lib/mobile/http";
import { generateProjectBrief } from "@/lib/ai";
import { isGeminiConfigured } from "@/lib/gemini";

const schema = z.object({
  rawProblem: z.string().trim().min(5, "Deskripsikan kebutuhan bisnis Anda minimal 5 karakter").max(2000),
  businessType: z.string().trim().max(100).optional(),
  targetBudget: z.string().trim().max(100).optional(),
}).strict();

export async function POST(request: Request) {
  try {
    const auth = await authenticateMobile(request);
    if ("response" in auth) return auth.response;

    const parsed = schema.safeParse(await request.json().catch(() => ({})));
    if (!parsed.success) {
      return failure(400, "VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Invalid brief request.");
    }

    if (!isGeminiConfigured()) {
      return failure(503, "AI_UNAVAILABLE", "Layanan AI Gemini belum dikonfigurasi.");
    }

    const recentCount = await prisma.aIInteraction.count({
      where: {
        userId: auth.user.id,
        createdAt: { gte: new Date(Date.now() - 60_000) },
      },
    });

    if (recentCount >= 10) {
      return failure(429, "RATE_LIMITED", "Batas permintaan AI tercapai. Silakan coba beberapa saat lagi.");
    }

    const brief = await generateProjectBrief(
      parsed.data.rawProblem,
      parsed.data.businessType,
      parsed.data.targetBudget,
    );

    await prisma.aIInteraction.create({
      data: {
        userId: auth.user.id,
        type: "BRIEF",
        prompt: `Problem: ${parsed.data.rawProblem} | Business: ${parsed.data.businessType ?? "General"}`,
        response: JSON.stringify(brief),
      },
    });

    return single(brief, 200);
  } catch (error) {
    console.error("Mobile AI brief generation error:", error);
    return failure(
      500,
      "AI_ERROR",
      error instanceof Error ? error.message : "Gagal menyusun ringkasan proyek AI."
    );
  }
}
