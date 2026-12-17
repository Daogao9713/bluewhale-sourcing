import { objectBody, readJsonBody, RequestValidationError } from "./request";

// Call only after workspace authentication. Keep parser errors out of the
// database error paths, including in routes without a surrounding try/catch.
export async function readWorkspaceBody(req: Request, maxBytes = 256 * 1024) {
  try {
    const body = objectBody(await readJsonBody(req, maxBytes));
    return { ok: true, body } as const;
  } catch (error) {
    if (!(error instanceof RequestValidationError)) throw error;
    const response = Response.json(
      { success: false, error: error.message },
      { status: error.status, headers: { "Cache-Control": "private, no-store" } }
    );
    return { ok: false, response } as const;
  }
}
