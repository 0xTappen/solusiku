import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { projectSchema } from "@/lib/validations";
import { slugify } from "@/lib/utils";
import { logAudit } from "@/lib/audit";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const category = searchParams.get("category");
    const status = searchParams.get("status");
    const q = searchParams.get("q");

    const where: any = {};
    if (category) where.category = category;
    if (status) {
      if (status === "DRAFT") {
        const user = await getCurrentUser();
        if (!user) {
          return NextResponse.json({ success: true, projects: [] });
        }
        where.status = "DRAFT";
        if (user.role !== "ADMIN") {
          where.clientId = user.id;
        }
      } else {
        where.status = status;
      }
    } else {
      // By default show open and in_progress
      where.status = { in: ["OPEN", "IN_PROGRESS", "COMPLETED"] };
    }

    if (q) {
      where.OR = [
        { title: { contains: q } },
        { description: { contains: q } },
      ];
    }

    const projects = await prisma.project.findMany({
      where,
      include: {
        client: {
          select: {
            id: true,
            name: true,
            avatarUrl: true,
            city: true,
            businessProfile: true,
          },
        },
        selectedTalent: {
          select: {
            id: true,
            name: true,
            avatarUrl: true,
            talentProfile: true,
          },
        },
        _count: {
          select: {
            proposals: true,
            milestones: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ success: true, projects });
  } catch (error) {
    console.error("Get projects error:", error);
    return NextResponse.json(
      { error: "Gagal memuat daftar project" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: "Silakan masuk terlebih dahulu untuk mempublikasikan proyek", code: "UNAUTHORIZED" },
        { status: 401 }
      );
    }

    if (user.role !== "CLIENT" && user.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Hanya akun UMKM/Client yang dapat membuat project", code: "FORBIDDEN" },
        { status: 403 }
      );
    }

    const body = await req.json();
    const parsed = projectSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Data project tidak valid" },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const { draftId } = body;

    let project;

    if (draftId) {
      const existingDraft = await prisma.project.findUnique({
        where: { id: draftId },
      });

      if (!existingDraft || existingDraft.status !== "DRAFT") {
        return NextResponse.json(
          { error: "Draft proyek tidak ditemukan atau sudah dipublikasikan" },
          { status: 404 }
        );
      }

      if (existingDraft.clientId !== user.id && user.role !== "ADMIN") {
        return NextResponse.json(
          { error: "Anda tidak berhak mempublikasikan draft ini" },
          { status: 403 }
        );
      }

      project = await prisma.project.update({
        where: { id: draftId },
        data: {
          title: data.title,
          description: data.description,
          category: data.category,
          budgetMin: data.budgetMin,
          budgetMax: data.budgetMax,
          complexityLevel: data.complexityLevel,
          estimatedDuration: data.estimatedDuration,
          status: "OPEN",
          aiSummary: data.aiSummary,
          aiSuggestedStack: data.aiSuggestedStack,
          aiComplexity: data.aiComplexity,
        },
      });
    } else {
      const baseSlug = slugify(data.title);
      const slug = `${baseSlug}-${Math.floor(1000 + Math.random() * 9000)}`;

      project = await prisma.project.create({
        data: {
          slug,
          title: data.title,
          description: data.description,
          category: data.category,
          budgetMin: data.budgetMin,
          budgetMax: data.budgetMax,
          complexityLevel: data.complexityLevel,
          estimatedDuration: data.estimatedDuration,
          status: "OPEN",
          clientId: user.id,
          aiSummary: data.aiSummary,
          aiSuggestedStack: data.aiSuggestedStack,
          aiComplexity: data.aiComplexity,
        },
      });
    }

    await logAudit({
      userId: user.id,
      action: "PROJECT_CREATE",
      entityType: "Project",
      entityId: project.id,
      details: { title: project.title, budgetMax: project.budgetMax },
    });

    return NextResponse.json({
      success: true,
      project,
      message: "Project berhasil dipublikasikan!",
    });
  } catch (error) {
    console.error("Create project error:", error);
    return NextResponse.json(
      { error: "Gagal membuat project" },
      { status: 500 }
    );
  }
}
