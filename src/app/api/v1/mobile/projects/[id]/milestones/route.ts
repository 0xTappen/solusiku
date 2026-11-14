import { prisma } from "@/lib/prisma";
import {
  apiError,
  authenticateMobile,
  failure,
  paginated,
  single,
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

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const a = await authenticateMobile(request);
    if ("response" in a) return a.response;

    const { id } = await context.params;
    const body = (await request.json().catch(() => ({}))) as {
      milestoneId?: string;
      action?: "SUBMIT" | "APPROVE" | "PAY";
      submissionUrl?: string;
      submissionNotes?: string;
    };

    if (!body.milestoneId || !body.action) {
      return failure(400, "VALIDATION_ERROR", "milestoneId and action are required.");
    }

    const milestone = await prisma.milestone.findFirst({
      where: { id: body.milestoneId, projectId: id },
      include: {
        project: {
          select: { id: true, title: true, clientId: true, selectedTalentId: true },
        },
        contract: {
          select: { id: true, clientId: true, talentId: true },
        },
      },
    });

    if (!milestone) return failure(404, "NOT_FOUND", "Milestone not found.");

    if (body.action === "SUBMIT") {
      if (a.user.role !== "TALENT" || milestone.contract?.talentId !== a.user.id) {
        return failure(403, "FORBIDDEN", "Only the assigned talent can submit deliverables.");
      }
      const updated = await prisma.milestone.update({
        where: { id: milestone.id },
        data: {
          status: "SUBMITTED",
          submissionUrl: body.submissionUrl ?? null,
          submissionNotes: body.submissionNotes ?? "Hasil pengerjaan dikirim via Solusiku Mobile",
        },
      });
      await prisma.notification.create({
        data: {
          userId: milestone.project.clientId,
          title: "Hasil Kerja Milestone Diserahkan",
          message: `Talenta telah menyerahkan deliverable untuk "${milestone.title}". Silakan periksa dan beri persetujuan.`,
          type: "MILESTONE_SUBMITTED",
          link: `/me/contracts`,
        },
      });
      return single(updated, 200);
    }

    if (body.action === "APPROVE") {
      if (a.user.role !== "CLIENT" || milestone.project.clientId !== a.user.id) {
        return failure(403, "FORBIDDEN", "Only the project owner can approve milestones.");
      }
      const updated = await prisma.milestone.update({
        where: { id: milestone.id },
        data: { status: "APPROVED" },
      });

      // Check if all milestones are approved
      const remaining = await prisma.milestone.count({
        where: { projectId: id, status: { not: "APPROVED" } },
      });

      if (remaining === 0) {
        if (milestone.contractId) {
          await prisma.contract.update({
            where: { id: milestone.contractId },
            data: { status: "COMPLETED", endDate: new Date() },
          });
        }
        await prisma.project.update({
          where: { id },
          data: { status: "COMPLETED" },
        });
      }

      await prisma.notification.create({
        data: {
          userId: milestone.contract?.talentId ?? milestone.project.selectedTalentId ?? "",
          title: "Milestone Disetujui!",
          message: `Klien telah menyetujui "${milestone.title}". Dana pengerjaan berhasil dilepaskan.`,
          type: "MILESTONE_APPROVED",
          link: `/me/contracts`,
        },
      });

      return single({ ...updated, contractCompleted: remaining === 0 }, 200);
    }

    if (body.action === "PAY") {
      if (a.user.role !== "CLIENT" || milestone.project.clientId !== a.user.id) {
        return failure(403, "FORBIDDEN", "Only the project owner can fund milestones.");
      }
      const updated = await prisma.milestone.update({
        where: { id: milestone.id },
        data: { status: "FUNDED" },
      });
      return single({ ...updated, simulatedPayment: true }, 200);
    }

    return failure(400, "BAD_REQUEST", "Unsupported action.");
  } catch (e) {
    return apiError(e);
  }
}
