import { prisma } from "@/lib/prisma";
import {
  apiError,
  authenticateMobile,
  failure,
  single,
} from "@/lib/mobile/http";
import { z } from "zod";
export async function POST(request: Request) {
  try {
    const a = await authenticateMobile(request);
    if ("response" in a) return a.response;
    if (a.user.role !== "TALENT")
      return failure(
        403,
        "FORBIDDEN",
        "Only talent accounts can manage portfolios.",
      );
    const parsed = z
      .object({
        title: z.string().trim().min(2).max(120),
        description: z.string().trim().min(5).max(3000),
        category: z.string().trim().min(2).max(80),
        technologyStack: z
          .array(z.string().trim().min(1).max(50))
          .max(30)
          .default([]),
        storagePath: z.string().min(1).max(500),
        fileName: z.string().min(1).max(200),
        contentType: z
          .string()
          .regex(/^(image\/(jpeg|png|webp)|application\/pdf)$/),
        sizeBytes: z
          .number()
          .int()
          .positive()
          .max(20 * 1024 * 1024),
      })
      .strict()
      .safeParse(await request.json());
    if (!parsed.success)
      return failure(400, "VALIDATION_ERROR", "Invalid portfolio metadata.");
    const d = parsed.data;
    const uid = (
      await prisma.firebaseAccount.findUnique({
        where: { userId: a.user.id },
        select: { firebaseUid: true },
      })
    )?.firebaseUid;
    if (!uid || !d.storagePath.startsWith(`users/${uid}/portfolio/`))
      return failure(
        403,
        "FORBIDDEN",
        "Storage path must be in this account's Firebase Storage portfolio directory.",
      );
    const profile = await prisma.talentProfile.findUnique({
      where: { userId: a.user.id },
      select: { id: true },
    });
    if (!profile)
      return failure(
        409,
        "PROFILE_INCOMPLETE",
        "Create a talent profile before adding portfolio entries.",
      );
    const row = await prisma.portfolio.create({
      data: {
        talentProfileId: profile.id,
        title: d.title,
        description: d.description,
        category: d.category,
        tags: d.technologyStack.join(","),
        imageUrl: null,
      },
    });
    return single(
      {
        id: row.id,
        title: row.title,
        description: row.description,
        category: row.category,
        technologyStack: d.technologyStack,
        storagePath: d.storagePath,
        fileName: d.fileName,
        contentType: d.contentType,
        sizeBytes: d.sizeBytes,
        createdAt: row.createdAt.toISOString(),
      },
      201,
    );
  } catch (e) {
    return apiError(e);
  }
}
export async function GET(request: Request) {
  try {
    const a = await authenticateMobile(request);
    if ("response" in a) return a.response;
    if (a.user.role !== "TALENT")
      return failure(
        403,
        "FORBIDDEN",
        "Only talent accounts can view this portfolio.",
      );
    const p = await prisma.talentProfile.findUnique({
      where: { userId: a.user.id },
      select: {
        portfolios: {
          orderBy: { createdAt: "desc" },
          select: {
            id: true,
            title: true,
            description: true,
            category: true,
            tags: true,
            imageUrl: true,
            createdAt: true,
          },
        },
      },
    });
    return single(
      p?.portfolios.map((r) => ({
        id: r.id,
        title: r.title,
        description: r.description,
        category: r.category,
        technologyStack: r.tags?.split(",").filter(Boolean) ?? [],
        fileReference: null,
        createdAt: r.createdAt.toISOString(),
      })) ?? [],
    );
  } catch (e) {
    return apiError(e);
  }
}
