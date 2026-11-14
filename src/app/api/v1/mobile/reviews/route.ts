import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { authenticateMobile, failure, single } from "@/lib/mobile/http";

const schema = z.object({
  projectId: z.string().trim().min(1, "Project ID diperlukan"),
  contractId: z.string().trim().optional(),
  receiverId: z.string().trim().min(1, "Receiver ID diperlukan"),
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().min(3, "Ulasan minimal 3 karakter").max(2000),
  roleType: z.enum(["CLIENT_TO_TALENT", "TALENT_TO_CLIENT"]),
}).strict();

export async function POST(request: Request) {
  try {
    const auth = await authenticateMobile(request);
    if ("response" in auth) return auth.response;

    const parsed = schema.safeParse(await request.json().catch(() => ({})));
    if (!parsed.success) {
      return failure(400, "VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Invalid review request.");
    }

    const { projectId, contractId, receiverId, rating, comment, roleType } = parsed.data;

    let resolvedContractId = contractId;
    if (!resolvedContractId) {
      const contract = await prisma.contract.findFirst({
        where: { projectId },
        select: { id: true },
      });
      if (contract) resolvedContractId = contract.id;
    }

    if (!resolvedContractId) {
      return failure(400, "VALIDATION_ERROR", "Kontrak untuk proyek ini belum ditemukan.");
    }

    // Check existing review
    const existing = await prisma.review.findFirst({
      where: {
        projectId,
        authorId: auth.user.id,
        receiverId,
      },
    });

    if (existing) {
      return failure(409, "ALREADY_EXISTS", "Anda sudah memberikan review untuk project ini.");
    }

    const review = await prisma.review.create({
      data: {
        projectId,
        contractId: resolvedContractId,
        authorId: auth.user.id,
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
          },
        });
      }
    }

    // Create notification for receiver
    await prisma.notification.create({
      data: {
        userId: receiverId,
        title: "Ulasan Baru Diterima",
        message: `${auth.user.name} memberikan penilaian ★ ${rating}/5: "${comment.slice(0, 100)}"`,
        type: "NEW_REVIEW",
        link: `/profile`,
      },
    });

    return single(review, 201);
  } catch (error) {
    console.error("Mobile create review error:", error);
    return failure(
      500,
      "REVIEW_ERROR",
      error instanceof Error ? error.message : "Gagal menyimpan ulasan."
    );
  }
}
