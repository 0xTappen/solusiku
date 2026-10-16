import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ reviewId: string; recId: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { reviewId, recId } = await params;

  try {
    const review = await prisma.cVReview.findUnique({
      where: { id: reviewId },
      select: { userId: true },
    });

    if (!review) {
      return NextResponse.json({ error: "Review tidak ditemukan." }, { status: 404 });
    }

    if (review.userId !== user.id && user.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await req.json();
    const { status, improvedSnippet } = body;

    const allowedStatuses = ["PENDING", "ACCEPTED", "EDITED", "REJECTED"];
    if (status && !allowedStatuses.includes(status)) {
      return NextResponse.json(
        { error: `Status tidak valid. Harus salah satu dari: ${allowedStatuses.join(", ")}` },
        { status: 400 }
      );
    }

    const existingRec = await prisma.cVRecommendation.findFirst({
      where: { id: recId, reviewId },
    });

    if (!existingRec) {
      return NextResponse.json(
        { error: "Rekomendasi tidak ditemukan untuk review ini." },
        { status: 404 }
      );
    }

    const updated = await prisma.cVRecommendation.update({
      where: { id: recId },
      data: {
        ...(status ? { status } : {}),
        ...(typeof improvedSnippet === "string" ? { improvedSnippet } : {}),
      },
    });

    return NextResponse.json({
      success: true,
      recommendation: updated,
    });
  } catch (error: any) {
    console.error("Update recommendation error:", error);
    return NextResponse.json(
      { error: "Gagal memperbarui status rekomendasi." },
      { status: 500 }
    );
  }
}
