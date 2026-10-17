import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { processPaymentSuccess } from "@/lib/payment";
export async function POST(_req: Request, { params }: { params: Promise<{ orderId: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Silakan login." }, { status: 401 });
  const { orderId } = await params;
  const payment = await prisma.payment.findUnique({ where: { orderId }, include: { transaction: true } });
  if (!payment || payment.transaction.userId !== user.id || payment.paymentGateway !== "MIDTRANS") return NextResponse.json({ error: "Pembayaran tidak ditemukan." }, { status: 404 });
  try {
    if (payment.status === "PENDING") {
      const key = process.env.MIDTRANS_SERVER_KEY;
      if (!key) throw new Error("Gateway unavailable");
      const host = process.env.MIDTRANS_IS_PRODUCTION === "true" ? "api.midtrans.com" : "api.sandbox.midtrans.com";
      const response = await fetch(`https://${host}/v2/${encodeURIComponent(orderId)}/status`, { headers: { Authorization: `Basic ${Buffer.from(`${key}:`).toString("base64")}` }, cache: "no-store", signal: AbortSignal.timeout(15000) });
      const status = await response.json();
      if (response.status !== 404 && status.status_code !== "404") {
        if (!response.ok || status.order_id !== orderId || Number(status.gross_amount) !== payment.amount) throw new Error("Verification failed");
        if (status.transaction_status === "settlement" || (status.transaction_status === "capture" && status.fraud_status === "accept")) await processPaymentSuccess(orderId, status.payment_type, status.transaction_id);
        else if (["expire", "cancel", "deny"].includes(status.transaction_status)) {
          await prisma.$transaction([
            prisma.payment.updateMany({ where: { id: payment.id, status: "PENDING" }, data: { status: status.transaction_status === "expire" ? "EXPIRED" : "FAILED" } }),
            prisma.transaction.updateMany({ where: { id: payment.transactionId, status: "PENDING" }, data: { status: "FAILED" } }),
          ]);
        }
      }
    }
    const updated = await prisma.payment.findUniqueOrThrow({ where: { id: payment.id } });
    return NextResponse.json({ status: updated.status, paidAt: updated.paidAt, method: updated.paymentMethod });
  } catch { return NextResponse.json({ error: "Status belum dapat diverifikasi. Coba periksa kembali." }, { status: 502 }); }
}
