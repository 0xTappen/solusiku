import { test, expect } from "@playwright/test";
const base = "/api/v1/mobile";
test("profile endpoint returns standardized missing-token error", async ({
  request,
}) => {
  const r = await request.get(`${base}/me`);
  expect(r.status()).toBe(401);
  expect(await r.json()).toEqual({
    success: false,
    error: { code: "UNAUTHORIZED", message: "Authentication is required." },
  });
});
test("projects reject invalid pagination", async ({ request }) => {
  const r = await request.get(`${base}/projects?page=0&limit=999`);
  expect(r.status()).toBe(400);
  expect((await r.json()).error.code).toBe("VALIDATION_ERROR");
});
test("projects reject invalid sorting", async ({ request }) => {
  const r = await request.get(`${base}/projects?sort=sql`);
  expect(r.status()).toBe(400);
  expect((await r.json()).error.code).toBe("VALIDATION_ERROR");
});
test("talents reject invalid pagination", async ({ request }) => {
  const r = await request.get(`${base}/talents?page=-1`);
  expect(r.status()).toBe(400);
  expect((await r.json()).error.code).toBe("VALIDATION_ERROR");
});
test("protected endpoints reject invalid Firebase tokens", async ({
  request,
}) => {
  for (const p of ["/me", "/notifications", "/devices", "/me/proposals"]) {
    const r = await request.get(`${base}${p}`, {
      headers: { Authorization: "Bearer definitely-not-a-token" },
    });
    expect(r.status()).toBe(401);
    expect((await r.json()).error.code).toBe("INVALID_TOKEN");
  }
});
test("portfolio endpoint requires authentication", async ({ request }) => {
  const r = await request.post(`${base}/me/portfolio`, { data: {} });
  expect(r.status()).toBe(401);
  expect((await r.json()).error.code).toBe("UNAUTHORIZED");
});
test("businesses and services validate pagination", async ({ request }) => {
  for (const p of ["/businesses?limit=0", "/services?page=abc"]) {
    const r = await request.get(`${base}${p}`);
    expect(r.status()).toBe(400);
  }
});
