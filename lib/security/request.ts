import "server-only";

export class RequestValidationError extends Error {
  status: number;

  constructor(
    message: string,
    status = 400
  ) {
    super(message);
    this.name = "RequestValidationError";
    this.status = status;
  }
}

export async function readBoundedBody(
  req: Request,
  maxBytes: number
): Promise<Uint8Array<ArrayBuffer>> {
  const length = req.headers.get("content-length");
  if (length !== null && !/^\d+$/.test(length)) {
    throw new RequestValidationError("Invalid Content-Length.");
  }
  if (length !== null && Number(length) > maxBytes) {
    void req.body?.cancel().catch(() => {});
    throw new RequestValidationError("Request body too large.", 413);
  }

  if (!req.body || req.bodyUsed || req.body.locked) {
    throw new RequestValidationError("Request body required.");
  }

  // Grow from actual bytes received, never from a client-provided length.
  // A single buffer also bounds overhead for many tiny chunks.
  let bytes = new Uint8Array(0);
  const reader = req.body.getReader();
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read().catch(() => {
        throw new RequestValidationError("Invalid request body.");
      });
      if (done) break;
      if (value.byteLength > maxBytes - size) {
        // Stream cancellation can stall. Return 413 independently of cleanup.
        void reader.cancel().catch(() => {});
        throw new RequestValidationError("Request body too large.", 413);
      }
      const needed = size + value.byteLength;
      if (needed > bytes.length) {
        const capacity = Math.min(maxBytes, Math.max(needed, bytes.length * 2));
        const grown = new Uint8Array(capacity);
        grown.set(bytes.subarray(0, size));
        bytes = grown;
      }
      bytes.set(value, size);
      size += value.byteLength;
    }
  } finally {
    reader.releaseLock();
  }
  if (!size) throw new RequestValidationError("Request body required.");
  return bytes.subarray(0, size);
}

export async function readJsonBody(
  req: Request,
  maxBytes: number
): Promise<unknown> {
  const contentType = req.headers.get("content-type") ?? "";
  const mediaType = contentType.split(";", 1)[0].trim().toLowerCase();
  if (mediaType !== "application/json" || contentType.includes(",")) {
    throw new RequestValidationError(
      "Content-Type must be application/json.",
      415
    );
  }

  const bytes = await readBoundedBody(req, maxBytes);
  let text: string;
  try {
    text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    throw new RequestValidationError("Invalid request body.");
  }

  if (!text.trim()) {
    throw new RequestValidationError(
      "Request body required.",
      400
    );
  }

  try {
    return JSON.parse(text);
  } catch {
    throw new RequestValidationError(
      "Invalid JSON.",
      400
    );
  }
}

export function objectBody(
  value: unknown
): Record<string, unknown> {
  if (
    !value ||
    typeof value !== "object" ||
    Array.isArray(value)
  ) {
    throw new RequestValidationError(
      "JSON object required.",
      400
    );
  }

  return value as Record<string, unknown>;
}

export function cleanString(
  value: unknown,
  maxLength: number
): string {
  if (
    value === null ||
    value === undefined
  ) {
    return "";
  }

  if (typeof value !== "string") {
    return "";
  }

  return value
    .trim()
    .slice(0, maxLength);
}
