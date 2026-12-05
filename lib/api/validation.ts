export interface InquiryPayload {
  name: string;
  company?: string;
  email?: string;
  phone?: string;
  product?: string;
  message: string;
  source?: string;
  /** Anti-bot honeypot field; must remain empty */
  website?: string;
}

export type ValidationResult<T> =
  | { ok: true; data: T }
  | { ok: false; errors: Record<string, string> };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function cleanStr(val: unknown, maxLen: number): string {
  if (typeof val !== "string") return "";
  return val.trim().slice(0, maxLen);
}

export function validateInquiryPayload(
  raw: unknown
): ValidationResult<InquiryPayload> {
  if (!raw || typeof raw !== "object") {
    return { ok: false, errors: { _form: "无效的请求体格式" } };
  }

  const body = raw as Record<string, unknown>;
  const errors: Record<string, string> = {};

  // Honeypot check (bots often fill hidden `website` fields)
  const website = cleanStr(body.website, 200);
  if (website.length > 0) {
    return { ok: false, errors: { _bot: "spam_detected" } };
  }

  const name = cleanStr(body.name, 80);
  const company = cleanStr(body.company, 120);
  const email = cleanStr(body.email, 120);
  const phone = cleanStr(body.phone, 40);
  const product = cleanStr(body.product, 160);
  const message = cleanStr(body.message, 3000);
  const source = cleanStr(body.source, 60) || "website";

  if (name.length < 2) {
    errors.name = "请填写联系人姓名（至少 2 个字符）";
  }
  if (!email && !phone) {
    errors.contact = "请至少填写邮箱或联系电话";
  }
  if (email && !EMAIL_RE.test(email)) {
    errors.email = "邮箱格式不正确";
  }
  if (message.length < 5) {
    errors.message = "请填写具体需求说明（至少 5 个字符）";
  }

  if (Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    data: {
      name,
      company: company || undefined,
      email: email || undefined,
      phone: phone || undefined,
      product: product || undefined,
      message,
      source,
    },
  };
}
