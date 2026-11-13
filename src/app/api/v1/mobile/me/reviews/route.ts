import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  apiError,
  authenticateMobile,
  failure,
  paginated,
  parsePagination,
  single,
} from "@/lib/mobile/http";
import { ratingReviewSchema } from "@/lib/validations";
export async function GET(request: Request) {
  try {
    const a = await authenticateMobile(request);
    if ("response" in a) return a.response;
    const p = parsePagination(new URL(request.url).searchParams);
    if (!p) return failure(400, "VALIDATION_ERROR", "Invalid pagination.");
    const [rows, total] = await prisma.$transaction([
      prisma.review.findMany({
        where: { receiverId: a.user.id },
        skip: p.skip,
        take: p.limit,
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          projectId: true,
          rating: true,
          comment: true,
          roleType: true,
          createdAt: true,
          author: { select: { id: true, name: true, avatarUrl: true } },
        },
      }),
      prisma.review.count({ where: { receiverId: a.user.id } }),
    ]);
    return paginated(
      rows.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() })),
      p.page,
      p.limit,
      total,
    );
  } catch (e) {
    return apiError(e);
  }
}
export async function POST(request: Request) {
  try {
    const a = await authenticateMobile(request);
    if ("response" in a) return a.response;
    const parsed = ratingReviewSchema.safeParse(await request.json());
    if (!parsed.success)
      return failure(
        400,
        "VALIDATION_ERROR",
        parsed.error.issues[0]?.message ?? "Invalid review.",
      );
    const d = parsed.data;
    const contract = await prisma.contract.findFirst({
      where: {
        id: d.contractId,
        projectId: d.projectId,
        status: "COMPLETED",
        OR: [{ clientId: a.user.id }, { talentId: a.user.id }],
      },
      select: { id: true, clientId: true, talentId: true },
    });
    if (!contract)
      return failure(404, "NOT_FOUND", "Completed contract not found.");
    const expected =
        contract.clientId === a.user.id ? contract.talentId : contract.clientId,
      expectedType =
        contract.clientId === a.user.id
          ? "CLIENT_TO_TALENT"
          : "TALENT_TO_CLIENT";
    if (d.receiverId !== expected || d.roleType !== expectedType)
      return failure(
        403,
        "FORBIDDEN",
        "Review recipient does not match project participants.",
      );
    try {
      const r = await prisma.review.create({
        data: {
          projectId: d.projectId,
          contractId: d.contractId,
          authorId: a.user.id,
          receiverId: expected,
          rating: d.rating,
          comment: d.comment,
          roleType: d.roleType,
        },
        select: {
          id: true,
          projectId: true,
          rating: true,
          comment: true,
          createdAt: true,
        },
      });
      return single({ ...r, createdAt: r.createdAt.toISOString() }, 201);
    } catch (e: any) {
      if (e?.code === "P2002")
        return failure(409, "CONFLICT", "Review already exists.");
      throw e;
    }
  } catch (e) {
    return apiError(e);
  }
}
