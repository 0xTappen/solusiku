import { prisma } from "@/lib/prisma";
import { createMilestonePayment, expireMilestonePayment } from "@/lib/payment";
import { apiError, authenticateMobile, failure, single } from "@/lib/mobile/http";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const auth = await authenticateMobile(request);
    if ("response" in auth) return auth.response;
    if (auth.user.role !== "CLIENT") return failure(403, "FORBIDDEN", "Only clients can fund milestones.");
    const { id } = await context.params;
    const body = await request.json().catch(() => null);
    if (!body || typeof body.milestoneId !== "string" || !body.milestoneId.trim())
      return failure(400, "VALIDATION_ERROR", "milestoneId is required.");
    const milestone = await prisma.milestone.findFirst({
      where: { id: body.milestoneId.trim(), projectId: id, contract: { clientId: auth.user.id } },
      select: { id: true, status: true, amount: true, contract: { select: { id: true, status: true } } },
    });
    if (!milestone) return failure(404, "NOT_FOUND", "Milestone not found.");

    if (milestone.contract.status !== "ACTIVE" ||
        await prisma.dispute.count({ where: { contractId: milestone.contract.id,
          status: { in: ["OPEN", "UNDER_REVIEW"] } } }))
      return failure(409, "CONFLICT", "Milestone cannot be paid on its current status or during dispute.");

    // If already PAYMENT_PENDING, check if valid pending payment exists to resume
    if (milestone.status === "PAYMENT_PENDING") {
      const existingPayment = await prisma.payment.findFirst({
        where: {
          transaction: { milestoneId: milestone.id },
          status: "PENDING",
        },
        orderBy: { createdAt: "desc" },
        select: { paymentUrl: true, orderId: true, amount: true },
      });

      if (existingPayment?.paymentUrl) {
        const redirect = new URL(existingPayment.paymentUrl);
        if (["app.midtrans.com", "app.sandbox.midtrans.com"].includes(redirect.hostname)) {
          return single({
            paymentUrl: existingPayment.paymentUrl,
            orderId: existingPayment.orderId,
            amount: existingPayment.amount,
            status: "PAYMENT_PENDING",
          }, 200);
        }
      }

      // If existing payment record was corrupted/missing URL, expire it so a fresh one can be created
      if (existingPayment?.orderId) {
        await expireMilestonePayment(existingPayment.orderId, "FAILED").catch(() => null);
      } else {
        await prisma.milestone.update({
          where: { id: milestone.id },
          data: { status: "PENDING" },
        }).catch(() => null);
      }
    }

    if (milestone.status !== "PENDING")
      return failure(409, "CONFLICT", "Milestone cannot be paid on its current status.");

    if (!process.env.MIDTRANS_SERVER_KEY || process.env.MIDTRANS_SERVER_KEY.includes("Demo"))
      return failure(503, "PAYMENT_UNAVAILABLE", "Midtrans checkout is not configured.");

    const result = await createMilestonePayment(milestone.id, auth.user.id, "MIDTRANS");
    const redirect = new URL(result.paymentUrl);
    if (result.isSimulator || redirect.protocol !== "https:" ||
        !["app.midtrans.com", "app.sandbox.midtrans.com"].includes(redirect.hostname))
      return failure(503, "PAYMENT_UNAVAILABLE", "Verified Midtrans checkout URL was not returned.");
    return single({ paymentUrl: result.paymentUrl, orderId: result.orderId,
      amount: result.amount, status: "PAYMENT_PENDING" }, 201);
  } catch (error) {
    if (error instanceof Error && /status|dibayar|bayar|pembayaran|akses|Midtrans/i.test(error.message))
      return failure(409, "CONFLICT", error.message);
    return apiError(error);
  }
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const auth = await authenticateMobile(request);
    if ("response" in auth) return auth.response;
    if (auth.user.role !== "CLIENT") return failure(403, "FORBIDDEN", "Only clients can cancel milestone checkout.");
    const { id } = await context.params;
    const { searchParams } = new URL(request.url);
    const milestoneId = searchParams.get("milestoneId");
    if (!milestoneId) return failure(400, "VALIDATION_ERROR", "milestoneId is required.");

    const milestone = await prisma.milestone.findFirst({
      where: { id: milestoneId, projectId: id, contract: { clientId: auth.user.id } },
      select: { id: true, status: true },
    });
    if (!milestone) return failure(404, "NOT_FOUND", "Milestone not found.");

    if (milestone.status !== "PAYMENT_PENDING") {
      return single({ message: "Milestone is not pending payment.", status: milestone.status }, 200);
    }

    const pendingPayment = await prisma.payment.findFirst({
      where: {
        transaction: { milestoneId: milestone.id },
        status: "PENDING",
      },
      orderBy: { createdAt: "desc" },
      select: { orderId: true },
    });

    if (pendingPayment?.orderId) {
      await expireMilestonePayment(pendingPayment.orderId, "FAILED");
    } else {
      await prisma.milestone.update({
        where: { id: milestone.id },
        data: { status: "PENDING" },
      });
    }

    return single({ message: "Checkout cancelled successfully.", status: "PENDING" }, 200);
  } catch (error) {
    return apiError(error);
  }
}
