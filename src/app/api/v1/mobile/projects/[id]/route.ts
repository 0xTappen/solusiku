import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  apiError,
  authenticateMobile,
  failure,
  single,
} from "@/lib/mobile/http";
const schema = z
  .object({
    title: z.string().min(5).max(160),
    description: z.string().min(20).max(10000),
    category: z.string().min(1).max(80),
    budgetMin: z.coerce.number().int().min(50000),
    budgetMax: z.coerce.number().int().min(50000),
    complexityLevel: z.enum(["ENTRY", "INTERMEDIATE", "EXPERT"]).optional(),
    estimatedDuration: z.string().min(2).max(100),
  })
  .strict();
export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const a = await authenticateMobile(request);
    if ("response" in a) return a.response;
    if (a.user.role !== "CLIENT")
      return failure(403, "FORBIDDEN", "Only clients can update projects.");
    const { id } = await context.params,
      parsed = schema.partial().safeParse(await request.json());
    if (!parsed.success || !Object.keys(parsed.data).length)
      return failure(400, "VALIDATION_ERROR", "Invalid project update.");
    const owned = await prisma.project.findFirst({
      where: { id, clientId: a.user.id, status: { in: ["DRAFT", "OPEN"] } },
      select: { id: true },
    });
    if (!owned) return failure(404, "NOT_FOUND", "Editable project not found.");
    const row = await prisma.project.update({
      where: { id },
      data: parsed.data,
      select: {
        id: true,
        title: true,
        description: true,
        category: true,
        budgetMin: true,
        budgetMax: true,
        complexityLevel: true,
        estimatedDuration: true,
        status: true,
        updatedAt: true,
      },
    });
    return single({
      ...row,
      budgetMin: Math.round(row.budgetMin),
      budgetMax: Math.round(row.budgetMax),
      updatedAt: row.updatedAt.toISOString(),
    });
  } catch (e) {
    return apiError(e);
  }
}
