import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { generateProjectBrief } from "@/lib/ai";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    const body = await req.json();
    const { rawProblem, businessType, targetBudget } = body;

    if (!rawProblem || typeof rawProblem !== "string" || rawProblem.trim().length < 5) {
      return NextResponse.json(
        { error: "Deskripsikan kebutuhan bisnis Anda minimal 5 karakter" },
        { status: 400 }
      );
    }

    // Rate limiting check: max 15 AI requests per minute per IP or user
    if (user) {
      const recentCount = await prisma.aIInteraction.count({
        where: {
          userId: user.id,
          createdAt: {
            gte: new Date(Date.now() - 60000), // last 1 minute
          },
        },
      });

      if (recentCount > 10) {
        return NextResponse.json(
          { error: "Batas permintaan AI tercapai. Harap tunggu beberapa saat." },
          { status: 429 }
        );
      }
    }

    const brief = await generateProjectBrief(rawProblem, businessType, targetBudget);

    // Save AI Interaction for auditing
    if (user) {
      await prisma.aIInteraction.create({
        data: {
          userId: user.id,
          type: "PROJECT_BRIEF",
          prompt: JSON.stringify({ rawProblem, businessType, targetBudget }),
          response: JSON.stringify(brief),
        },
      });
    }

    return NextResponse.json({ success: true, brief });
  } catch (error) {
    console.error("AI brief error:", error);
    return NextResponse.json(
      { error: "Gagal memproses AI project brief" },
      { status: 500 }
    );
  }
}
