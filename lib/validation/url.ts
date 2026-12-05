/**
 * Strict image URL validation for Next.js <Image /> and CMS APIs.
 * Allows http(s) URLs and safe root-relative paths (e.g. /images/news.jpg).
 */
export function isValidImageUrl(value: unknown): value is string {
  if (typeof value !== "string") return false;
  const trimmed = value.trim();
  if (!trimmed) return false;

  // Allow safe local root-relative paths (reject protocol-relative "//evil.com")
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    return true;
  }

  try {
    const url = new URL(trimmed);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

/**
 * Normalizes a cover_url input for DB storage.
 * Returns null when empty, throws Error when non-empty and invalid.
 */
export function parseOptionalImageUrl(
  value: unknown,
  maxLength = 2000
): { ok: true; value: string | null } | { ok: false; error: string } {
  if (value === null || value === undefined) {
    return { ok: true, value: null };
  }
  const trimmed = String(value).trim().slice(0, maxLength);
  if (!trimmed) {
    return { ok: true, value: null };
  }
  if (!isValidImageUrl(trimmed)) {
    return {
      ok: false,
      error: "cover_url 必须是合法的 http(s) 图片地址或以 / 开头的站内路径",
    };
  }
  return { ok: true, value: trimmed };
}

/**
 * Render-time guard so legacy dirty rows in DB never crash next/image.
 */
export function safeImageUrl(
  value: unknown,
  fallback = "/xingyueyang-logo.png"
): string {
  return isValidImageUrl(value) ? value.trim() : fallback;
}
