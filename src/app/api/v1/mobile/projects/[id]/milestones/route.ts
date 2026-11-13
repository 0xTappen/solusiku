import { prisma } from "@/lib/prisma";
import {
  apiError,
  authenticateMobile,
  failure,
  paginated,
} from "@/lib/mobile/http";
export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const a = await authenticateMobile(request);
    if ("response" in a) return a.response;
    const { id } = await context.params;
    const project = await prisma.project.findUnique({
      where: { id },
      select: {
        id: true,
        status: true,
        clientId: true,
        selectedTalentId: true,
        contracts: { select: { clientId: true, talentId: true } },
      },
    });
    if (
      !project ||
      !(
        project.clientId === a.user.id ||
        project.selectedTalentId === a.user.id ||
        project.contracts.some(
          (c) => c.clientId === a.user.id || c.talentId === a.user.id,
        )
      )
    )
      return failure(404, "NOT_FOUND", "Project not found.");
    const u = new URL(request.url),
      page = Number(u.searchParams.get("page") ?? 1),
      limit = Number(u.searchParams.get("limit") ?? 12);
    if (
      !Number.isSafeInteger(page) ||
      page < 1 ||
      !Number.isSafeInteger(limit) ||
      limit < 1 ||
      limit > 50
    )
      return failure(400, "VALIDATION_ERROR", "Invalid pagination.");
    const where = { projectId: id };
    const [rows, total] = await prisma.$transaction([
      prisma.milestone.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { order: "asc" },
        select: {
          id: true,
          title: true,
          description: true,
          order: true,
          amount: true,
          dueDate: true,
          status: true,
          submissionNotes: true,
          submissionUrl: true,
          createdAt: true,
          updatedAt: true,
        },
      }),
      prisma.milestone.count({ where }),
    ]);
    return paginated(
      rows.map((r) => ({
        ...r,
        amount: Math.round(r.amount),
        dueDate: r.dueDate?.toISOString() ?? null,
        createdAt: r.createdAt.toISOString(),
        updatedAt: r.updatedAt.toISOString(),
      })),
      page,
      limit,
      total,
    );
  } catch (e) {
    return apiError(e);
  }
}
