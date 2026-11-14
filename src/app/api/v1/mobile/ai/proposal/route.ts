import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { authenticateMobile, failure, single } from "@/lib/mobile/http";
import { generateTalentProposal } from "@/lib/ai";
import { isGeminiConfigured } from "@/lib/gemini";

const schema = z.object({
  projectId: z.string().trim().min(1, "Project ID diperlukan"),
}).strict();

export async function POST(request: Request) {
  try {
    const auth = await authenticateMobile(request);
    if ("response" in auth) return auth.response;

    if (auth.user.role !== "TALENT") {
      return failure(403, "FORBIDDEN", "Hanya talenta yang dapat menggunakan asisten AI proposal.");
    }

    const parsed = schema.safeParse(await request.json().catch(() => ({})));
    if (!parsed.success) {
      return failure(400, "VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Invalid proposal request.");
    }

    if (!isGeminiConfigured()) {
      return failure(503, "AI_UNAVAILABLE", "Layanan AI Gemini belum dikonfigurasi.");
    }

    const project = await prisma.project.findUnique({
      where: { id: parsed.data.projectId },
    });

    if (!project) {
      return failure(404, "NOT_FOUND", "Proyek tidak ditemukan.");
    }

    const talentProfile = await prisma.talentProfile.findUnique({
      where: { userId: auth.user.id },
      include: {
        skills: {
          include: {
            skill: true,
          },
        },
      },
    });

    const skills =
      talentProfile?.skills.map((s) => s.skill.name).filter(Boolean) || [
        "Web Development",
        "Mobile App Development",
        "UI/UX Design",
      ];
    const talentTitle = talentProfile?.title || "IT Specialist";

    const recentCount = await prisma.aIInteraction.count({
      where: {
        userId: auth.user.id,
        createdAt: { gte: new Date(Date.now() - 60_000) },
      },
    });

    if (recentCount >= 10) {
      return failure(429, "RATE_LIMITED", "Batas permintaan AI tercapai. Silakan coba beberapa saat lagi.");
    }

    const suggestion = await generateTalentProposal(
      project.title,
      project.description,
      auth.user.name,
      talentTitle,
      skills,
    );

    await prisma.aIInteraction.create({
      data: {
        userId: auth.user.id,
        type: "PROPOSAL",
        prompt: `Project: ${project.title} | Talent: ${auth.user.name}`,
        response: JSON.stringify(suggestion),
      },
    });

    return single(suggestion, 200);
  } catch (error) {
    console.error("Mobile AI proposal assistant error:", error);
    return failure(
      500,
      "AI_ERROR",
      error instanceof Error ? error.message : "Gagal menyusun rekomendasi proposal AI."
    );
  }
}
