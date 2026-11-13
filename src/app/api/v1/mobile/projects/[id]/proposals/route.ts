import { prisma } from "@/lib/prisma";
import {
  apiError,
  authenticateMobile,
  failure,
  paginated,
  single,
} from "@/lib/mobile/http";
import { proposalSchema } from "@/lib/validations";
export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const a = await authenticateMobile(request);
    if ("response" in a) return a.response;
    if (a.user.role !== "TALENT")
      return failure(
        403,
        "FORBIDDEN",
        "Only talent accounts can submit proposals.",
      );
    const { id } = await context.params;
    const parsed = proposalSchema
      .omit({ projectId: true })
      .safeParse(await request.json());
    if (!parsed.success)
      return failure(
        400,
        "VALIDATION_ERROR",
        parsed.error.issues[0]?.message ?? "Invalid proposal payload.",
      );
    const project = await prisma.project.findUnique({
      where: { id },
      select: {
        id: true,
        title: true,
        status: true,
        clientId: true,
        budgetMin: true,
        budgetMax: true,
      },
    });
    if (!project || project.status !== "OPEN")
      return failure(404, "NOT_FOUND", "Project is not accepting proposals.");
    const d = parsed.data;
    try {
      const row = await prisma.proposal.create({
        data: {
          projectId: id,
          talentId: a.user.id,
          coverLetter: d.coverLetter,
          proposedBudget: d.proposedBudget,
          proposedDuration: d.proposedDuration,
          aiAssisted: d.aiAssisted,
          milestonesPlan: d.milestonesPlan,
        },
        select: {
          id: true,
          projectId: true,
          coverLetter: true,
          proposedBudget: true,
          proposedDuration: true,
          status: true,
          createdAt: true,
        },
      });
      await prisma.notification.create({
        data: {
          userId: project.clientId,
          title: "Proposal Baru Masuk!",
          message: `${a.user.name} mengajukan penawaran untuk project "${project.title}".`,
          type: "PROPOSAL_RECEIVED",
          link: `/projects/${id}`,
        },
      });
      return single(
        {
          ...row,
          proposedBudget: Math.round(row.proposedBudget),
          createdAt: row.createdAt.toISOString(),
        },
        201,
      );
    } catch (e: any) {
      if (e?.code === "P2002")
        return failure(
          409,
          "CONFLICT",
          "You already submitted a proposal for this project.",
        );
      throw e;
    }
  } catch (e) {
    return apiError(e);
  }
}
export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const a = await authenticateMobile(request);
    if ("response" in a) return a.response;
    if (a.user.role !== "CLIENT")
      return failure(
        403,
        "FORBIDDEN",
        "Only clients can view project proposals.",
      );
    const { id } = await context.params;
    const owned = await prisma.project.findFirst({
      where: { id, clientId: a.user.id },
      select: { id: true },
    });
    if (!owned) return failure(404, "NOT_FOUND", "Project not found.");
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
      prisma.proposal.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          coverLetter: true,
          proposedBudget: true,
          proposedDuration: true,
          status: true,
          createdAt: true,
          talent: {
            select: {
              id: true,
              name: true,
              avatarUrl: true,
              city: true,
              talentProfile: {
                select: { title: true, rating: true, reviewCount: true },
              },
            },
          },
        },
      }),
      prisma.proposal.count({ where }),
    ]);
    return paginated(
      rows.map((r) => ({
        ...r,
        proposedBudget: Math.round(r.proposedBudget),
        createdAt: r.createdAt.toISOString(),
      })),
      page,
      limit,
      total,
    );
  } catch (e) {
    return apiError(e);
  }
}
