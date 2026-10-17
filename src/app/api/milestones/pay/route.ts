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

    if (typeof milestoneId !== "string" || !milestoneId.trim()) {
      return NextResponse.json(
        { error: "Milestone ID diperlukan" },
        { status: 400 }
      );
    }

    if (gateway && gateway !== "MIDTRANS") {
      return NextResponse.json({ error: "Gunakan pembayaran Midtrans." }, { status: 400 });
    }
    if (!process.env.MIDTRANS_CLIENT_KEY) {
      return NextResponse.json({ error: "Konfigurasi popup pembayaran belum tersedia." }, { status: 503 });
    }
    const result = await createMilestonePayment(
      milestoneId,
      user.id,
      "MIDTRANS"
    );

    return NextResponse.json({
      success: true,
      payment: result,
      snap: {
        clientKey: process.env.MIDTRANS_CLIENT_KEY,
        scriptUrl: process.env.MIDTRANS_IS_PRODUCTION === "true" ? "https://app.midtrans.com/snap/snap.js" : "https://app.sandbox.midtrans.com/snap/snap.js",
      },
    });
  } catch (error: unknown) {
    console.error("Pay milestone error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Gagal memproses pembayaran milestone" },
      { status: 500 }
    );
  }
}
