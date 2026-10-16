import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { slugify } from "@/lib/utils";

export async function GET(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: "Silakan masuk terlebih dahulu untuk mengakses draft" },
        { status: 401 }
      );
    }

    if (user.role !== "CLIENT" && user.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Akses ditolak. Fitur draft hanya untuk akun UMKM/Client." },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(req.url);
    const draftId = searchParams.get("draftId");

    if (draftId) {
      const draft = await prisma.project.findUnique({
        where: { id: draftId },
      });

      if (!draft || draft.status !== "DRAFT") {
        return NextResponse.json(
          { error: "Draft proyek tidak ditemukan" },
          { status: 404 }
        );
      }

      if (draft.clientId !== user.id && user.role !== "ADMIN") {
        return NextResponse.json(
          { error: "Anda tidak memiliki izin untuk mengakses draft ini" },
          { status: 403 }
        );
      }

      return NextResponse.json({ success: true, draft });
    }

    // Fetch latest client draft
    const draft = await prisma.project.findFirst({
      where: {
        clientId: user.id,
        status: "DRAFT",
      },
      orderBy: { updatedAt: "desc" },
    });

    return NextResponse.json({ success: true, draft: draft || null });
  } catch (error) {
    console.error("Get draft error:", error);
    return NextResponse.json(
      { error: "Gagal memuat draft proyek" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: "Silakan masuk terlebih dahulu untuk menyimpan draft" },
        { status: 401 }
      );
    }

    if (user.role !== "CLIENT" && user.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Hanya akun UMKM/Client yang dapat menyimpan draft proyek" },
        { status: 403 }
      );
    }

    const body = await req.json();
    const {
      draftId,
      title,
      description,
      category,
      budgetMin,
      budgetMax,
      complexityLevel,
      estimatedDuration,
      aiSummary,
      aiSuggestedStack,
      aiComplexity,
    } = body;

    const safeTitle = (typeof title === "string" && title.trim()) ? title.trim() : "Draft Proyek Tanpa Judul";
    const safeDesc = (typeof description === "string" && description.trim()) ? description.trim() : "Rancangan proyek belum diisi lengkap.";
    const safeCategory = (typeof category === "string" && category.trim()) ? category.trim() : "Web Development";
    const safeBudgetMin = Number(budgetMin) >= 0 ? Number(budgetMin) : 0;
    const safeBudgetMax = Number(budgetMax) >= safeBudgetMin ? Number(budgetMax) : safeBudgetMin;
    const safeComplexity = complexityLevel || "INTERMEDIATE";
    const safeDuration = estimatedDuration || "2-4 Minggu";

    let draft;

    if (draftId) {
      const existing = await prisma.project.findUnique({
        where: { id: draftId },
      });

      if (!existing || existing.status !== "DRAFT") {
        return NextResponse.json(
          { error: "Draft proyek yang akan diperbarui tidak ditemukan" },
          { status: 404 }
        );
      }

      if (existing.clientId !== user.id && user.role !== "ADMIN") {
        return NextResponse.json(
          { error: "Anda tidak berhak mengubah draft proyek milik pengguna lain" },
          { status: 403 }
        );
      }

      draft = await prisma.project.update({
        where: { id: draftId },
        data: {
          title: safeTitle,
          description: safeDesc,
          category: safeCategory,
          budgetMin: safeBudgetMin,
          budgetMax: safeBudgetMax,
          complexityLevel: safeComplexity,
          estimatedDuration: safeDuration,
          status: "DRAFT",
          aiSummary: aiSummary || null,
          aiSuggestedStack: aiSuggestedStack || null,
          aiComplexity: aiComplexity || null,
        },
      });
    } else {
      // Find latest DRAFT of this client, or create new
      const existingDraft = await prisma.project.findFirst({
        where: {
          clientId: user.id,
          status: "DRAFT",
        },
        orderBy: { updatedAt: "desc" },
      });

      if (existingDraft) {
        draft = await prisma.project.update({
          where: { id: existingDraft.id },
          data: {
            title: safeTitle,
            description: safeDesc,
            category: safeCategory,
            budgetMin: safeBudgetMin,
            budgetMax: safeBudgetMax,
            complexityLevel: safeComplexity,
            estimatedDuration: safeDuration,
            aiSummary: aiSummary || null,
            aiSuggestedStack: aiSuggestedStack || null,
            aiComplexity: aiComplexity || null,
          },
        });
      } else {
        const baseSlug = slugify(safeTitle) || "draft";
        const slug = `${baseSlug}-draft-${Math.floor(1000 + Math.random() * 9000)}`;

        draft = await prisma.project.create({
          data: {
            slug,
            title: safeTitle,
            description: safeDesc,
            category: safeCategory,
            budgetMin: safeBudgetMin,
            budgetMax: safeBudgetMax,
            complexityLevel: safeComplexity,
            estimatedDuration: safeDuration,
            status: "DRAFT",
            clientId: user.id,
            aiSummary: aiSummary || null,
            aiSuggestedStack: aiSuggestedStack || null,
            aiComplexity: aiComplexity || null,
          },
        });
      }
    }

    return NextResponse.json({
      success: true,
      draft,
      message: "Draft berhasil disimpan secara aman",
    });
  } catch (error) {
    console.error("Save draft error:", error);
    return NextResponse.json(
      { error: "Gagal menyimpan draft proyek" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: "Silakan masuk terlebih dahulu" },
        { status: 401 }
      );
    }

    if (user.role !== "CLIENT" && user.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Akses ditolak. Fitur draft hanya untuk akun UMKM/Client." },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(req.url);
    const draftId = searchParams.get("draftId");

    if (draftId) {
      const draft = await prisma.project.findUnique({
        where: { id: draftId },
      });

      if (!draft || draft.status !== "DRAFT") {
        return NextResponse.json({ success: true });
      }

      if (draft.clientId !== user.id && user.role !== "ADMIN") {
        return NextResponse.json(
          { error: "Akses ditolak" },
          { status: 403 }
        );
      }

      await prisma.project.delete({ where: { id: draftId } });
    } else {
      await prisma.project.deleteMany({
        where: {
          clientId: user.id,
          status: "DRAFT",
        },
      });
    }

    return NextResponse.json({
      success: true,
      message: "Draft berhasil dihapus",
    });
  } catch (error) {
    console.error("Delete draft error:", error);
    return NextResponse.json(
      { error: "Gagal menghapus draft" },
      { status: 500 }
    );
  }
}
