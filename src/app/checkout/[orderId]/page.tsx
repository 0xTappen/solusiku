import { Metadata } from "next";
import { redirect, notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { PaymentCheckout } from "@/components/payment-checkout";
export const metadata: Metadata = { title: "Checkout pembayaran jasa", description: "Tinjau pembayaran milestone dan bukti pembayaran Solusiku.", robots: { index: false, follow: false } };
export default async function CheckoutPage({ params }: { params: Promise<{ orderId: string }> }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const { orderId } = await params;
  const payment = await prisma.payment.findUnique({ where: { orderId }, include: { transaction: { include: { milestone: true, contract: { include: { project: true, talent: true } } } } } });
  if (!payment || payment.transaction.userId !== user.id || payment.paymentGateway !== "MIDTRANS") notFound();
  return <PaymentCheckout data={{ orderId, invoice: payment.transaction.invoiceNumber, amount: payment.amount, status: payment.status, paidAt: payment.paidAt?.toISOString() ?? null, method: payment.paymentMethod, token: payment.snapToken, clientKey: process.env.MIDTRANS_CLIENT_KEY ?? "", production: process.env.MIDTRANS_IS_PRODUCTION === "true", customer: user.name, milestone: payment.transaction.milestone?.title ?? "Pembayaran jasa", project: payment.transaction.contract?.project.title ?? "Proyek", projectId: payment.transaction.contract?.projectId ?? "", talent: payment.transaction.contract?.talent.name ?? "Talenta" }} />;
}
