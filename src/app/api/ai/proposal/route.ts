import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { generateTalentProposal } from "@/lib/ai";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== "TALENT") {
      return NextResponse.json(
        { error: "Hanya talenta yang dapat menggunakan asisten AI proposal" },
        { status: 403 }
      );
    }

    const body = await req.json();
    const { projectId } = body;

    const project = await prisma.project.findUnique({
      where: { id: projectId },
    });

    if (!project) {
      return NextResponse.json(
        { error: "Project tidak ditemukan" },
        { status: 404 }
      );
    }

    const talentProfile = await prisma.talentProfile.findUnique({
      where: { userId: user.id },
      include: {
        skills: {
          include: {
            skill: true,
          },
        },
      },
    });

    const skills = talentProfile?.skills.map((s) => s.skill.name) || ["Web Development", "Next.js", "TypeScript"];
    const talentTitle = talentProfile?.title || "IT Specialist";

    const proposalSuggestion = await generateTalentProposal(
      project.title,
      project.description,
      user.name,
      talentTitle,
      skills
    );

    await prisma.aIInteraction.create({
      data: {
        userId: user.id,
        type: "PROPOSAL_GENERATION",
        prompt: `Project: ${project.title}`,
        response: JSON.stringify(proposalSuggestion),
      },
    });

    return NextResponse.json({ success: true, proposal: proposalSuggestion });
  } catch (error) {
    console.error("AI proposal error:", error);
    return NextResponse.json(
      { error: "Gagal membuat proposal AI" },
      { status: 500 }
    );
  }
}
