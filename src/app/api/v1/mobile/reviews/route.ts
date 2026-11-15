import { z } from "zod";
import { authenticateMobile, failure, single } from "@/lib/mobile/http";
import { dispatchNotificationPush } from "@/lib/mobile/push";
import { ReviewSubmissionError, submitReview } from "@/lib/reviews";

const schema = z.object({
  projectId: z.string().trim().min(1, "Project ID diperlukan"),
  contractId: z.string().trim().min(1).optional(),
  receiverId: z.string().trim().min(1).optional(),
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().min(3, "Ulasan minimal 3 karakter").max(2000),
  roleType: z.enum(["CLIENT_TO_TALENT", "TALENT_TO_CLIENT"]).optional(),
}).strict();

export async function POST(request: Request) {
  try {
    const auth = await authenticateMobile(request);
    if ("response" in auth) return auth.response;
    const parsed = schema.safeParse(await request.json().catch(() => ({})));
    if (!parsed.success) return failure(400, "VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Invalid review request.");
    const { review, notification } = await submitReview(auth.user, parsed.data);
    await dispatchNotificationPush(notification);
    return single(review, 201);
  } catch (error) {
    if (error instanceof ReviewSubmissionError) return failure(error.status, error.code, error.message);
    console.error("Mobile create review error:", error);
    return failure(500, "REVIEW_ERROR", "Gagal menyimpan ulasan.");
  }
}
