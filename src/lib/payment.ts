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

  const timestamp = Date.now();
  const orderId = `SOL-${milestone.id.slice(0, 6)}-${timestamp}`;
  const invoiceNumber = `INV-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-${Math.floor(1000 + Math.random() * 9000)}`;

  // Create or reuse Transaction
  const transaction = await prisma.transaction.create({
    data: {
      invoiceNumber,
      userId,
      contractId: milestone.contractId,
      milestoneId: milestone.id,
      amount,
      platformFee,
      netAmount: talentEarnings,
      type: "ESCROW_HOLD",
      status: "PENDING",
      notes: `Pembayaran Milestone: ${milestone.title} (Project: ${milestone.contract.project.title})`,
    },
  });

  // Check if Midtrans keys are set for actual sandbox checkout
  const midtransServerKey = process.env.MIDTRANS_SERVER_KEY;
  const hasRealMidtrans = midtransServerKey && !midtransServerKey.includes("Demo");

  let snapToken: string | undefined;
  let paymentUrl = `/checkout/simulator?orderId=${orderId}`;
  let gatewayUsed = "SIMULATOR";

  if (hasRealMidtrans && preferredGateway === "MIDTRANS") {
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
      if (midtransRes.ok) {
        const snapData = await midtransRes.json();
        const expectedHost = process.env.MIDTRANS_IS_PRODUCTION === "true" ? "app.midtrans.com" : "app.sandbox.midtrans.com";
        if (typeof snapData.token !== "string" || typeof snapData.redirect_url !== "string" || new URL(snapData.redirect_url).hostname !== expectedHost || new URL(snapData.redirect_url).protocol !== "https:") {
          throw new Error("Respons checkout Midtrans tidak valid.");
        }
        snapToken = snapData.token;
        paymentUrl = snapData.redirect_url;
        gatewayUsed = "MIDTRANS";
      }
    } catch {
      await prisma.transaction.update({ where: { id: transaction.id }, data: { status: "FAILED" } });
      throw new Error("Checkout Midtrans gagal dibuat. Silakan coba lagi.");
    }
  }

  // Record Payment
  await prisma.payment.create({
    data: {
      transactionId: transaction.id,
      orderId,
      paymentGateway: gatewayUsed,
      amount,
      status: "PENDING",
      paymentUrl,
      snapToken,
    },
  });

  return {
    orderId,
    invoiceNumber,
    amount,
    platformFee,
    talentEarnings,
    paymentUrl,
    snapToken,
    isSimulator: gatewayUsed === "SIMULATOR",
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
  const payment = await prisma.payment.findUnique({
    where: { orderId },
    include: {
      transaction: {
        include: {
          milestone: {
            include: {
              contract: {
                include: {
                  client: true,
                  talent: true,
                  project: true,
                },
              },
            },
          },
        },
      },
    },
  });

  if (!payment) {
    throw new Error(`Payment with orderId ${orderId} not found`);
  }

  if (payment.status === "PAID") {
    return { success: true, message: "Payment already processed" };
  }

  const now = new Date();

  // 1. Update Payment status
  await prisma.payment.update({
    where: { id: payment.id },
    data: {
      status: "PAID",
      paidAt: now,
      paymentMethod,
    },
  });

  // 2. Update Transaction status
  await prisma.transaction.update({
    where: { id: payment.transactionId },
    data: {
      status: "SUCCESS",
      paymentMethod,
      referenceNumber: referenceNumber || `REF-${Date.now()}`,
    },
  });

  // 3. Update Milestone status to FUNDED
  const milestone = payment.transaction.milestone;
  if (milestone) {
    await prisma.milestone.update({
      where: { id: milestone.id },
      data: {
        status: "FUNDED",
      },
    });

    const client = milestone.contract.client;
    const talent = milestone.contract.talent;

    // 4. Create Notification for Client
    await prisma.notification.create({
      data: {
        userId: client.id,
        title: "Pembayaran Berhasil Diverifikasi",
        message: `Pembayaran milestone "${milestone.title}" sejumlah Rp ${payment.amount.toLocaleString("id-ID")} telah diamankan di sistem pembayaran bertahap Solusiku.`,
        type: "PAYMENT_SUCCESS",
        link: `/projects/${milestone.projectId}`,
      },
    });

    // 5. Create Notification for Talent
    await prisma.notification.create({
      data: {
        userId: talent.id,
        title: "Dana Milestone Telah Diamankan!",
        message: `Klien telah mendepositkan dana untuk milestone "${milestone.title}". Anda dapat mulai mengerjakan tugas ini dengan aman.`,
        type: "PAYMENT_SUCCESS",
        link: `/projects/${milestone.projectId}`,
      },
    });

    // 6. Record Audit Log
    await prisma.auditLog.create({
      data: {
        userId: client.id,
        action: "PAYMENT_VERIFIED",
        entityType: "Transaction",
        entityId: payment.transactionId,
        details: JSON.stringify({
          orderId,
          amount: payment.amount,
          milestoneId: milestone.id,
          paymentMethod,
        }),
      },
    });
  }

  return { success: true, message: "Payment confirmed and milestone funded" };
}

// ----------------------------------------------------------------------
// 3. ESCROW RELEASE / MILESTONE APPROVAL
// ----------------------------------------------------------------------
export async function releaseMilestonePayout(milestoneId: string, clientUserId: string) {
  const milestone = await prisma.milestone.findUnique({
    where: { id: milestoneId },
    include: {
      contract: {
        include: {
          client: true,
          talent: {
            include: {
              talentProfile: true,
            },
          },
          project: true,
          milestones: true,
        },
      },
    },
  });

  if (!milestone) throw new Error("Milestone tidak ditemukan");
  if (milestone.contract.clientId !== clientUserId) {
    throw new Error("Hanya UMKM pemilik project yang dapat menyetujui milestone");
  }

  const now = new Date();
  const netEarnings = milestone.amount * (1 - PLATFORM_FEE_PERCENT);
  const platformFee = milestone.amount * PLATFORM_FEE_PERCENT;

  // 1. Mark Milestone APPROVED
  await prisma.milestone.update({
    where: { id: milestoneId },
    data: {
      status: "APPROVED",
      approvedAt: now,
    },
  });

  // 2. Record ESCROW_RELEASE Transaction to Talent
  const invoiceNumber = `PAYOUT-${milestone.id.slice(0, 6)}-${Date.now()}`;
  await prisma.transaction.create({
    data: {
      invoiceNumber,
      userId: milestone.contract.talentId,
      contractId: milestone.contractId,
      milestoneId: milestone.id,
      amount: milestone.amount,
      platformFee,
      netAmount: netEarnings,
      type: "PAYOUT",
      status: "SUCCESS",
      notes: `Pencairan dana milestone "${milestone.title}" kepada talenta ${milestone.contract.talent.name}`,
    },
  });

  // 3. Update Talent balance & stats
  if (milestone.contract.talent.talentProfile) {
    await prisma.talentProfile.update({
      where: { id: milestone.contract.talent.talentProfile.id },
      data: {
        totalEarnings: {
          increment: netEarnings,
        },
      },
    });
  }

  // 4. Check if all milestones are approved to complete the project
  const remainingMilestones = milestone.contract.milestones.filter(
    (m) => m.id !== milestone.id && m.status !== "APPROVED"
  );

  const isContractCompleted = remainingMilestones.length === 0;

  if (isContractCompleted) {
    await prisma.contract.update({
      where: { id: milestone.contractId },
      data: {
        status: "COMPLETED",
        endDate: now,
      },
    });

    await prisma.project.update({
      where: { id: milestone.projectId },
      data: {
        status: "COMPLETED",
      },
    });

    if (milestone.contract.talent.talentProfile) {
      await prisma.talentProfile.update({
        where: { id: milestone.contract.talent.talentProfile.id },
        data: {
          completedProjects: {
            increment: 1,
          },
        },
      });
    }
  }

  // 5. Notifications
  await prisma.notification.create({
    data: {
      userId: milestone.contract.talentId,
      title: "Milestone Disetujui! Dana Dicairkan 🎉",
      message: `Klien telah menyetujui milestone "${milestone.title}". Penghasilan bersih Rp ${Math.round(netEarnings).toLocaleString("id-ID")} berhasil ditambahkan ke saldo payout Anda.`,
      type: "MILESTONE_APPROVED",
      link: `/projects/${milestone.projectId}`,
    },
  });

  return { success: true, isContractCompleted };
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
