import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { createMilestonePayment } from "@/lib/payment";

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== "CLIENT") {
      return NextResponse.json(
        { error: "Hanya klien yang dapat mendepositkan dana milestone" },
        { status: 403 }
      );
    }

    const body = await req.json();
    const { milestoneId, gateway } = body;

    if (!milestoneId) {
      return NextResponse.json(
        { error: "Milestone ID diperlukan" },
        { status: 400 }
      );
    }

    const result = await createMilestonePayment(
      milestoneId,
      user.id,
      gateway || "SIMULATOR"
    );

    return NextResponse.json({
      success: true,
      payment: result,
    });
  } catch (error: any) {
    console.error("Pay milestone error:", error);
    return NextResponse.json(
      { error: error?.message || "Gagal memproses pembayaran milestone" },
      { status: 500 }
    );
  }
}
