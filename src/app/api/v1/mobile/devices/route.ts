import { createHash } from "node:crypto";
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
    const tokenHash = createHash("sha256")
      .update(d.data.fcmToken)
      .digest("hex");
    const found = await prisma.mobileDevice.findFirst({
      where: { userId: a.user.id, deviceId: d.data.deviceId },
    });
    let r;
    if (found)
      r = await prisma.mobileDevice.update({
        where: { id: found.id },
        data: { fcmToken: tokenHash, platform: d.data.platform },
      });
    else
      r = await prisma.mobileDevice.create({
        data: {
          userId: a.user.id,
          deviceId: d.data.deviceId,
          fcmToken: tokenHash,
          platform: d.data.platform,
        },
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
