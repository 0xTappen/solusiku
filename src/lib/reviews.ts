import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export type ReviewInput = {
  projectId: string;
  contractId?: string;
  receiverId?: string;
  roleType?: "CLIENT_TO_TALENT" | "TALENT_TO_CLIENT";
  rating: number;
  comment: string;
};

export class ReviewSubmissionError extends Error {
  constructor(public readonly status: number, public readonly code: string, message: string) {
    super(message);
  }
}

// The unique (projectId, authorId) constraint is the final arbiter of concurrent submissions.
// Serializable retries also keep the talent rating aggregate correct when different contracts
// for the same talent are reviewed simultaneously.
export async function submitReview(author: { id: string; name: string }, input: ReviewInput) {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      return await prisma.$transaction(async (tx) => {
        const contract = input.contractId
          ? await tx.contract.findUnique({
              where: { id: input.contractId },
              select: { id: true, projectId: true, clientId: true, talentId: true, status: true, project: { select: { status: true, clientId: true, selectedTalentId: true } } },
            })
          : await tx.contract.findFirst({
              where: { projectId: input.projectId, status: "COMPLETED", OR: [{ clientId: author.id }, { talentId: author.id }] },
              select: { id: true, projectId: true, clientId: true, talentId: true, status: true, project: { select: { status: true, clientId: true, selectedTalentId: true } } },
            });
        if (!contract || contract.projectId !== input.projectId ||
            (contract.clientId !== author.id && contract.talentId !== author.id)) {
          throw new ReviewSubmissionError(404, "NOT_FOUND", "Kontrak proyek tidak ditemukan untuk akun ini.");
        }
        if (contract.status !== "COMPLETED" || contract.project.status !== "COMPLETED") {
          throw new ReviewSubmissionError(409, "NOT_COMPLETED", "Proyek dan kontrak harus selesai sebelum diulas.");
        }
        if (contract.clientId !== contract.project.clientId ||
            contract.talentId !== contract.project.selectedTalentId ||
            contract.clientId === contract.talentId) {
          throw new ReviewSubmissionError(409, "INVALID_CONTRACT", "Peserta kontrak dan proyek tidak cocok.");
        }
        const isClient = author.id === contract.clientId;
        const receiverId = isClient ? contract.talentId : contract.clientId;
        const roleType = isClient ? "CLIENT_TO_TALENT" : "TALENT_TO_CLIENT";
        if ((input.receiverId && input.receiverId !== receiverId) ||
            (input.roleType && input.roleType !== roleType)) {
          throw new ReviewSubmissionError(403, "FORBIDDEN", "Penerima atau peran ulasan tidak sesuai dengan kontrak.");
        }
        const review = await tx.review.create({
          data: { projectId: contract.projectId, contractId: contract.id, authorId: author.id,
            receiverId, roleType, rating: input.rating, comment: input.comment },
        });
        if (isClient) {
          const aggregate = await tx.review.aggregate({
            where: { receiverId, roleType: "CLIENT_TO_TALENT" },
            _avg: { rating: true }, _count: { _all: true },
          });
          await tx.talentProfile.updateMany({
            where: { userId: receiverId },
            data: { rating: Math.round((aggregate._avg.rating ?? 5) * 10) / 10,
              reviewCount: aggregate._count._all },
          });
        }
        const notification = await tx.notification.create({
          data: { userId: receiverId, title: "Ulasan Baru Diterima",
            message: `${author.name} memberikan penilaian ${input.rating}/5: "${input.comment.slice(0, 100)}"`,
            type: "REVIEW_SUBMITTED", link: `/projects/${input.projectId}` },
        });
        return { review, notification };
      }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    } catch (error) {
      if (error instanceof ReviewSubmissionError) throw error;
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === "P2002")
          throw new ReviewSubmissionError(409, "ALREADY_EXISTS", "Anda sudah memberikan review untuk proyek ini.");
        if (error.code === "P2034" && attempt < 2) continue;
      }
      throw error;
    }
  }
  throw new ReviewSubmissionError(503, "RETRY_LATER", "Konflik transaksi; silakan coba lagi.");
}


