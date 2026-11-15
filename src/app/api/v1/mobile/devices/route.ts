import { prisma } from "@/lib/prisma";
import {
  apiError,
  authenticateMobile,
  failure,
  paginated,
  parsePagination,
  single,
} from "@/lib/mobile/http";
import { z } from "zod";
export async function POST(request: Request) {
  try {
    const a = await authenticateMobile(request);
    if ("response" in a) return a.response;
    const d = z
      .object({
        deviceId: z.string().trim().min(8).max(200),
        fcmToken: z.string().min(20).max(4096),
        platform: z.enum(["ANDROID", "IOS"]),
      })
      .strict()
      .safeParse(await request.json());
    if (!d.success)
      return failure(400, "VALIDATION_ERROR", "Invalid device registration.");
    // FCM requires the original opaque token; a hash cannot be used to send.
    // Transfer token ownership atomically when a device changes accounts.
    const r = await prisma.$transaction(async (tx) => {
      await tx.mobileDevice.deleteMany({
        where: { fcmToken: d.data.fcmToken, NOT: { userId: a.user.id, deviceId: d.data.deviceId } },
      });
      return tx.mobileDevice.upsert({
        where: { userId_deviceId: { userId: a.user.id, deviceId: d.data.deviceId } },
        update: { fcmToken: d.data.fcmToken, platform: d.data.platform },
        create: { userId: a.user.id, ...d.data },
      });
    });
    return single(
      {
        id: r.id,
        deviceId: r.deviceId,
        platform: r.platform,
        registeredAt: r.createdAt.toISOString(),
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
    const u = new URL(request.url),
      p = parsePagination(u.searchParams);
    if (!p) return failure(400, "VALIDATION_ERROR", "Invalid pagination.");
    const [rows, total] = await prisma.$transaction([
      prisma.mobileDevice.findMany({
        where: { userId: a.user.id },
        skip: p.skip,
        take: p.limit,
        select: { id: true, deviceId: true, platform: true, createdAt: true },
      }),
      prisma.mobileDevice.count({ where: { userId: a.user.id } }),
    ]);
    return paginated(
      rows.map((x) => ({ ...x, createdAt: x.createdAt.toISOString() })),
      p.page,
      p.limit,
      total,
    );
  } catch (e) {
    return apiError(e);
  }
}




// Remove this app installation's registration before Firebase sign-out.
export async function DELETE(request: Request) {
  try {
    const a = await authenticateMobile(request);
    if ("response" in a) return a.response;
    const deviceId = new URL(request.url).searchParams.get("deviceId");
    if (!deviceId || deviceId.length < 8 || deviceId.length > 200)
      return failure(400, "VALIDATION_ERROR", "Invalid device ID.");
    await prisma.mobileDevice.deleteMany({ where: { userId: a.user.id, deviceId } });
    return single({ deleted: true });
  } catch (e) {
    return apiError(e);
  }
}







