import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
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
      } = body;

      const serverKey = process.env.MIDTRANS_SERVER_KEY || "";

      // If production or configured keys, verify signature
      if (!serverKey || serverKey.includes("Demo")) {
        return NextResponse.json({ error: "Payment gateway unavailable" }, { status: 503 });
      }
      if (![order_id, status_code, gross_amount, signature_key].every(value => typeof value === "string") ||
          !verifyMidtransSignature(order_id, status_code, gross_amount, serverKey, signature_key)) {
        return NextResponse.json({ error: "Invalid signature key" }, { status: 403 });
      }
      const payment = await prisma.payment.findUnique({ where: { orderId: order_id } });
      if (!payment || payment.paymentGateway !== "MIDTRANS") {
        return NextResponse.json({ error: "Payment not found" }, { status: 404 });
      }
      if (!Number.isFinite(Number(gross_amount)) || Number(gross_amount) !== payment.amount) {
        return NextResponse.json({ error: "Payment amount mismatch" }, { status: 400 });
      }
      // Check transaction status against Midtrans, not only the notification payload.
      const host = process.env.MIDTRANS_IS_PRODUCTION === "true" ? "api.midtrans.com" : "api.sandbox.midtrans.com";
      const response = await fetch(`https://${host}/v2/${encodeURIComponent(order_id)}/status`, {
        headers: { Authorization: `Basic ${Buffer.from(`${serverKey}:`).toString("base64")}`, Accept: "application/json" },
        cache: "no-store",
        signal: AbortSignal.timeout(15000),
      });
      if (!response.ok) return NextResponse.json({ error: "Could not verify payment status" }, { status: 502 });
      const verified = await response.json();
      if (verified.order_id !== order_id || Number(verified.gross_amount) !== payment.amount) {
        return NextResponse.json({ error: "Payment verification mismatch" }, { status: 400 });
      }
      if (verified.transaction_status === "settlement" ||
          (verified.transaction_status === "capture" && verified.fraud_status === "accept")) {
        await processPaymentSuccess(order_id, verified.payment_type || "MIDTRANS_GATEWAY", verified.transaction_id);
        return NextResponse.json({ status: "OK", message: "Midtrans payment verified" });
      }
      return NextResponse.json({ status: "OK", message: "Notification received" });
    }

    // Direct Simulator Confirmation trigger
    if (body.orderId && body.action === "SIMULATE_PAYMENT_SUCCESS") {
      return NextResponse.json({ error: "Simulator confirmation is disabled" }, { status: 403 });
    }

    return NextResponse.json(
      { error: "Payload webhook tidak dikenali" },
      { status: 400 }
    );
  } catch (error: unknown) {
    console.error("Payment webhook error:", error);
    return NextResponse.json(
      { error: "Webhook processing failed" },
      { status: 500 }
    );
  }
}
