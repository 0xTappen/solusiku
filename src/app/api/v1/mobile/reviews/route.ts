import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { authenticateMobile, failure, single } from "@/lib/mobile/http";

const schema = z.object({
  projectId: z.string().trim().min(1, "Project ID diperlukan"),
  contractId: z.string().trim().optional(),
  receiverId: z.string().trim().optional(),
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().min(3, "Ulasan minimal 3 karakter").max(2000),
  roleType: z.enum(["CLIENT_TO_TALENT", "TALENT_TO_CLIENT"]).optional(),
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
    let resolvedReceiverId = receiverId && receiverId.length > 0 ? receiverId : undefined;

    const contract = await prisma.contract.findFirst({
      where: { projectId },
      select: { id: true, clientId: true, talentId: true },
    });
    if (contract) {
      if (!resolvedContractId) resolvedContractId = contract.id;
      if (!resolvedReceiverId) {
        resolvedReceiverId = auth.user.id === contract.clientId ? contract.talentId : contract.clientId;
      }
    }

    if (!resolvedReceiverId) {
      const proj = await prisma.project.findUnique({
        where: { id: projectId },
        select: { clientId: true, selectedTalentId: true },
      });
      if (proj) {
        resolvedReceiverId = auth.user.id === proj.clientId ? proj.selectedTalentId ?? undefined : proj.clientId;
      }
    }

    if (!resolvedContractId) {
      return failure(400, "VALIDATION_ERROR", "Kontrak untuk proyek ini belum ditemukan.");
    }

    if (!resolvedReceiverId) {
      return failure(400, "VALIDATION_ERROR", "Penerima ulasan (Receiver ID) tidak ditemukan.");
    }

    const finalReceiverId: string = resolvedReceiverId;
    const finalContractId: string = resolvedContractId;
    const resolvedRoleType = roleType ?? (auth.user.id === contract?.clientId ? "CLIENT_TO_TALENT" : "TALENT_TO_CLIENT");

    // Check existing review
    const existing = await prisma.review.findFirst({
      where: {
        projectId,
        authorId: auth.user.id,
        receiverId: finalReceiverId,
      },
    });

    if (existing) {
      return failure(409, "ALREADY_EXISTS", "Anda sudah memberikan review untuk project ini.");
    }

    const review = await prisma.review.create({
      data: {
        projectId,
        contractId: finalContractId,
        authorId: auth.user.id,
        receiverId: finalReceiverId,
        rating,
        comment,
        roleType: resolvedRoleType,
      },
    });

    // If review is for talent, recalculate talent's rating
    if (resolvedRoleType === "CLIENT_TO_TALENT") {
      const talentReviews = await prisma.review.findMany({
        where: {
          receiverId: finalReceiverId,
          roleType: "CLIENT_TO_TALENT",
        },
      });

      const avgRating =
        talentReviews.reduce((acc, curr) => acc + curr.rating, 0) / talentReviews.length;

      const talentUser = await prisma.user.findUnique({
        where: { id: finalReceiverId },
        include: { talentProfile: true },
      });

      if (talentUser?.talentProfile) {
        await prisma.talentProfile.update({
          where: { id: talentUser.talentProfile.id },
          data: {
            rating: Math.round(avgRating * 10) / 10,
            reviewCount: talentReviews.length,
            completedProjects: { increment: 1 },
          },
        });
      }
    }

    // Create notification for receiver
    await prisma.notification.create({
      data: {
        userId: finalReceiverId,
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
