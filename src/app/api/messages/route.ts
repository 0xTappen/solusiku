import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { dispatchNotificationPush } from "@/lib/mobile/push";

export async function GET(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const conversationId = searchParams.get("conversationId");

    if (conversationId) {
      const messages = await prisma.message.findMany({
        where: { conversationId },
        include: {
          sender: {
            select: { id: true, name: true, avatarUrl: true, role: true },
          },
        },
        orderBy: { createdAt: "asc" },
      });
      return NextResponse.json({ success: true, messages });
    }

    // List conversations for user
    const conversations = await prisma.conversation.findMany({
      where: {
        OR: [{ clientId: user.id }, { talentId: user.id }],
      },
      include: {
        client: { select: { id: true, name: true, avatarUrl: true } },
        talent: { select: { id: true, name: true, avatarUrl: true } },
        project: { select: { id: true, title: true, status: true } },
        messages: {
          orderBy: { createdAt: "desc" },
          take: 1,
        },
      },
      orderBy: { lastMessageAt: "desc" },
    });

    return NextResponse.json({ success: true, conversations });
  } catch (error) {
    console.error("Messages GET error:", error);
    return NextResponse.json({ error: "Gagal memuat pesan" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json();
    let { conversationId, recipientId, projectId, content, attachmentUrl, attachmentName } = body;

    if (!content || content.trim().length === 0) {
      return NextResponse.json({ error: "Isi pesan tidak boleh kosong" }, { status: 400 });
    }

    // If conversationId not provided, find or create
    if (!conversationId && recipientId) {
      const clientId = user.role === "CLIENT" ? user.id : recipientId;
      const talentId = user.role === "TALENT" ? user.id : recipientId;

      let conv = await prisma.conversation.findFirst({
        where: {
          clientId,
          talentId,
          projectId: projectId || undefined,
        },
      });

      if (!conv) {
        conv = await prisma.conversation.create({
          data: {
            clientId,
            talentId,
            projectId: projectId || null,
          },
        });
      }
      conversationId = conv.id;
    }

    if (!conversationId) {
      return NextResponse.json({ error: "Conversation ID diperlukan" }, { status: 400 });
    }

    const message = await prisma.message.create({
      data: {
        conversationId,
        senderId: user.id,
        content,
        attachmentUrl: attachmentUrl || null,
        attachmentName: attachmentName || null,
      },
      include: {
        sender: {
          select: { id: true, name: true, avatarUrl: true, role: true },
        },
      },
    });

    await prisma.conversation.update({
      where: { id: conversationId },
      data: { lastMessageAt: new Date() },
    });

    const conv = await prisma.conversation.findUnique({
      where: { id: conversationId },
      select: { clientId: true, talentId: true },
    });
    const recipientUserId = conv
      ? conv.clientId === user.id
        ? conv.talentId
        : conv.clientId
      : null;

    if (recipientUserId) {
      const senderName = user.name || "Seseorang";
      const snippet = content.length > 80 ? `${content.slice(0, 77)}...` : content;
      const notif = await prisma.notification.create({
        data: {
          userId: recipientUserId,
          title: `Pesan baru dari ${senderName}`,
          message: snippet,
          type: "MESSAGE",
          link: `/messages?conversationId=${conversationId}`,
        },
      });
      dispatchNotificationPush(notif).catch(() => {});
    }

    return NextResponse.json({ success: true, message });
  } catch (error) {
    console.error("Messages POST error:", error);
    return NextResponse.json({ error: "Gagal mengirim pesan" }, { status: 500 });
  }
}
