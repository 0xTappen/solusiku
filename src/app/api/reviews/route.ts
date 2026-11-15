import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { ratingReviewSchema } from "@/lib/validations";
import { logAudit } from "@/lib/audit";
import { dispatchNotificationPush } from "@/lib/mobile/push";
import { ReviewSubmissionError, submitReview } from "@/lib/reviews";

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const parsed = ratingReviewSchema.safeParse(await req.json().catch(() => ({})));
    if (!parsed.success || !Number.isInteger(parsed.data?.rating)) {
      return NextResponse.json({ error: parsed.success ? "Rating harus bilangan bulat" : parsed.error.issues[0]?.message ?? "Data ulasan tidak valid" }, { status: 400 });
    }
    const { review, notification } = await submitReview(user, parsed.data);
    await dispatchNotificationPush(notification);
    await logAudit({ userId: user.id, action: "REVIEW_SUBMITTED", entityType: "Review",
      entityId: review.id, details: { rating: review.rating, receiverId: review.receiverId } });
    return NextResponse.json({ success: true, review, message: "Ulasan dan rating berhasil dikirim!" });
  } catch (error) {
    if (error instanceof ReviewSubmissionError) return NextResponse.json({ error: error.message }, { status: error.status });
    console.error("Submit review error:", error);
    return NextResponse.json({ error: "Gagal mengirim ulasan" }, { status: 500 });
  }
}
