import { apiOk, apiError } from "@/lib/api/response";
import { db } from "@/lib/database/server";

export const dynamic = "force-dynamic";

export async function GET() {
  const startedAt = Date.now();

  const envCheck = {
    supabaseUrl: Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL),
    supabaseServiceRole: Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY),
    resendApiKey: Boolean(process.env.RESEND_API_KEY),
    workspaceAdminKey: Boolean(process.env.BLUEWHALE_ADMIN_KEY),
    workspaceSessionSecretDistinct: Boolean(
      process.env.WORKSPACE_SESSION_SECRET &&
        process.env.WORKSPACE_SESSION_SECRET !== process.env.BLUEWHALE_ADMIN_KEY
    ),
  };

  try {
    const supabase = db();
    // Query the actual production table xy_products
    const { error } = await supabase
      .from("xy_products")
      .select("id", { count: "exact", head: true });

    const latencyMs = Date.now() - startedAt;

    if (error) {
      return apiError(
        "DB_UNHEALTHY",
        "Database connectivity check failed",
        503,
        { latencyMs, envCheck }
      );
    }

    return apiOk({
      status: "healthy",
      latencyMs,
      services: {
        database: "ok",
        email: envCheck.resendApiKey ? "configured" : "not_configured",
        workspaceAuth: envCheck.workspaceSessionSecretDistinct
          ? "hardened"
          : "needs_separate_session_secret",
      },
      uptimeSeconds: Math.floor(process.uptime()),
    });
  } catch (err) {
    return apiError("HEALTHCHECK_FAILED", "Service unavailable", 503, {
      latencyMs: Date.now() - startedAt,
      detail: err instanceof Error ? err.message : "unknown_error",
    });
  }
}
