import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { dispatchNotificationPush } from "@/lib/mobile/push";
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
      const notification = await prisma.notification.create({
        data: {
          userId: project.clientId,
          title: "Proposal Baru Masuk!",
          message: `${a.user.name} mengajukan penawaran untuk project "${project.title}".`,
          type: "PROPOSAL_RECEIVED",
          link: `/projects/${id}`,
        },
      });

      await dispatchNotificationPush(notification);
      return single(
        {
          ...row,
          proposedBudget: Math.round(row.proposedBudget),
          createdAt: row.createdAt.toISOString(),
        },
        201,
      );
    } catch (e: unknown) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002")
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

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const a = await authenticateMobile(request);
    if ("response" in a) return a.response;
    if (a.user.role !== "CLIENT")
      return failure(403, "FORBIDDEN", "Only client accounts can accept proposals.");

    const { id } = await context.params;
    const body = (await request.json().catch(() => ({}))) as {
      proposalId?: string;
    };
    if (!body.proposalId || typeof body.proposalId !== "string") {
      return failure(400, "VALIDATION_ERROR", "Field proposalId is required.");
    }

    const project = await prisma.project.findFirst({
      where: { id, clientId: a.user.id },
      select: { id: true, title: true, status: true },
    });
    if (!project) return failure(404, "NOT_FOUND", "Project not found or you do not own it.");
    if (project.status !== "OPEN") {
      return failure(400, "BAD_REQUEST", "Project is not in OPEN status.");
    }

    const proposal = await prisma.proposal.findFirst({
      where: { id: body.proposalId, projectId: id, status: "PENDING" },
      include: { talent: { select: { id: true, name: true } } },
    });
    if (!proposal) {
      return failure(404, "NOT_FOUND", "Proposal not found or is no longer pending.");
    }

    const totalAmount = Math.round(proposal.proposedBudget);
    const platformFee = Math.round(totalAmount * 0.1);
    const talentEarnings = totalAmount - platformFee;

    const result = await prisma.$transaction(async (tx) => {
      await tx.proposal.update({
        where: { id: proposal.id },
        data: { status: "ACCEPTED" },
      });

      await tx.proposal.updateMany({
        where: { projectId: id, id: { not: proposal.id } },
        data: { status: "REJECTED" },
      });

      await tx.project.update({
        where: { id },
        data: {
          status: "IN_PROGRESS",
          selectedTalentId: proposal.talentId,
        },
      });

      const contract = await tx.contract.create({
        data: {
          projectId: id,
          clientId: a.user.id,
          talentId: proposal.talentId,
          proposalId: proposal.id,
          totalAmount,
          platformFee,
          talentEarnings,
          status: "ACTIVE",
        },
      });

      let parsedPlan: Array<{ title?: string; description?: string; amountPercentage?: number }> = [];
      if (proposal.milestonesPlan) {
        try {
          parsedPlan = JSON.parse(proposal.milestonesPlan);
        } catch {}
      }

      if (Array.isArray(parsedPlan) && parsedPlan.length > 0) {
        for (let i = 0; i < parsedPlan.length; i++) {
          const item = parsedPlan[i];
          const pct = item.amountPercentage || Math.round(100 / parsedPlan.length);
          const milestoneAmount = Math.round((totalAmount * pct) / 100);
          await tx.milestone.create({
            data: {
              contractId: contract.id,
              projectId: id,
              title: item.title || `Milestone ${i + 1}`,
              description: item.description || `Pelaksanaan pengerjaan tahap ${i + 1}`,
              order: i + 1,
              amount: milestoneAmount,
              status: "PENDING",
            },
          });
        }
      } else {
        const half = Math.round(totalAmount / 2);
        await tx.milestone.create({
          data: {
            contractId: contract.id,
            projectId: id,
            title: "Milestone 1: Desain & Arsitektur Solusi",
            description: "Perancangan spesifikasi, mockup, dan validasi dengan klien.",
            order: 1,
            amount: half,
            status: "PENDING",
          },
        });
        await tx.milestone.create({
          data: {
            contractId: contract.id,
            projectId: id,
            title: "Milestone 2: Implementasi & Serah Terima",
            description: "Pengembangan sistem, pengujian menyeluruh, dan dokumentasi operasional.",
            order: 2,
            amount: totalAmount - half,
            status: "PENDING",
          },
        });
      }

      const notification = await tx.notification.create({
        data: {
          userId: proposal.talentId,
          title: "Selamat! Penawaran Diterima",
          message: `Klien ${a.user.name} menerima penawaran Anda untuk "${project.title}". Kontrak telah aktif!`,
          type: "PROPOSAL_ACCEPTED",
          link: `/me/contracts`,
        },
      });

      return { contract, notification };
    });

    await dispatchNotificationPush(result.notification);
    return single(
      {
        contractId: result.contract.id,
        status: result.contract.status,
        totalAmount: result.contract.totalAmount,
      },
      200,
    );
  } catch (e) {
    return apiError(e);
  }
}




