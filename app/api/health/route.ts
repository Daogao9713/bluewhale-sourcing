import { db } from "@/lib/database/server";

export const dynamic = "force-dynamic";

export async function GET() {
  let ok = false;
  try {
    // Preserve database readiness without counting rows or returning records.
    const { error } = await db()
      .from("xy_products")
      .select("id", { head: true })
      .limit(1);
    ok = !error;
  } catch {
    // Configuration and upstream errors share one public failure response.
  }

  return Response.json({ ok }, {
    status: ok ? 200 : 503,
    headers: { "Cache-Control": "no-store" },
  });
}
