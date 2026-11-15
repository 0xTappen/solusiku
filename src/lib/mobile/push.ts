import { getApps, initializeApp, cert } from "firebase-admin/app";
import { getMessaging } from "firebase-admin/messaging";
import type { Notification } from "@prisma/client";
import { prisma } from "@/lib/prisma";

function messaging() {
  if (!process.env.FIREBASE_PROJECT_ID || !process.env.FIREBASE_CLIENT_EMAIL || !process.env.FIREBASE_PRIVATE_KEY) return null;
  const app = getApps().find((app) => app.name === "solusiku-push") ?? initializeApp({
    credential: cert({
      projectId: process.env.FIREBASE_PROJECT_ID,
      clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
      privateKey: process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, "\n"),
    }),
  }, "solusiku-push");
  return getMessaging(app);
}

// Persist the in-app notification first; push delivery is best effort and never
// changes the result of the user action. Never log device tokens or credentials.
export async function dispatchNotificationPush(notification: Pick<Notification, "id" | "userId" | "title" | "message" | "type" | "link">): Promise<void> {
  try {
    const client = messaging();
    if (!client) {
      console.warn("FCM dispatch disabled: Firebase Admin credentials are not configured.");
      return;
    }
    const devices = await prisma.mobileDevice.findMany({
      where: { userId: notification.userId }, select: { fcmToken: true },
    });
    for (let i = 0; i < devices.length; i += 500) {
      const tokens = devices.slice(i, i + 500).map((device) => device.fcmToken);
      const result = await client.sendEachForMulticast({
        tokens,
        notification: { title: notification.title, body: notification.message },
        data: {
          notificationId: notification.id,
          type: notification.type,
          ...(notification.link ? { link: notification.link } : {}),
        },
        android: { priority: "high", notification: { channelId: "solusiku_notifications" } },
      });
      const invalid = result.responses.flatMap((response, index) =>
        response.error && ["messaging/registration-token-not-registered", "messaging/invalid-registration-token"].includes(response.error.code)
          ? [tokens[index]] : [],
      );
      if (invalid.length) await prisma.mobileDevice.deleteMany({ where: { fcmToken: { in: invalid } } });
      if (result.failureCount) console.warn(`FCM dispatch had ${result.failureCount} unsuccessful delivery attempts.`);
    }
  } catch {
    console.error("FCM dispatch failed; in-app notification remains available.");
  }
}


