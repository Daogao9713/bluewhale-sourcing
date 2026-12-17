import { db } from "@/lib/database/server";
import { readBoundedBody, RequestValidationError } from "@/lib/security/request";
import { verifyWorkspaceKey } from "@/lib/workspace-auth";

const FILE_LIMIT = 10 * 1024 * 1024;
const FORM_LIMIT = FILE_LIMIT + 64 * 1024;
const extensions = new Map([
  ["image/jpeg", "jpg"],
  ["image/png", "png"],
  ["image/webp", "webp"],
  ["image/gif", "gif"],
]);

function failure(error: string, status: number) {
  return Response.json({ error }, { status, headers: { "Cache-Control": "private, no-store" } });
}

export async function POST(req: Request) {
  const auth = verifyWorkspaceKey(req);
  if (!auth.ok) return failure(auth.error, auth.status);

  const type = req.headers.get("content-type") ?? "";
  if (type.split(";", 1)[0].trim().toLowerCase() !== "multipart/form-data") {
    return failure("Expected multipart/form-data.", 415);
  }

  let form: FormData;
  try {
    // Limit the entire envelope (including other fields) before multipart parsing.
    const bytes = await readBoundedBody(req, FORM_LIMIT);
    form = await new Response(bytes, { headers: { "Content-Type": type } }).formData();
  } catch (error) {
    if (error instanceof RequestValidationError) return failure(error.message, error.status);
    return failure("Invalid form data.", 400);
  }

  const file = form.get("file");
  if (!(file instanceof File) || !file.size) return failure("File required.", 400);
  if (file.size > FILE_LIMIT) return failure("Image exceeds 10 MiB.", 413);
  const ext = extensions.get(file.type);
  if (!ext) return failure("Unsupported image type.", 415);
  const folder = String(form.get("folder") || "").replace(/[^a-z0-9_-]/gi, "").slice(0, 80) || "products";
  const path = `${folder}/${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${ext}`;
  try {
    const bucket = db().storage.from("xingyueyang-media");
    const { error } = await bucket.upload(path, file, { contentType: file.type, upsert: false });
    if (error) return failure("Upload failed.", 500);
    const { data } = bucket.getPublicUrl(path);
    return Response.json({ success: true, url: data.publicUrl, path });
  } catch {
    return failure("Upload failed.", 500);
  }
}
