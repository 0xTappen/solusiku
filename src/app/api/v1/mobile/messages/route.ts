import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { dispatchNotificationPush } from "@/lib/mobile/push";
import {
  apiError,
  authenticateMobile,
  failure,
  paginated,
  parsePagination,
  single,
} from "@/lib/mobile/http";

const messageSchema = z
  .object({
    conversationId: z.string().trim().min(1).max(100).optional(),
    recipientId: z.string().trim().min(1).max(100).optional(),
    projectId: z.string().trim().min(1).max(100).optional(),
    content: z.string().trim().max(5000).default(""),
    attachmentUrl: z.string().trim().url().optional(),
    attachmentName: z.string().trim().max(255).optional(),
  })
  .strict()
  .refine(
    (val) => val.content.length > 0 || Boolean(val.attachmentUrl),
    "Content or attachmentUrl must be provided",
  );

export async function GET(request: Request) {
  try {
    const auth = await authenticateMobile(request);
    if ("response" in auth) return auth.response;
    const params = new URL(request.url).searchParams;
    const page = parsePagination(params);
    if (!page) return failure(400, "VALIDATION_ERROR", "Invalid pagination.");
    const conversationId = params.get("conversationId");
    if (conversationId) {
      const conversation = await prisma.conversation.findFirst({
        where: {
          id: conversationId,
          OR: [{ clientId: auth.user.id }, { talentId: auth.user.id }],
        },
        select: { id: true },
      });
      if (!conversation)
        return failure(404, "NOT_FOUND", "Conversation not found.");

      // Mark unread messages in this conversation as read for the current user
      await prisma.message.updateMany({
        where: {
          conversationId,
          senderId: { not: auth.user.id },
          isRead: false,
        },
        data: { isRead: true },
      });

      const [rows, total] = await prisma.$transaction([
        prisma.message.findMany({
          where: { conversationId },
          skip: page.skip,
          take: page.limit,
          orderBy: { createdAt: "asc" },
          include: {
            sender: {
              select: { id: true, name: true, avatarUrl: true, role: true },
            },
          },
        }),
        prisma.message.count({ where: { conversationId } }),
      ]);
      return paginated(rows, page.page, page.limit, total);
    }
    const where = {
      OR: [{ clientId: auth.user.id }, { talentId: auth.user.id }],
    };
    const [rows, total] = await prisma.$transaction([
      prisma.conversation.findMany({
        where,
        skip: page.skip,
        take: page.limit,
        orderBy: { lastMessageAt: "desc" },
        include: {
          client: { select: { id: true, name: true, avatarUrl: true } },
          talent: { select: { id: true, name: true, avatarUrl: true } },
          project: { select: { id: true, title: true, status: true } },
          messages: { orderBy: { createdAt: "desc" }, take: 1 },
          _count: {
            select: {
              messages: {
                where: {
                  isRead: false,
                  senderId: { not: auth.user.id },
                },
              },
            },
          },
        },
      }),
      prisma.conversation.count({ where }),
    ]);

    const formattedRows = rows.map((row) => ({
      ...row,
      unreadCount: row._count?.messages ?? 0,
    }));

    return paginated(formattedRows, page.page, page.limit, total);
  } catch (error) {
    return apiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const auth = await authenticateMobile(request);
    if ("response" in auth) return auth.response;
    const parsed = messageSchema.safeParse(await request.json());
    if (!parsed.success)
      return failure(
        400,
        "VALIDATION_ERROR",
        parsed.error.issues[0]?.message ?? "Invalid message.",
      );
    const input = parsed.data;
    let conversationId = input.conversationId;
    if (!conversationId) {
      if (!input.recipientId)
        return failure(
          400,
          "VALIDATION_ERROR",
          "Conversation or recipient is required.",
        );
      if (auth.user.role !== "CLIENT" && auth.user.role !== "TALENT")
        return failure(
          403,
          "FORBIDDEN",
          "Only clients and talents can message.",
        );
      if (input.recipientId === auth.user.id)
        return failure(400, "VALIDATION_ERROR", "Cannot message yourself.");
      const clientId =
        auth.user.role === "CLIENT" ? auth.user.id : input.recipientId;
      const talentId =
        auth.user.role === "TALENT" ? auth.user.id : input.recipientId;
      const other = await prisma.user.findUnique({
        where: { id: input.recipientId },
        select: { id: true, role: true, isActive: true },
      });
      if (
        !other ||
        !other.isActive ||
        (auth.user.role === "CLIENT"
          ? other.role !== "TALENT"
          : other.role !== "CLIENT")
      )
        return failure(404, "NOT_FOUND", "Recipient not found.");
      if (input.projectId) {
        const project = await prisma.project.findFirst({
          where: {
            id: input.projectId,
            clientId,
            status: { in: ["OPEN", "IN_PROGRESS", "COMPLETED"] },
          },
          select: { id: true },
        });
        if (!project) return failure(404, "NOT_FOUND", "Project not found.");
      }
      const existing = await prisma.conversation.findFirst({
        where: { clientId, talentId, projectId: input.projectId ?? null },
        select: { id: true },
      });
      const conversation =
        existing ??
        (await prisma.conversation.create({
          data: { clientId, talentId, projectId: input.projectId ?? null },
          select: { id: true },
        }));
      conversationId = conversation.id;
    }
    const conversation = await prisma.conversation.findFirst({
      where: {
        id: conversationId,
        OR: [{ clientId: auth.user.id }, { talentId: auth.user.id }],
      },
      select: { id: true, clientId: true, talentId: true },
    });
    if (!conversation)
      return failure(404, "NOT_FOUND", "Conversation not found.");
    const message = await prisma.$transaction(async (tx) => {
      const row = await tx.message.create({
        data: {
          conversationId: conversation.id,
          senderId: auth.user.id,
          content: input.content || (input.attachmentName ? `[Lampiran: ${input.attachmentName}]` : "[Lampiran berkas]"),
          attachmentUrl: input.attachmentUrl ?? null,
          attachmentName: input.attachmentName ?? null,
        },
        include: {
          sender: {
            select: { id: true, name: true, avatarUrl: true, role: true },
          },
        },
      });
      await tx.conversation.update({
        where: { id: conversation.id },
        data: { lastMessageAt: new Date() },
      });
      return row;
    });

    const recipientUserId =
      conversation.clientId === auth.user.id
        ? conversation.talentId
        : conversation.clientId;

    if (recipientUserId) {
      const senderName = auth.user.name || "Seseorang";
      const snippet =
        input.content.length > 80
          ? `${input.content.slice(0, 77)}...`
          : input.content;
      prisma.notification
        .create({
          data: {
            userId: recipientUserId,
            title: `Pesan baru dari ${senderName}`,
            message: snippet,
            type: "MESSAGE",
            link: `/messages?conversationId=${conversation.id}`,
          },
        })
        .then((notif) => dispatchNotificationPush(notif))
        .catch(() => {});
    }

    return single(message, 201);
  } catch (error) {
    return apiError(error);
  }
}
