import { test } from "node:test";
import assert from "node:assert/strict";

const BASE_URL = process.env.SMOKE_BASE_URL ?? "http://localhost:3000";

test("health endpoint responds ok", async () => {
  const res = await fetch(`${BASE_URL}/health`);
  assert.equal(res.status, 200);
  const body = (await res.json()) as { status: string };
  assert.equal(body.status, "ok");
});

test("rejects an invalid url", async () => {
  const res = await fetch(`${BASE_URL}/links`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ url: "not-a-url" }),
  });
  assert.equal(res.status, 400);
});

test("creates and resolves a short link", async () => {
  const createRes = await fetch(`${BASE_URL}/links`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ url: "https://example.com" }),
  });
  assert.equal(createRes.status, 201);
  const { code } = (await createRes.json()) as { code: string };

  const redirectRes = await fetch(`${BASE_URL}/${code}`, { redirect: "manual" });
  assert.equal(redirectRes.status, 302);
  assert.equal(redirectRes.headers.get("location"), "https://example.com");
});
