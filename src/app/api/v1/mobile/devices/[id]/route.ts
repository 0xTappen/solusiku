import { prisma } from "@/lib/prisma";
import {
  apiError,
  authenticateMobile,
  failure,
  single,
} from "@/lib/mobile/http";
export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const a = await authenticateMobile(request);
    if ("response" in a) return a.response;
    const { id } = await context.params;
    const result = await prisma.mobileDevice.deleteMany({
      where: { id, userId: a.user.id },
    });
    if (!result.count) return failure(404, "NOT_FOUND", "Device not found.");
    return single({ deleted: true, id });
  } catch (e) {
    return apiError(e);
  }
}
