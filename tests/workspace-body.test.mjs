// Node 22.15+ · exercise real route handlers with no credentials or network.
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";

const services = "data:text/javascript," + encodeURIComponent(`
  export const calls = [];
  export const verifyWorkspaceKey = req => req.headers.has("x-fixture")
    ? { ok: true } : { ok: false, status: 401, error: "Unauthorized" };
  export const db = () => {
    calls.push("db");
    return {
      from(table) {
        return {
          insert(row) { calls.push([table, row]); return this; },
          update(row) { calls.push([table, row]); return this; },
          eq() { return this; },
          select() { return this; },
          maybeSingle() { return { data: null }; },
          single() { return { data: { id: 1 } }; },
        };
      },
      storage: { from: () => ({
        upload(path, file) { calls.push(["upload", file.size]); return {}; },
        getPublicUrl() { return { data: { publicUrl: "https://example.invalid/file" } }; },
      }) },
    };
  };
  export const chat = () => { calls.push("chat"); return { text: "fixture" }; };
  export const audit = () => calls.push("audit");
  export const listDocuments = () => [];
  export const nextDocumentNo = () => "fixture";
`);
const { calls } = await import(services);
const hooks = registerHooks({
  resolve(specifier, context, next) {
    if (specifier === "next/server") return next("next/server.js", context);
    if (specifier === "server-only") return { url: "data:text/javascript,export{}", shortCircuit: true };
    if (["@/lib/workspace-auth", "@/lib/database/server", "@/lib/ai/server", "@/lib/documents/server"].includes(specifier)) {
      return { url: services, shortCircuit: true };
    }
    if (specifier === "./request") return next("./request.ts", context);
    if (specifier.startsWith("@/lib/")) {
      return { url: new URL("../" + specifier.slice(2) + ".ts", import.meta.url).href, shortCircuit: true };
    }
    return next(specifier, context);
  },
});

const payloads = {
  "": { entity: "project", data: { name: "fixture" } },
  cases: { title: "fixture", id: 1 },
  news: { slug: "fixture", title_zh: "测试", id: 1 },
  "news/translate": { source: "测试", target: "ja" },
  documents: { title: "fixture" },
  products: { model: "Test", name: "Fixture" },
  "products/[id]": { name: "Fixture" },
};
const routes = [
  ["", "POST"], ["cases", "POST"], ["cases", "PATCH"],
  ["news", "POST"], ["news", "PATCH"], ["news/translate", "POST"],
  ["documents", "POST"], ["products", "POST"], ["products/[id]", "PATCH"], ["media", "POST"],
];
const handlers = new Map();
for (const [path] of routes) {
  const url = "../app/api/workspace/" + (path ? path + "/" : "") + "route.ts";
  handlers.set(path, await import(url));
}
hooks.deregister();

const KiB = 1024;
const fileLimit = 10 * 1024 * KiB;

function request(method, body, headers = {}) {
  return new Request("https://example.invalid/", {
    method, body, headers: { "x-fixture": "true", ...headers },
  });
}

for (const [path, method] of routes) {
  test(method + " /api/workspace/" + path + " authenticates before parsing and bounds the body", async () => {
    calls.length = 0;
    const call = req => handlers.get(path)[method](req, { params: Promise.resolve({ id: "1" }) });
    const denied = request(method, "private");
    denied.headers.delete("x-fixture");
    assert.equal((await call(denied)).status, 401);
    assert.equal(denied.bodyUsed, false);
    assert.equal((await call(request(method, "private"))).status, 415);

    const media = path === "media";
    const limit = media ? fileLimit + 64 * KiB : path === "news" ? 2048 * KiB : 256 * KiB;
    const headers = { "Content-Type": media ? "multipart/form-data; boundary=test" : "application/json" };
    const oversized = request(method, new Uint8Array(limit + 1), headers);
    assert.equal(oversized.headers.has("Content-Length"), false);
    assert.equal((await call(oversized)).status, 413);
    const invalid = await call(request(method, "private", headers));
    assert.equal(invalid.status, 400);
    assert.doesNotMatch(await invalid.text(), /private/);
    assert.deepEqual(calls, []);

    if (!media) {
      const valid = JSON.stringify(payloads[path]);
      const body = path === "news" || path === "products" ? valid.padEnd(valid.length + limit - Buffer.byteLength(valid)) : valid;
      const saved = await call(request(method, body, headers));
      assert.equal(saved.status, 200);
      assert.equal((await saved.json()).success, true);
      assert.ok(calls.includes(path === "news/translate" ? "chat" : "db"));
    }
  });
}

test("multipart envelope and image limits are independent, with upload isolated", async () => {
  calls.length = 0;
  const upload = (size, type = "image/png") => {
    const form = new FormData();
    if (size) form.set("file", new Blob([new Uint8Array(size)], { type }), "fixture.png");
    return handlers.get("media").POST(request("POST", form));
  };
  assert.equal((await upload(0)).status, 400);
  assert.equal((await upload(10, "text/plain")).status, 415);
  assert.equal((await upload(fileLimit + 1)).status, 413);
  assert.deepEqual(calls, []);
  const response = await upload(fileLimit);
  assert.equal(response.status, 200);
  assert.equal((await response.json()).success, true);
  assert.deepEqual(calls.filter(Array.isArray), [["upload", fileLimit]]);
});
