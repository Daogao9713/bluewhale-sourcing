// Node 22.15+ · node --experimental-strip-types --test tests/*.test.mjs
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";
import config from "../next.config.ts";

// Emulate Next's server marker and isolate the real health handler from any database.
const database = "data:text/javascript,export let db; export function use(factory) { db = factory }";
const fixture = await import(database);
const hooks = registerHooks({
  resolve(specifier, context, next) {
    if (specifier === "server-only") return { url: "data:text/javascript,export{}", shortCircuit: true };
    if (specifier === "@/lib/database/server") return { url: database, shortCircuit: true };
    return next(specifier, context);
  },
});
const { readJsonBody, RequestValidationError } = await import("../lib/security/request.ts");
const { GET } = await import("../app/api/health/route.ts");
hooks.deregister();

function post(body, headers = {}) {
  return new Request("https://example.invalid/", {
    method: "POST", body, duplex: "half",
    headers: { "Content-Type": "application/json", ...headers },
  });
}

function rejectsWith(request, limit, status) {
  return assert.rejects(readJsonBody(request, limit), error =>
    error instanceof RequestValidationError && error.status === status && !error.message.includes("private")
  );
}

test("valid JSON at the exact byte limit survives a split UTF-8 character", async () => {
  const bytes = new TextEncoder().encode('"水"');
  const stream = new ReadableStream({
    start(controller) {
      controller.enqueue(bytes.slice(0, 2));
      controller.enqueue(bytes.slice(2));
      controller.close();
    },
  });
  const request = post(stream, { "Content-Type": "Application/JSON; charset=utf-8" });
  assert.equal(await readJsonBody(request, bytes.length), "水");
  await rejectsWith(post(bytes), bytes.length - 1, 413);
});

test("a declared oversize body is rejected before pulling any bytes", async () => {
  let pulls = 0;
  const stream = new ReadableStream({
    pull(controller) { pulls++; controller.close(); },
  }, { highWaterMark: 0 });
  await rejectsWith(post(stream, { "Content-Length": "9" }), 8, 413);
  assert.equal(pulls, 0);
});

test("missing or understated length cannot bypass the streaming limit", async () => {
  for (const headers of [{}, { "Content-Length": "1" }]) {
    let pulls = 0;
    let cancelled = false;
    const stream = new ReadableStream({
      pull(controller) {
        if (++pulls <= 2) controller.enqueue(new Uint8Array(5));
        else controller.close();
      },
      cancel() { cancelled = true; },
    }, { highWaterMark: 0 });
    const request = post(stream, headers);
    await rejectsWith(request, 9, 413);
    assert.equal(pulls, 2);
    assert.equal(cancelled, true);
    assert.equal(stream.locked, false);
  }
});

test("invalid media, malformed JSON and stream errors yield safe client errors", async () => {
  for (const type of ["text/plain", "application/jsonp"]) {
    await rejectsWith(post("{}", { "Content-Type": type }), 100, 415);
  }
  await rejectsWith(post("{}", { "Content-Length": "2.0" }), 100, 400);
  await rejectsWith(post(Uint8Array.of(34, 255, 34)), 100, 400);
  for (const body of [null, "   ", '{"private":', new ReadableStream({
    pull(controller) { controller.error(new Error("private")); },
  })]) await rejectsWith(post(body), 100, 400);
});

test("health reveals only availability for success, database errors and exceptions", async () => {
  for (const outcome of ["ok", "error", "throw"]) {
    const probe = {};
    fixture.use(() => {
      if (outcome === "throw") throw new Error("private");
      return {
        from(table) { probe.table = table; return this; },
        select(field, options) { Object.assign(probe, { field, options }); return this; },
        limit(n) {
          probe.n = n;
          return { error: outcome === "ok" ? null : { message: "private" } };
        },
      };
    });
    const response = await GET();
    const ok = outcome === "ok";
    assert.equal(response.status, ok ? 200 : 503);
    assert.deepEqual(await response.json(), { ok });
    assert.match(response.headers.get("cache-control"), /\bno-store\b/i);
    if (outcome !== "throw") {
      assert.deepEqual(probe, { table: "xy_products", field: "id", options: { head: true }, n: 1 });
    }
  }
});

test("security headers apply to both pages and API routes", async () => {
  const rule = (await config.headers()).find(entry => entry.source === "/:path*");
  const headers = new Headers(rule.headers.map(({ key, value }) => [key, value]));
  assert.equal(headers.get("X-Content-Type-Options"), "nosniff");
  assert.equal(headers.get("X-Frame-Options"), "SAMEORIGIN");
  assert.equal(headers.get("Referrer-Policy"), "strict-origin-when-cross-origin");
  assert.match(headers.get("Content-Security-Policy"), /(?:^|;)\s*frame-ancestors 'self'\s*(?:;|$)/);
  const policy = headers.get("Permissions-Policy").split(",").map(entry => entry.trim());
  for (const feature of ["camera", "microphone", "geolocation"]) assert.ok(policy.includes(feature + "=()"));
});
