import { NextResponse } from "next/server";
import { processPaymentSuccess, verifyMidtransSignature } from "@/lib/payment";

export async function POST(req: Request) {
  try {
    const body = await req.json();

    // Check if this is a Midtrans webhook notification
    if (body.order_id && body.transaction_status) {
      const {
        order_id,
        status_code,
        gross_amount,
        signature_key,
        transaction_status,
        payment_type,
      } = body;

      const serverKey = process.env.MIDTRANS_SERVER_KEY || "";

      // If production or configured keys, verify signature
      if (serverKey && !serverKey.includes("Demo") && signature_key) {
        const isValid = verifyMidtransSignature(
          order_id,
          status_code,
          gross_amount,
          serverKey,
          signature_key
        );

        if (!isValid) {
          return NextResponse.json(
            { error: "Invalid signature key" },
            { status: 403 }
          );
        }
      }

      // Check transaction status
      if (
        transaction_status === "capture" ||
        transaction_status === "settlement"
      ) {
        await processPaymentSuccess(
          order_id,
          payment_type || "MIDTRANS_GATEWAY",
          body.transaction_id
        );
        return NextResponse.json({ status: "OK", message: "Midtrans payment verified" });
      }

      return NextResponse.json({ status: "OK", message: "Notification received" });
    }

    // Direct Simulator Confirmation trigger
    if (body.orderId && body.action === "SIMULATE_PAYMENT_SUCCESS") {
      const result = await processPaymentSuccess(
        body.orderId,
        body.paymentMethod || "QRIS_SIMULATOR",
        `SIM-REF-${Date.now()}`
      );
      return NextResponse.json(result);
    }

    return NextResponse.json(
      { error: "Payload webhook tidak dikenali" },
      { status: 400 }
    );
  } catch (error: any) {
    console.error("Payment webhook error:", error);
    return NextResponse.json(
      { error: error?.message || "Webhook processing failed" },
      { status: 500 }
    );
  }
}
