import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { ratingReviewSchema } from "@/lib/validations";
import { logAudit } from "@/lib/audit";

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const parsed = ratingReviewSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Data ulasan tidak valid" },
        { status: 400 }
      );
    }

    const { projectId, contractId, receiverId, rating, comment, roleType } = parsed.data;

    // Check existing review
    const existing = await prisma.review.findFirst({
      where: {
        projectId,
        authorId: user.id,
        receiverId,
      },
    });

    if (existing) {
      return NextResponse.json(
        { error: "Anda sudah memberikan review untuk project ini" },
        { status: 409 }
      );
    }

    const review = await prisma.review.create({
      data: {
        projectId,
        contractId,
        authorId: user.id,
        receiverId,
        rating,
        comment,
        roleType,
      },
    });

    // If review is for talent, recalculate talent's rating
    if (roleType === "CLIENT_TO_TALENT") {
      const talentReviews = await prisma.review.findMany({
        where: {
          receiverId,
          roleType: "CLIENT_TO_TALENT",
        },
      });

      const avgRating =
        talentReviews.reduce((acc, curr) => acc + curr.rating, 0) / talentReviews.length;

      const talentUser = await prisma.user.findUnique({
        where: { id: receiverId },
        include: { talentProfile: true },
      });

      if (talentUser?.talentProfile) {
        await prisma.talentProfile.update({
          where: { id: talentUser.talentProfile.id },
          data: {
            rating: Math.round(avgRating * 10) / 10,
            reviewCount: talentReviews.length,
          },
        });
      }
    }

    // Notify receiver
    await prisma.notification.create({
      data: {
        userId: receiverId,
        title: "Anda Mendapatkan Review Baru! ⭐",
        message: `${user.name} memberikan rating ${rating} bintang: "${comment.slice(0, 80)}..."`,
        type: "REVIEW_SUBMITTED",
        link: `/projects/${projectId}`,
      },
    });

    await logAudit({
      userId: user.id,
      action: "REVIEW_SUBMITTED",
      entityType: "Review",
      entityId: review.id,
      details: { rating, receiverId },
    });

    return NextResponse.json({
      success: true,
      review,
      message: "Ulasan dan rating berhasil dikirim!",
    });
  } catch (error) {
    console.error("Submit review error:", error);
    return NextResponse.json(
      { error: "Gagal mengirim ulasan" },
      { status: 500 }
    );
  }
}
