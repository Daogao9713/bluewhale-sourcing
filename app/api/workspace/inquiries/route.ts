import { db } from "@/lib/database/server";
import { objectBody, readJsonBody, RequestValidationError } from "@/lib/security/request";
import { verifyWorkspaceKey } from "@/lib/workspace-auth";
import { parseQuery, queryInquiries } from "@/lib/workspace-inquiries";

function reply(status: number, body: object) {
  return Response.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
}

// Keep customer search terms out of browser history and access-log URLs.
export async function POST(req: Request) {
  try {
    const auth = verifyWorkspaceKey(req);
    if (!auth.ok) return reply(auth.status, { error: "Workspace unavailable." });

    const origin = req.headers.get("origin");
    const host = req.headers.get("host");
    const protocol = new URL(req.url).protocol;
    if (!host || origin !== `${protocol}//${host}`) {
      return reply(403, { error: "Invalid origin." });
    }

    const body = objectBody(await readJsonBody(req, 2048));
    const query = parseQuery(body);
    if (!query) return reply(400, { error: "Invalid query." });

    const result = await queryInquiries(db(), query);
    return result ? reply(200, result) : reply(404, { error: "Inquiry not found." });
  } catch (error) {
    if (error instanceof RequestValidationError) {
      return reply(error.status, { error: "Invalid request." });
    }
    // Database errors may contain search terms or customer details.
    return reply(500, { error: "Inquiries unavailable." });
  }
}
