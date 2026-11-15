import crypto from "crypto";
import { prisma } from "./prisma";

export const PLATFORM_FEE_PERCENT = 0.08; // 8% Platform fee

export interface CreatePaymentResult {
  orderId: string;
  invoiceNumber: string;
  amount: number;
  platformFee: number;
  talentEarnings: number;
  paymentUrl: string;
  snapToken?: string;
  isSimulator: boolean;
}

// ----------------------------------------------------------------------
// 1. INITIATE PAYMENT FOR MILESTONE / CONTRACT
// ----------------------------------------------------------------------
export async function createMilestonePayment(
  milestoneId: string,
  userId: string,
  preferredGateway: "MIDTRANS" | "XENDIT" | "SIMULATOR" = "MIDTRANS"
): Promise<CreatePaymentResult> {
  const milestone = await prisma.milestone.findUnique({
    where: { id: milestoneId },
    include: {
      contract: {
        include: {
          client: true,
          talent: true,
          project: true,
        },
      },
    },
  });

  if (!milestone) {
    throw new Error("Milestone tidak ditemukan");
  }

  if (milestone.contract.clientId !== userId) {
    throw new Error("Anda tidak memiliki akses untuk membayar milestone ini");
  }

  if (milestone.status !== "PENDING" || milestone.contract.status !== "ACTIVE") {
    throw new Error("Milestone ini tidak dapat dibayar pada status saat ini.");
  }
  if (preferredGateway !== "MIDTRANS" || !process.env.MIDTRANS_SERVER_KEY || process.env.MIDTRANS_SERVER_KEY.includes("Demo")) {
    throw new Error("Pembayaran Midtrans belum tersedia.");
  }
  if (!Number.isSafeInteger(milestone.amount) || milestone.amount <= 0) {
    throw new Error("Nominal milestone tidak valid.");
  }
  const amount = milestone.amount;
  const platformFee = Math.round(amount * PLATFORM_FEE_PERCENT);
  const talentEarnings = amount - platformFee;
  // Midtrans order_id max length is 50 characters:
  // 'SOL-' (4) + 10 chars milestone ID + '-' (1) + 12 chars unique hex = 27 chars <= 50
  const orderId = `SOL-${milestone.id.slice(-10)}-${crypto.randomBytes(6).toString("hex")}`;
  const invoiceNumber = `INV-${milestone.id.slice(-10)}-${crypto.randomBytes(6).toString("hex")}`;

  // Claim the pending milestone together with the local order. A failed insert rolls
  // the claim back; a second checkout cannot create an independently payable order.
  await prisma.$transaction(async (tx) => {
    const claim = await tx.milestone.updateMany({
      where: { id: milestoneId, status: "PENDING", contract: { status: "ACTIVE", clientId: userId } },
      data: { status: "PAYMENT_PENDING" },
    });
    if (claim.count !== 1) throw new Error("Checkout milestone sudah dibuat atau status berubah.");
    const created = await tx.transaction.create({
      data: {
        invoiceNumber, userId, contractId: milestone.contractId, milestoneId: milestone.id,
        amount, platformFee, netAmount: talentEarnings, type: "ESCROW_HOLD", status: "PENDING",
        notes: `Pembayaran Milestone: ${milestone.title} (Project: ${milestone.contract.project.title})`,
      },
    });
    await tx.payment.create({
      data: { transactionId: created.id, orderId, paymentGateway: "MIDTRANS", amount, status: "PENDING" },
    });
  }, { isolationLevel: "Serializable" });
  // Check if Midtrans keys are set for actual sandbox checkout
  const midtransServerKey = process.env.MIDTRANS_SERVER_KEY;
  if (!midtransServerKey) throw new Error("Pembayaran Midtrans belum tersedia.");
  let snapToken: string | undefined;
  let paymentUrl: string;

  try {
    const authHeader = Buffer.from(`${midtransServerKey}:`).toString("base64");
    const midtransRes = await fetch(process.env.MIDTRANS_IS_PRODUCTION === "true" ? "https://app.midtrans.com/snap/v1/transactions" : "https://app.sandbox.midtrans.com/snap/v1/transactions", {
      signal: AbortSignal.timeout(20000),
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        Authorization: `Basic ${authHeader}`,
      },
      body: JSON.stringify({
        transaction_details: {
          order_id: orderId,
          gross_amount: amount,
        },
        customer_details: {
          first_name: milestone.contract.client.name,
          email: milestone.contract.client.email,
        },
        item_details: [
          {
            id: milestone.id,
            price: amount,
            quantity: 1,
            name: milestone.title.slice(0, 50),
          },
        ],
      }),
    });

    if (!midtransRes.ok) throw new Error("Midtrans menolak permintaan checkout.");
    const snapData = await midtransRes.json();
    const expectedHost = process.env.MIDTRANS_IS_PRODUCTION === "true" ? "app.midtrans.com" : "app.sandbox.midtrans.com";
    if (typeof snapData.token !== "string" || typeof snapData.redirect_url !== "string" || new URL(snapData.redirect_url).hostname !== expectedHost || new URL(snapData.redirect_url).protocol !== "https:") {
      throw new Error("Respons checkout Midtrans tidak valid.");
    }
    snapToken = snapData.token;
    paymentUrl = snapData.redirect_url;
  } catch {
    // A gateway timeout can still settle; leave this order pending, never reopen checkout.
    throw new Error("Checkout Midtrans gagal dibuat. Silakan coba lagi.");
  }

  await prisma.payment.update({
    where: { orderId },
    data: { paymentUrl, snapToken },
  });

  return {
    orderId,
    invoiceNumber,
    amount,
    platformFee,
    talentEarnings,
    paymentUrl,
    snapToken,
    isSimulator: false,
  };
}

// ----------------------------------------------------------------------
// 2. VERIFY AND PROCESS PAYMENT CONFIRMATION (Webhook / Simulated)
// ----------------------------------------------------------------------
export async function processPaymentSuccess(
  orderId: string,
  paymentMethod: string = "QRIS_GOPAY",
  referenceNumber?: string
) {
  return prisma.$transaction(async (tx) => {
    const payment = await tx.payment.findUnique({
      where: { orderId },
      include: { transaction: { include: { milestone: { include: { contract: { include: { client: true, talent: true } } } } } } },
    });
    if (!payment) throw new Error(`Payment with orderId ${orderId} not found`);
    if (payment.status === "PAID") {
      if (payment.transaction.status !== "SUCCESS") throw new Error("Status pembayaran tidak konsisten");
      return { success: true, message: "Payment already processed" };
    }
    const milestone = payment.transaction.milestone;
    if (!milestone || milestone.status !== "PAYMENT_PENDING" || milestone.contract.status !== "ACTIVE" ||
      payment.status !== "PENDING" || payment.transaction.status !== "PENDING" ||
      payment.transaction.type !== "ESCROW_HOLD" || payment.amount !== milestone.amount ||
      payment.transaction.amount !== milestone.amount) {
      throw new Error("Pembayaran tidak sesuai atau milestone sudah berubah");
    }
    const existingSuccess = await tx.transaction.count({
      where: { milestoneId: milestone.id, type: "ESCROW_HOLD", status: "SUCCESS" },
    });
    if (existingSuccess) throw new Error("Milestone sudah dibayar");

    const claimed = await tx.milestone.updateMany({
      where: { id: milestone.id, status: "PAYMENT_PENDING", contract: { status: "ACTIVE" } },
      data: { status: "FUNDED" },
    });
    if (claimed.count !== 1) throw new Error("Status milestone berubah saat pembayaran diproses");
    const updated = await tx.payment.updateMany({
      where: { id: payment.id, status: "PENDING" },
      data: { status: "PAID", paidAt: new Date(), paymentMethod },
    });
    if (updated.count !== 1) throw new Error("Pembayaran sudah diproses");
    await tx.transaction.update({
      where: { id: payment.transactionId },
      data: { status: "SUCCESS", paymentMethod, referenceNumber: referenceNumber || `REF-${Date.now()}` },
    });
    await tx.notification.createMany({ data: [
      {
        userId: milestone.contract.clientId,
        title: "Pembayaran Berhasil Diverifikasi",
        message: `Pembayaran milestone "${milestone.title}" sejumlah Rp ${payment.amount.toLocaleString("id-ID")} telah diamankan di sistem pembayaran bertahap Solusiku.`,
        type: "PAYMENT_SUCCESS",
        link: `/projects/${milestone.projectId}`,
      },
      {
        userId: milestone.contract.talentId,
        title: "Dana Milestone Telah Diamankan!",
        message: `Klien telah mendepositkan dana untuk milestone "${milestone.title}". Anda dapat mulai mengerjakan tugas ini dengan aman.`,
        type: "PAYMENT_SUCCESS",
        link: `/projects/${milestone.projectId}`,
      },
    ] });
    await tx.auditLog.create({
      data: {
        userId: milestone.contract.clientId,
        action: "PAYMENT_VERIFIED",
        entityType: "Transaction",
        entityId: payment.transactionId,
        details: JSON.stringify({ orderId, amount: payment.amount, milestoneId: milestone.id, paymentMethod }),
      },
    });
    return { success: true, message: "Payment confirmed and milestone funded" };
  }, { isolationLevel: "Serializable", timeout: 10000 });
}
export async function expireMilestonePayment(orderId: string, status: "EXPIRED" | "FAILED") {
  return prisma.$transaction(async (tx) => {
    const payment = await tx.payment.findUnique({
      where: { orderId },
      include: { transaction: { include: { milestone: true } } },
    });
    if (!payment || payment.status !== "PENDING" || payment.transaction.status !== "PENDING" ||
      payment.transaction.type !== "ESCROW_HOLD" || !payment.transaction.milestone) return false;
    const milestone = payment.transaction.milestone;
    const cleared = await tx.milestone.updateMany({
      where: { id: milestone.id, status: "PAYMENT_PENDING" },
      data: { status: "PENDING" },
    });
    if (cleared.count !== 1) return false;
    const updated = await tx.payment.updateMany({ where: { id: payment.id, status: "PENDING" }, data: { status } });
    if (updated.count !== 1) throw new Error("Status pembayaran berubah");
    await tx.transaction.updateMany({ where: { id: payment.transactionId, status: "PENDING" }, data: { status: "FAILED" } });
    return true;
  }, { isolationLevel: "Serializable" });
}
// ----------------------------------------------------------------------
// 3. ESCROW RELEASE / MILESTONE APPROVAL
// ----------------------------------------------------------------------
export async function releaseMilestonePayout(milestoneId: string, clientUserId: string) {
  // Serializable isolation makes the funding/dispute checks and conditional claim
  // one operation, including when a dispute or another approval arrives concurrently.
  return prisma.$transaction(async (tx) => {
    const milestone = await tx.milestone.findUnique({
      where: { id: milestoneId },
      include: {
        contract: {
          include: {
            talent: { include: { talentProfile: true } },
          },
        },
      },
    });

    if (!milestone) throw new Error("Milestone tidak ditemukan");
    if (milestone.contract.clientId !== clientUserId) {
      throw new Error("Hanya UMKM pemilik project yang dapat menyetujui milestone");
    }
    if (milestone.contract.status !== "ACTIVE" || milestone.status !== "SUBMITTED") {
      throw new Error("Milestone tidak dapat disetujui pada status saat ini");
    }
    if (!Number.isSafeInteger(milestone.amount) || milestone.amount <= 0) {
      throw new Error("Nominal milestone tidak valid");
    }

    const [activeDisputes, fundedPayments, existingPayouts] = await Promise.all([
      tx.dispute.count({
        where: { contractId: milestone.contractId, status: { in: ["OPEN", "UNDER_REVIEW"] } },
      }),
      tx.payment.count({
        where: {
          status: "PAID",
          amount: milestone.amount,
          transaction: {
            milestoneId,
            contractId: milestone.contractId,
            type: "ESCROW_HOLD",
            status: "SUCCESS",
            amount: milestone.amount,
          },
        },
      }),
      tx.transaction.count({ where: { milestoneId, type: "PAYOUT" } }),
    ]);
    if (activeDisputes) throw new Error("Pencairan ditahan karena sengketa aktif");
    if (!fundedPayments) throw new Error("Milestone belum memiliki pembayaran terverifikasi");
    if (existingPayouts) throw new Error("Dana milestone sudah pernah dicairkan");

    const now = new Date();
    const claimed = await tx.milestone.updateMany({
      where: { id: milestoneId, status: "SUBMITTED", contract: { status: "ACTIVE", clientId: clientUserId } },
      data: { status: "APPROVED", approvedAt: now },
    });
    if (claimed.count !== 1) throw new Error("Milestone sudah berubah; persetujuan dibatalkan");

    const platformFee = Math.round(milestone.amount * PLATFORM_FEE_PERCENT);
    const netEarnings = milestone.amount - platformFee;
    await tx.transaction.create({
      data: {
        invoiceNumber: `PAYOUT-${milestone.id}-${crypto.randomUUID()}`,
        userId: milestone.contract.talentId,
        contractId: milestone.contractId,
        milestoneId,
        amount: milestone.amount,
        platformFee,
        netAmount: netEarnings,
        type: "PAYOUT",
        status: "SUCCESS",
        notes: `Pencairan dana milestone "${milestone.title}" kepada talenta ${milestone.contract.talent.name}`,
      },
    });

    if (milestone.contract.talent.talentProfile) {
      await tx.talentProfile.update({
        where: { id: milestone.contract.talent.talentProfile.id },
        data: { totalEarnings: { increment: netEarnings } },
      });
    }

    const remainingMilestones = await tx.milestone.count({
      where: { contractId: milestone.contractId, status: { not: "APPROVED" } },
    });
    const isContractCompleted = remainingMilestones === 0;
    if (isContractCompleted) {
      const completed = await tx.contract.updateMany({
        where: { id: milestone.contractId, status: "ACTIVE" },
        data: { status: "COMPLETED", endDate: now },
      });
      if (completed.count !== 1) throw new Error("Status kontrak berubah; pencairan dibatalkan");
      await tx.project.update({ where: { id: milestone.projectId }, data: { status: "COMPLETED" } });
      if (milestone.contract.talent.talentProfile) {
        await tx.talentProfile.update({
          where: { id: milestone.contract.talent.talentProfile.id },
          data: { completedProjects: { increment: 1 } },
        });
      }
    }

    await tx.notification.create({
      data: {
        userId: milestone.contract.talentId,
        title: "Milestone Disetujui! Dana Dicairkan",
        message: `Klien telah menyetujui milestone "${milestone.title}". Penghasilan bersih Rp ${netEarnings.toLocaleString("id-ID")} berhasil ditambahkan ke saldo payout Anda.`,
        type: "MILESTONE_APPROVED",
        link: `/projects/${milestone.projectId}`,
      },
    });

    return { success: true, isContractCompleted };
  }, { isolationLevel: "Serializable", timeout: 10000 });
}

// ----------------------------------------------------------------------
// 4. WEBHOOK SIGNATURE VERIFICATION (Midtrans SHA-512)
// ----------------------------------------------------------------------
export function verifyMidtransSignature(
  orderId: string,
  statusCode: string,
  grossAmount: string,
  serverKey: string,
  receivedSignature: string
): boolean {
  const hash = crypto
    .createHash("sha512")
    .update(`${orderId}${statusCode}${grossAmount}${serverKey}`)
    .digest("hex");
  return hash === receivedSignature;
}
