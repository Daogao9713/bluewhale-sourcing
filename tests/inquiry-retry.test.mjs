// node --experimental-strip-types --test tests/inquiry-retry.test.mjs
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import { limits, validEmail } from "../lib/inquiry-fields.ts";
import { saveInquiryOnce } from "../lib/security/inquiry-idempotency.ts";

const data = {
  ...Object.fromEntries(Object.keys(limits).map(field => [field, ""])),
  email: "example@example.invalid",
};

test("email validation rejects missing domains and oversized addresses", () => {
  assert.ok(validEmail(data.email));
  for (const email of ["", "a@localhost", "a @b.co", "a@b@c.com", "x".repeat(250) + "@a.co"]) {
    assert.equal(validEmail(email), false);
  }
});

test("in-flight requests share a write and retries replay only the matching receipt", async () => {
  const key = randomUUID();
  let writes = 0;
  const save = async () => {
    writes++;
    return "saved";
  };
  const requests = Array.from({ length: 20 }, () => saveInquiryOnce(key, data, save));
  assert.equal(await saveInquiryOnce(key, { ...data, quantity: "2" }, save), "conflict");
  assert.deepEqual(await Promise.all(requests), Array(20).fill("saved"));
  assert.equal(await saveInquiryOnce(key.toUpperCase(), data, save), "saved");
  assert.equal(writes, 1);
});

test("invalid keys do not save, failures and rate limits allow a later retry", async () => {
  const key = randomUUID();
  assert.equal(await saveInquiryOnce("invalid", data, assert.fail), "invalid");
  await assert.rejects(saveInquiryOnce(key, data, async () => {
    throw new Error("offline");
  }), /offline/);
  assert.equal(await saveInquiryOnce(key, data, async () => "limited"), "limited");
  assert.equal(await saveInquiryOnce(key, data, async () => "saved"), "saved");
  assert.equal(await saveInquiryOnce(null, data, async () => "saved"), "saved");
});
