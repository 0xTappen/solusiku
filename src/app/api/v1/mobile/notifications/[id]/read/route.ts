import { prisma } from "@/lib/prisma";
import {
  apiError,
  authenticateMobile,
  failure,
  single,
} from "@/lib/mobile/http";
export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const a = await authenticateMobile(request);
    if ("response" in a) return a.response;
    const { id } = await context.params;
    const result = await prisma.notification.updateMany({
      where: { id, userId: a.user.id },
      data: { isRead: true },
    });
    if (!result.count)
      return failure(404, "NOT_FOUND", "Notification not found.");
    return single({ id, isRead: true });
  } catch (e) {
    return apiError(e);
  }
}
