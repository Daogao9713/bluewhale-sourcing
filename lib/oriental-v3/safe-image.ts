export function isSafeV3ImageUrl(value: unknown): value is string {
  if (typeof value !== "string") return false;
  const s = value.trim();
  if (!s) return false;
  if (s.startsWith("/") && !s.startsWith("//")) return true;
  try {
    const u = new URL(s);
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}

export function resolveV3Image(value: unknown, fallback: string): string {
  return isSafeV3ImageUrl(value) ? value.trim() : fallback;
}
