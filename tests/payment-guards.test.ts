import assert from "node:assert/strict";
import test from "node:test";

// Inject a small transactional store before importing the module under test.
const milestone = {
  id: "m1", contractId: "c1", projectId: "p1", title: "Work", amount: 1000,
  status: "SUBMITTED", contract: { clientId: "client", talentId: "talent", status: "ACTIVE",
    talent: { name: "Talent", talentProfile: { id: "profile" } } },
};
let holdPaid = true;
let dispute = false;
let payoutCount = 0;
let transactionCount = 0;
let earnings = 0;
let profileCompleted = 0;
let paymentState = "PENDING";
let depositState = "PENDING";
let fundedEvents = 0;
let serial = Promise.resolve();
const tx = {
  milestone: {
    findUnique: async () => ({ ...milestone, contract: { ...milestone.contract } }),
    updateMany: async ({ where, data }: any) => {
      if (milestone.status !== where.status || milestone.contract.status !== (where.contract?.status ?? milestone.contract.status)) return { count: 0 };
      Object.assign(milestone, data);
      return { count: 1 };
    },
    count: async () => milestone.status === "APPROVED" ? 0 : 1,
  },
  dispute: { count: async () => dispute ? 1 : 0 },
  payment: {
    count: async () => holdPaid ? 1 : 0,
    findUnique: async () => ({ id: "pay1", status: paymentState, amount: 1000, transactionId: "hold1",
      transaction: { type: "ESCROW_HOLD", status: depositState, amount: 1000, milestone } }),
    updateMany: async ({ where, data }: any) => {
      if (paymentState !== where.status) return { count: 0 };
      paymentState = data.status; return { count: 1 };
    },
  },
  transaction: {
    count: async () => payoutCount,
    create: async () => { payoutCount++; transactionCount++; },
    update: async ({ data }: any) => { depositState = data.status; },
    updateMany: async ({ where, data }: any) => {
      if (depositState !== where.status) return { count: 0 };
      depositState = data.status; return { count: 1 };
    },
  },
  talentProfile: { update: async ({ data }: any) => {
    earnings += data.totalEarnings?.increment ?? 0;
    profileCompleted += data.completedProjects?.increment ?? 0;
  } },
  contract: { updateMany: async ({ where, data }: any) => {
    if (milestone.contract.status !== where.status) return { count: 0 };
    Object.assign(milestone.contract, data); return { count: 1 };
  } },
  project: { update: async () => ({}) },
  notification: { create: async () => ({}), createMany: async () => { fundedEvents++; } },
  auditLog: { create: async () => ({}) },
};
const prisma = {
  $transaction: (fn: (arg: typeof tx) => Promise<unknown>) => {
    const work = serial.then(() => fn(tx));
    serial = work.then(() => {}, () => {});
    return work;
  },
};
(globalThis as any).prisma = prisma;
const { releaseMilestonePayout, processPaymentSuccess, expireMilestonePayment } = require("../src/lib/payment");
function reset() {
  milestone.status = "SUBMITTED";
  milestone.contract.status = "ACTIVE";
  holdPaid = true; dispute = false; payoutCount = 0;
  transactionCount = 0; earnings = 0; profileCompleted = 0;
  paymentState = "PENDING"; depositState = "PENDING"; fundedEvents = 0;
}

test("unpaid or disputed milestone cannot release funds", async () => {
  reset(); holdPaid = false;
  await assert.rejects(releaseMilestonePayout("m1", "client"), /pembayaran terverifikasi/);
  assert.equal(payoutCount, 0);
  reset(); dispute = true;
  await assert.rejects(releaseMilestonePayout("m1", "client"), /sengketa aktif/);
  assert.equal(payoutCount, 0);
  reset(); milestone.contract.status = "DISPUTED";
  await assert.rejects(releaseMilestonePayout("m1", "client"), /status saat ini/);
});

test("duplicate approval pays and credits only once", async () => {
  reset();
  await releaseMilestonePayout("m1", "client");
  await assert.rejects(releaseMilestonePayout("m1", "client"));
  assert.equal(transactionCount, 1);
  assert.equal(earnings, 920);
  assert.equal(profileCompleted, 1);
});

test("concurrent approvals cannot both claim milestone", async () => {
  reset();
  const results = await Promise.allSettled([
    releaseMilestonePayout("m1", "client"), releaseMilestonePayout("m1", "client"),
  ]);
  assert.equal(results.filter((r) => r.status === "fulfilled").length, 1);
  assert.equal(transactionCount, 1);
  assert.equal(earnings, 920);
});

test("late callback cannot revert submitted or approved milestone", async () => {
  reset();
  await assert.rejects(processPaymentSuccess("order1"), /sudah berubah/);
  assert.equal(milestone.status, "SUBMITTED");
  milestone.status = "APPROVED";
  await assert.rejects(processPaymentSuccess("order1"), /sudah berubah/);
  assert.equal(milestone.status, "APPROVED");
  assert.equal(fundedEvents, 0);
});

test("concurrent confirmed callbacks fund exactly once", async () => {
  reset(); milestone.status = "PAYMENT_PENDING";
  const results = await Promise.allSettled([processPaymentSuccess("order1"), processPaymentSuccess("order1")]);
  assert.equal(results.filter((r) => r.status === "fulfilled").length, 2);
  assert.equal(milestone.status, "FUNDED");
  assert.equal(paymentState, "PAID");
  assert.equal(depositState, "SUCCESS");
  assert.equal(fundedEvents, 1);
});
test("expired checkout releases only pending milestone for retry", async () => {
  reset(); milestone.status = "PAYMENT_PENDING";
  assert.equal(await expireMilestonePayment("order1", "EXPIRED"), true);
  assert.equal(milestone.status, "PENDING");
  assert.equal(paymentState, "EXPIRED");
  assert.equal(depositState, "FAILED");
  await assert.rejects(processPaymentSuccess("order1"), /sudah berubah/);
  assert.equal(milestone.status, "PENDING");
});