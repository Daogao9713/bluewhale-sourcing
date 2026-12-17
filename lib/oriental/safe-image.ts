/**
 * Isolated image URL guard for Oriental V2 components.
 * Kept separate from lib/validation/url.ts so upgrades never overwrite existing validators.
 */
export function isSafeOrientalImageUrl(value: unknown): value is string {
  if (typeof value !== "string") return false;
  const trimmed = value.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) return true;
  try {
    const u = new URL(trimmed);
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}

export function resolveSafeImageUrl(
  value: unknown,
  fallback: string
): string {
  return isSafeOrientalImageUrl(value) ? value.trim() : fallback;
}
