// node --experimental-strip-types --test tests/workspace-inquiries.test.mjs
import assert from "node:assert/strict";
import test from "node:test";
import { createClient } from "@supabase/supabase-js";
import { parseQuery, queryInquiries } from "../lib/workspace-inquiries.ts";

const list = { action: "list", field: "company_name", keyword: "", language: "", page: 1 };
const detail = { action: "detail", id: "9223372036854775807" };

// Exercise the installed PostgREST builder without any service credentials or network.
function fixture(rows, status = 200) {
  const calls = [];
  const client = createClient("https://example.invalid", "test", {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: async (url, init) => {
        calls.push({ method: init.method, url: new URL(url) });
        return Response.json(rows, { status });
      },
    },
  });
  return { client, calls };
}

test("only supported fields, languages, page bounds and safe IDs are accepted", () => {
  for (const patch of [
    { action: "delete" }, { field: "email,phone" }, { field: "__proto__" },
    { keyword: "*" }, { keyword: "a\nb" }, { keyword: "a".repeat(101) },
    { keyword: [] }, { language: "fr" }, { page: 0 }, { page: 1.5 },
    { page: "2" }, { page: 10_001 },
  ]) assert.equal(parseQuery({ ...list, ...patch }), null);
  for (const id of ["", "id.eq.1", "9223372036854775808", 1, null]) {
    assert.equal(parseQuery({ action: "detail", id }), null);
  }
  assert.ok(parseQuery({ action: "detail", id: "26727116-f64c-42ed-a79d-a4f117e3d038" }));
  assert.ok(parseQuery(detail));
});

test("search is literal, ordered, scoped, paged and free of contact fields", async () => {
  const rows = Array.from({ length: 21 }, (_, id) => ({ id, email: "private", message: "private" }));
  const { client, calls } = fixture(rows);
  const result = await queryInquiries(client, parseQuery({
    ...list, keyword: " 水_50%\\x ", page: 2, language: "ja",
  }));
  assert.equal(calls.length, 1);
  assert.equal(calls[0].method, "GET");
  assert.equal(calls[0].url.pathname, "/rest/v1/inquiries");
  assert.deepEqual(Object.fromEntries(calls[0].url.searchParams), {
    select: "id::text,created_at,company_name,product_name,model_number,preferred_language",
    company_name: "ilike.%水\\_50\\%\\\\x%",
    preferred_language: "eq.ja",
    order: "created_at.desc,id.desc", offset: "20", limit: "21",
  });
  assert.equal(result.items.length, 20);
  assert.equal(result.items[0].id, "0");
  assert.equal(result.hasNext, true);
  assert.doesNotMatch(JSON.stringify(result), /private/);
});

test("empty and exactly full last pages have no next page", async () => {
  for (const size of [0, 20]) {
    const { client, calls } = fixture(Array.from({ length: size }, (_, id) => ({ id })));
    const result = await queryInquiries(client, parseQuery(list));
    assert.equal(result.hasNext, false);
    assert.equal(result.items.length, size);
    assert.equal(calls[0].url.searchParams.has("company_name"), false);
    assert.equal(calls[0].url.searchParams.has("preferred_language"), false);
  }
});

test("detail reads only one ID, strips unrequested data and handles missing records", async () => {
  const { client, calls } = fixture([{ id: detail.id, message: "项目", internal: "private" }]);
  const { item } = await queryInquiries(client, parseQuery(detail));
  assert.equal(calls[0].url.searchParams.get("id"), "eq." + detail.id);
  assert.equal(item.id, detail.id);
  assert.equal(item.message, "项目");
  assert.equal("internal" in item, false);
  assert.equal(await queryInquiries(fixture([]).client, parseQuery(detail)), null);
});

test("database errors are not disclosed", async () => {
  for (const query of [list, detail]) {
    const { client } = fixture({ message: "private" }, 400);
    await assert.rejects(queryInquiries(client, parseQuery(query)), /^Error: Inquiry (lookup|search) failed$/);
  }
});

test("the last supported page cannot lead to an invalid page", async () => {
  const rows = Array.from({ length: 21 }, (_, id) => ({ id }));
  const { client, calls } = fixture(rows);
  const result = await queryInquiries(client, parseQuery({ ...list, page: 10_000 }));
  assert.equal(calls[0].url.searchParams.get("offset"), "199980");
  assert.equal(result.items.length, 20);
  assert.equal(result.hasNext, false);
});
