import { NextResponse } from "next/server";
import { db } from "@/lib/database/server";
import { limits, validEmail, type InquiryData } from "@/lib/inquiry-fields";
import { saveInquiryOnce } from "@/lib/security/inquiry-idempotency";
import { checkRateLimit } from "@/lib/security/rate-limit";
import {
  RequestValidationError,
  objectBody,
  readJsonBody,
} from "@/lib/security/request";

function validateInquiry(body: Record<string, unknown>): InquiryData {
  const data = {} as InquiryData;
  for (const field of Object.keys(limits) as (keyof InquiryData)[]) {
    const value = body[field] ?? "";
    if (typeof value !== "string" || value.trim().length > limits[field]) {
      throw new RequestValidationError("Invalid field or length.");
    }
    data[field] = value.trim();
  }
  data.email = data.email.toLowerCase();
  if (!validEmail(data.email)) {
    throw new RequestValidationError("Valid email is required.");
  }
  data.preferredLanguage = data.preferredLanguage.toLowerCase();
  if (!["", "zh", "ja", "en"].includes(data.preferredLanguage)) {
    throw new RequestValidationError("Invalid language.");
  }
  return data;
}

function emailValue(value: string) {
  return (value || "-")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

async function saveInquiry(req: Request, data: InquiryData): Promise<"limited" | "saved"> {
  const rateLimit = await checkRateLimit(req, {
    scope: "inquiry",
    limit: 5,
    windowSeconds: 60 * 60,
  });
  if (!rateLimit.allowed) return "limited";

  const {
    companyName, contactName, email, phone, country, preferredLanguage,
    productName, modelNumber, quantity, message,
  } = data;
  const { error } = await db().from("inquiries").insert({
    company_name: companyName,
    contact_name: contactName,
    email,
    phone,
    country,
    preferred_language: preferredLanguage,
    product_name: productName,
    model_number: modelNumber,
    quantity,
    needs_ems: false,
    message,
  });
  if (error) throw new Error("Inquiry insert failed");

  // A notification failure must never cause another database insert.
  try {
    const { resend } = await import("@/lib/resend");
    const notification = await resend.emails.send({
      from: "UNIVERSE TECH 星玥阳 <onboarding@resend.dev>",
      to: process.env.NOTIFICATION_EMAIL!,
      subject: "星玥阳官网 · 新的项目咨询",
      html: `
  <h2>星玥阳官网收到新的项目咨询</h2>

  <p><strong>公司：</strong>${emailValue(companyName)}</p>
  <p><strong>联系人：</strong>${emailValue(contactName)}</p>
  <p><strong>邮箱：</strong>${emailValue(email)}</p>
  <p><strong>电话：</strong>${emailValue(phone)}</p>
  <p><strong>地区：</strong>${emailValue(country)}</p>
  <p><strong>沟通语言：</strong>${emailValue(preferredLanguage)}</p>

  <hr />

  <p><strong>产品 / 项目：</strong>${emailValue(productName)}</p>
  <p><strong>型号 / 系统类型：</strong>${emailValue(modelNumber)}</p>
  <p><strong>项目规模 / 数量：</strong>${emailValue(quantity)}</p>

  <p><strong>项目需求：</strong></p>
  <p>${emailValue(message).replace(/\r?\n/g, "<br />")}</p>
`,
    });
    if (notification.error) console.error("[inquiry:email] notification rejected");
  } catch {
    console.error("[inquiry:email] notification unavailable");
  }
  return "saved";
}

function failure(status: number, error: string, headers?: HeadersInit) {
  return NextResponse.json({ success: false, error }, { status, headers });
}

export async function POST(req: Request) {
  try {
    const data = validateInquiry(objectBody(await readJsonBody(req, 20_000)));
    const outcome = await saveInquiryOnce(
      req.headers.get("Idempotency-Key"),
      data,
      () => saveInquiry(req, data),
    );
    switch (outcome) {
      case "invalid":
        return failure(400, "Invalid submission key.");
      case "conflict":
        return failure(409, "Submission key already used.");
      case "busy":
        return failure(503, "Please try again later.");
      case "limited":
        return failure(429, "Too many inquiries. Please try again later.", {
          "Retry-After": "3600",
        });
      case "saved":
        return NextResponse.json({ success: true });
    }
  } catch (error) {
    if (error instanceof RequestValidationError) {
      return failure(error.status, error.message);
    }
    console.error("[inquiry:api] submission failed");
    return failure(500, "Server error");
  }
}
