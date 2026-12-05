import assert from "node:assert/strict";
import test from "node:test";
import { parseResource, slugify } from "../src/lib/validation";

test("resource payloads receive safe defaults and normalized fields", () => {
  const parsed = parseResource("applications", { name: "  Mobile Client  " });
  assert.equal(parsed.name, "Mobile Client");
  assert.equal(parsed.status, "active");
  assert.deepEqual(parsed.callbackUrls, []);
});

test("invalid user email addresses are rejected", () => {
  assert.throws(() => parseResource("users", { name: "Taylor Sample", email: "not-an-email" }));
});

test("API token lifetime is bounded to the accepted range", () => {
  assert.throws(() => parseResource("apis", { name: "Core API", tokenLifetime: 30 }));
});

test("audit logs cannot be created through the resource validator", () => {
  assert.throws(() => parseResource("logs", { event: "fake" }), /read-only/);
});

test("slug generation is stable and URL-friendly", () => {
  assert.equal(slugify("Northstar Labs — Staging"), "northstar-labs-staging");
});
