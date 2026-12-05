import { createHmac, timingSafeEqual } from "node:crypto";

export const WORKSPACE_COOKIE = "bluewhale_workspace_session";
export const SESSION_TTL_SECONDS = 60 * 60 * 12; // 12 hours
const SESSION_VERSION = "v1";

function configuredKey(): string {
  return process.env.BLUEWHALE_ADMIN_KEY?.trim() || "";
}

function sessionSecret(): string {
  const explicit = process.env.WORKSPACE_SESSION_SECRET?.trim() || "";
  const adminKey = configuredKey();

  if (process.env.NODE_ENV === "production") {
    // Production: require explicit WORKSPACE_SESSION_SECRET distinct from BLUEWHALE_ADMIN_KEY
    if (!explicit || (adminKey && explicit === adminKey)) {
      return "";
    }
    return explicit;
  }

  // Local development convenience fallback with distinct suffix
  if (explicit) return explicit;
  return adminKey ? `${adminKey}:dev-session-only` : "";
}

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

function sign(payload: string): string {
  const secret = sessionSecret();
  if (!secret) return "";
  return createHmac("sha256", secret).update(payload).digest("base64url");
}

export function createWorkspaceSession(): string {
  const secret = sessionSecret();
  if (!secret) {
    throw new Error(
      "WORKSPACE_SESSION_SECRET is missing or matches BLUEWHALE_ADMIN_KEY."
    );
  }
  const issuedAt = Math.floor(Date.now() / 1000);
  const expiresAt = issuedAt + SESSION_TTL_SECONDS;
  const payload = `${SESSION_VERSION}.${issuedAt}.${expiresAt}`;
  const signature = sign(payload);
  return `${payload}.${signature}`;
}

export function verifyWorkspaceSession(token: string | undefined | null): boolean {
  if (!token || !sessionSecret()) return false;
  const parts = token.split(".");
  if (parts.length !== 4) return false;

  const [version, issuedAtRaw, expiresAtRaw, providedSignature] = parts;
  if (version !== SESSION_VERSION) return false;

  const issuedAt = Number(issuedAtRaw);
  const expiresAt = Number(expiresAtRaw);
  if (!Number.isInteger(issuedAt) || !Number.isInteger(expiresAt)) {
    return false;
  }

  const now = Math.floor(Date.now() / 1000);
  if (issuedAt > now + 60) return false;
  if (expiresAt <= now) return false;
  if (expiresAt - issuedAt > SESSION_TTL_SECONDS) return false;

  const expectedSignature = sign(`${version}.${issuedAtRaw}.${expiresAtRaw}`);
  if (!expectedSignature) return false;

  return safeEqual(expectedSignature, providedSignature);
}

function parseCookie(req: Request, name: string): string | undefined {
  const cookieHeader = req.headers.get("cookie");
  if (!cookieHeader) return undefined;

  for (const part of cookieHeader.split(";")) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    if (k === name) {
      return decodeURIComponent(part.slice(idx + 1).trim());
    }
  }
  return undefined;
}

export function verifyWorkspaceKey(req: Request):
  | { ok: true }
  | { ok: false; status: number; error: string } {
  const adminKey = configuredKey();
  if (!adminKey) {
    return {
      ok: false,
      status: 503,
      error: "Workspace admin key is not configured.",
    };
  }

  if (!sessionSecret()) {
    return {
      ok: false,
      status: 503,
      error:
        "WORKSPACE_SESSION_SECRET must be configured and distinct from BLUEWHALE_ADMIN_KEY.",
    };
  }

  const headerKey = req.headers.get("x-admin-key")?.trim();
  if (headerKey && safeEqual(headerKey, adminKey)) {
    return { ok: true };
  }

  const sessionToken = parseCookie(req, WORKSPACE_COOKIE);
  if (verifyWorkspaceSession(sessionToken)) {
    return { ok: true };
  }

  return { ok: false, status: 401, error: "Unauthorized" };
}

export function verifyWorkspacePassword(value: unknown): boolean {
  const adminKey = configuredKey();
  if (!adminKey) return false;
  const candidate = String(value ?? "").trim();
  if (!candidate) return false;
  return safeEqual(candidate, adminKey);
}

export function workspaceSessionMaxAge(): number {
  return SESSION_TTL_SECONDS;
}
