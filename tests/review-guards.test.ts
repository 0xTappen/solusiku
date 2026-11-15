/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-require-imports -- injectable transaction mock */
import assert from "node:assert/strict";
import test from "node:test";
import { Prisma } from "@prisma/client";

const contract = {
  id: "c1", projectId: "p1", clientId: "client", talentId: "talent", status: "COMPLETED",
  project: { status: "COMPLETED", clientId: "client", selectedTalentId: "talent" },
};
const reviews: any[] = [];
let notificationCount = 0;
let profileUpdateCount = 0;
let profileData: any;
let serial = Promise.resolve();
const tx = {
  contract: { findUnique: async () => contract, findFirst: async () => contract },
  review: {
    create: async ({ data }: any) => {
      if (reviews.some((r) => r.projectId === data.projectId && r.authorId === data.authorId))
        throw new Prisma.PrismaClientKnownRequestError("unique", { code: "P2002", clientVersion: "6.19.3" });
      const row = { id: `r${reviews.length + 1}`, ...data };
      reviews.push(row); return row;
    },
    aggregate: async () => {
      const ratings = reviews.filter((r) => r.receiverId === "talent" && r.roleType === "CLIENT_TO_TALENT");
      return { _avg: { rating: ratings.reduce((sum, r) => sum + r.rating, 0) / ratings.length }, _count: { _all: ratings.length } };
    },
  },
  talentProfile: { updateMany: async ({ data }: any) => { profileData = data; profileUpdateCount++; } },
  notification: { create: async ({ data }: any) => { notificationCount++; return { id: "n1", ...data }; } },
};
(globalThis as any).prisma = {
  $transaction: (fn: (t: typeof tx) => Promise<any>) => {
    const pending = serial.then(() => fn(tx));
    serial = pending.then(() => {}, () => {});
    return pending;
  },
};
const { submitReview } = require("../src/lib/reviews");
const input = { projectId: "p1", contractId: "c1", receiverId: "talent", roleType: "CLIENT_TO_TALENT", rating: 4, comment: "Bagus sekali" };
function reset() {
  reviews.length = 0; notificationCount = 0; profileUpdateCount = 0; profileData = null;
  contract.status = "COMPLETED"; contract.project.status = "COMPLETED";
  contract.project.selectedTalentId = "talent";
}
test("rejects outsiders, mismatched parties, incomplete work and spoofed roles", async () => {
  reset();
  await assert.rejects(submitReview({ id: "outsider", name: "X" }, input), (e: any) => e.status === 404);
  await assert.rejects(submitReview({ id: "client", name: "X" }, { ...input, receiverId: "outsider" }), (e: any) => e.status === 403);
  await assert.rejects(submitReview({ id: "client", name: "X" }, { ...input, roleType: "TALENT_TO_CLIENT" }), (e: any) => e.status === 403);
  contract.status = "ACTIVE";
  await assert.rejects(submitReview({ id: "client", name: "X" }, input), (e: any) => e.status === 409);
  contract.status = "COMPLETED"; contract.project.status = "IN_PROGRESS";
  await assert.rejects(submitReview({ id: "client", name: "X" }, input), (e: any) => e.status === 409);
  contract.project.status = "COMPLETED"; contract.project.selectedTalentId = "other";
  await assert.rejects(submitReview({ id: "client", name: "X" }, input), (e: any) => e.status === 409);
  assert.equal(reviews.length, 0);
});
test("concurrent duplicate submission creates one review and one notification", async () => {
  reset();
  const results = await Promise.allSettled([
    submitReview({ id: "client", name: "Client" }, input),
    submitReview({ id: "client", name: "Client" }, input),
  ]);
  assert.equal(results.filter((r) => r.status === "fulfilled").length, 1);
  const duplicate = results.find((r) => r.status === "rejected");
  assert.equal((duplicate as PromiseRejectedResult).reason.status, 409);
  assert.equal(reviews.length, 1);
  assert.equal(notificationCount, 1);
  assert.equal(profileUpdateCount, 1);
  assert.equal(profileData.reviewCount, 1);
  assert.equal(profileData.rating, 4);
  assert.equal(profileData.completedProjects, undefined);
});
test("talent review of client does not modify talent metrics", async () => {
  reset();
  await submitReview({ id: "talent", name: "Talent" }, { ...input, receiverId: "client", roleType: "TALENT_TO_CLIENT" });
  assert.equal(profileUpdateCount, 0);
  assert.equal(notificationCount, 1);
});
