import type { SupabaseClient } from "@supabase/supabase-js";

const pageSize = 20;
const maxPage = 10_000;
const fields = new Set(["company_name", "contact_name", "email", "product_name", "model_number"]);
const languages = new Set(["", "zh", "ja", "en"]);
const uuid = /^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/i;

export function parseQuery(body: Record<string, unknown>) {
  const { action, id, field, keyword, language, page } = body;
  if (action === "detail") {
    if (typeof id !== "string" || !(
      uuid.test(id) ||
      (/^\d{1,19}$/.test(id) && BigInt(id) <= BigInt("9223372036854775807"))
    )) return null;
    return { action, id } as const;
  }

  if (
    action !== "list" ||
    typeof field !== "string" || !fields.has(field) ||
    typeof language !== "string" || !languages.has(language) ||
    typeof page !== "number" || !Number.isInteger(page) || page < 1 || page > maxPage ||
    typeof keyword !== "string" || keyword.length > 100 ||
    // PostgREST treats * as an alias for % in ilike filters.
    /[\p{Cc}*]/u.test(keyword)
  ) return null;

  return { action, field, keyword: keyword.trim(), language, page } as const;
}

// Cast before JSON serialization to preserve integer IDs beyond Number.MAX_SAFE_INTEGER.
const summary = "id::text,created_at,company_name,product_name,model_number,preferred_language";
const detail = `${summary},contact_name,email,phone,country,quantity,message`;

// Keep the response allowlist independent of any extra columns returned by an adapter.
function listItem(row: Record<string, unknown>) {
  return {
    id: String(row.id),
    created_at: row.created_at,
    company_name: row.company_name,
    product_name: row.product_name,
    model_number: row.model_number,
    preferred_language: row.preferred_language,
  };
}

// Called only after workspace authorization. No credential or client is stored here.
export async function queryInquiries(
  client: SupabaseClient,
  query: NonNullable<ReturnType<typeof parseQuery>>,
) {
  if (query.action === "detail") {
    const { data, error } = await client.from("inquiries")
      .select(detail)
      .eq("id", query.id)
      .maybeSingle();
    if (error) throw new Error("Inquiry lookup failed");
    if (!data) return null;
    return {
      item: {
        ...listItem(data),
        contact_name: data.contact_name,
        email: data.email,
        phone: data.phone,
        country: data.country,
        quantity: data.quantity,
        message: data.message,
      },
    };
  }

  const offset = (query.page - 1) * pageSize;
  const request = client.from("inquiries").select(summary);
  if (query.keyword) {
    const literal = query.keyword.replace(/[\\%_]/g, "\\$&");
    request.ilike(query.field, `%${literal}%`);
  }
  if (query.language) request.eq("preferred_language", query.language);

  // One extra row detects the next page without a separate full count.
  const { data, error } = await request
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .range(offset, offset + pageSize);
  if (error || !data) throw new Error("Inquiry search failed");
  return {
    items: data.slice(0, pageSize).map(listItem),
    hasNext: query.page < maxPage && data.length > pageSize,
  };
}
