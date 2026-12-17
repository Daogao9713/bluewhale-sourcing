import { createHash } from "node:crypto";
import type { InquiryData } from "@/lib/inquiry-fields";

const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const WINDOW_MS = 10 * 60_000;
const CAPACITY = 1024;

type Outcome = "saved" | "limited";
type Entry = {
  digest: string;
  expiresAt: number;
  pending?: Promise<Outcome>;
};

// Process-local only. A cold start or another instance cannot see this map.
// Completed entries retain only a random key, digest and expiration.
const submissions = new Map<string, Entry>();

export async function saveInquiryOnce(
  key: string | null,
  data: InquiryData,
  save: () => Promise<Outcome>,
): Promise<Outcome | "invalid" | "conflict" | "busy"> {
  if (key === null) return save();
  if (!UUID_V4.test(key)) return "invalid";

  const id = key.toLowerCase();
  const now = Date.now();
  for (const [token, entry] of submissions) {
    if (!entry.pending && entry.expiresAt <= now) submissions.delete(token);
  }

  const digest = createHash("sha256")
    .update(JSON.stringify(data, Object.keys(data).sort()))
    .digest("hex");
  const previous = submissions.get(id);
  if (previous) {
    if (previous.digest !== digest) return "conflict";
    return previous.pending ?? "saved";
  }
  if (submissions.size >= CAPACITY) return "busy";

  // Reserve synchronously before starting the write. Never replay a failure.
  const pending = Promise.resolve().then(save);
  const entry: Entry = { digest, expiresAt: now + WINDOW_MS, pending };
  submissions.set(id, entry);
  try {
    const outcome = await pending;
    if (outcome === "saved") {
      delete entry.pending;
      entry.expiresAt = Date.now() + WINDOW_MS;
    }
    return outcome;
  } finally {
    if (entry.pending && submissions.get(id) === entry) submissions.delete(id);
  }
}
