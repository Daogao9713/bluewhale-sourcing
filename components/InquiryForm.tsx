"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useSiteLanguage } from "@/components/site/SiteLanguageProvider";
import { draft } from "@/components/xy5/points";
import { inquiryCopy, languages } from "@/components/xy8/inquiryCopy";
import {
  PROJECT_CONTEXT_STORAGE_KEY,
  hasProjectContext,
  type ProjectContext,
} from "@/lib/ai/project-context";
import { limits, validEmail, type InquiryData } from "@/lib/inquiry-fields";
import { comparisonDraft, clearComparison } from "@/lib/product-comparison";
import { company } from "@/lib/xingyueyang";

type Field = keyof InquiryData;
type Source = keyof typeof inquiryCopy.zh.sources;
type Seed = { source?: Source; context?: Partial<ProjectContext> | null; token?: string | null };
type Failure = "limited" | "invalid" | "oversized" | "busy" | "conflict" | "uncertain";
const fields = Object.keys(limits) as Field[];

function newSubmissionKey() {
  if (typeof window.crypto.randomUUID === "function") return window.crypto.randomUUID();
  // getRandomValues is also available in browsers without randomUUID.
  const bytes = window.crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  return Array.from(bytes, (byte, index) =>
    ([4, 6, 8, 10].includes(index) ? "-" : "") + byte.toString(16).padStart(2, "0"),
  ).join("");
}

function readDraft(): Seed {
  const query = new URLSearchParams(window.location.search);
  if (query.has("compare")) {
    const token = query.get("compare");
    return { source: "comparison", context: comparisonDraft(token), token };
  }
  const point = draft(query.get("point"));
  if (point) return { source: "point", context: point };
  const industry = query.get("industry");
  if (industry && company.industries.includes(industry))
    return { source: "industry", context: { industry } };

  try {
    const raw = window.sessionStorage.getItem(PROJECT_CONTEXT_STORAGE_KEY);
    if (!raw || raw.length > 20_000) return {};
    const data = JSON.parse(raw);
    if (!data || typeof data !== "object" || Array.isArray(data)) return {};
    const value = (item: unknown) => typeof item === "string" ? item.trim() : null;
    const context = {
      industry: value(data.industry), target: value(data.target),
      product: value(data.product), model: value(data.model),
      integration: value(data.integration), requirement: value(data.requirement),
      projectIntent: data.projectIntent === true,
    };
    if (hasProjectContext(context)) return { source: "advisor", context };
  } catch {
    // Storage is optional. Never log draft data.
  }
  return {};
}

const control =
  "w-full min-w-0 scroll-mt-32 !rounded-none border border-stone-400 bg-white px-3 py-3 text-base text-slate-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-800 aria-invalid:border-red-800";
const button =
  "min-h-12 !rounded-none px-4 py-3 font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-800 disabled:opacity-60";
const primary = button + " bg-[#141225] text-white hover:bg-[#362b55]";

export default function InquiryForm() {
  const router = useRouter();
  const { lang } = useSiteLanguage();
  const t = inquiryCopy[lang];
  const [seed, setSeed] = useState<Seed | null>(null);
  const [edits, setEdits] = useState<Partial<InquiryData>>({});
  const [review, setReview] = useState<InquiryData | null>(null);
  const [issue, setIssue] = useState<{ field: Field; reason: "invalidEmail" | "tooLong" | "oversized" } | null>(null);
  const [failure, setFailure] = useState<Failure | null>(null);
  const [status, setStatus] = useState<"idle" | "pending" | "sent">("idle");
  const heading = useRef<HTMLHeadingElement>(null);
  const feedback = useRef<HTMLParagraphElement>(null);
  const locked = useRef(false);
  const attempt = useRef<{ body: string; key: string } | null>(null);
  const active = useRef<AbortController | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => setSeed(readDraft()), 0);
    return () => {
      window.clearTimeout(timer);
      active.current?.abort();
      active.current = null;
    };
  }, []);

  useEffect(() => {
    if (failure) feedback.current?.focus();
  }, [failure]);

  function changeStep(next: InquiryData | null) {
    setFailure(null);
    setReview(next);
    window.requestAnimationFrame(() => heading.current?.focus());
  }

  function check(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!seed || locked.current) return;
    const form = event.currentTarget;
    const values = new FormData(form);
    const snapshot = {} as InquiryData;
    function reject(field: Field, reason: NonNullable<typeof issue>["reason"]) {
      setIssue({ field, reason });
      window.requestAnimationFrame(() => form.querySelector<HTMLElement>(`[name="${field}"]`)?.focus());
    }
    for (const field of fields) {
      const value = String(values.get(field) ?? "").trim();
      if (value.length > limits[field]) return reject(field, "tooLong");
      if (field === "email" && !validEmail(value)) return reject("email", "invalidEmail");
      snapshot[field] = field === "email" ? value.toLowerCase() : value;
    }
    if (new TextEncoder().encode(JSON.stringify(snapshot)).length > 20_000)
      return reject("message", "oversized");
    setIssue(null);
    setEdits(snapshot);
    changeStep(snapshot);
  }

  async function send() {
    if (locked.current || !review || !seed) return;
    locked.current = true;
    setFailure(null);
    setStatus("pending");
    const controller = new AbortController();
    active.current = controller;
    const timer = window.setTimeout(() => controller.abort(), 30_000);
    let error: Failure | null = null;
    try {
      // Keep the identity of this submission in memory across explicit retries.
      const body = JSON.stringify(review);
      if (attempt.current?.body !== body)
        attempt.current = { body, key: newSubmissionKey() };
      const response = await fetch("/api/inquiry", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Idempotency-Key": attempt.current.key },
        signal: controller.signal,
        redirect: "error",
        body,
      });
      if (response.status === 429) error = "limited";
      else if (response.status === 409) {
        error = "conflict";
        attempt.current = null;
      } else if (response.status === 503) error = "busy";
      else if (response.status === 413) error = "oversized";
      else if (response.status === 400) error = "invalid";
      else if (!response.ok || (await response.json())?.success !== true) error = "uncertain";
    } catch {
      error = "uncertain";
    } finally {
      window.clearTimeout(timer);
    }
    if (active.current !== controller) return;
    active.current = null;
    if (error) {
      setFailure(error);
      setStatus("idle");
      locked.current = false;
      return;
    }

    // A confirmed write stays final even if cleanup or navigation fails.
    setStatus("sent");
    attempt.current = null;
    setReview(null);
    setEdits({});
    setSeed({});
    try {
      if (seed.source === "comparison") clearComparison(seed.token ?? null);
      if (seed.source === "advisor") window.sessionStorage.removeItem(PROJECT_CONTEXT_STORAGE_KEY);
    } catch {
      // Storage may be unavailable.
    }
    router.replace("/inquiry/success");
  }

  if (!seed) return <div aria-busy="true" className="min-h-96" />;
  if (status === "sent") return (
    <div role="status" className="space-y-4 border border-stone-300 p-6">
      <p>{t.sent}</p>
      <Link className="underline" href="/inquiry/success">{t.receipt}</Link>
    </div>
  );

  const context = seed.context;
  const defaults: Partial<InquiryData> = {
    preferredLanguage: lang,
    productName: context?.product ?? "",
    modelNumber: context?.model ?? "",
    message: (["industry", "target", "integration", "requirement"] as const)
      .map((key) => context?.[key] ? t[key] + (lang === "en" ? ": " : "：") + context[key] : "")
      .filter(Boolean).join("\n"),
  };
  const pending = status === "pending";
  return (
    <section aria-labelledby="inquiry-step" className="min-w-0 space-y-6 border border-stone-300 bg-white p-4 text-[#141225] [overflow-wrap:anywhere] sm:p-8 lg:p-10">
      <h2 ref={heading} id="inquiry-step" tabIndex={-1} className="flex scroll-mt-32 items-center gap-4 border-b border-stone-300 pb-5 text-xl font-semibold">
        <span className="shrink-0 border-l-2 border-amber-600 pl-3 text-sm tracking-wider text-amber-900">
          {review ? "02" : "01"} / 02
        </span>
        {review ? t.review : t.edit}
      </h2>
      {review ? (
        <>
          <p className="text-sm leading-6 text-slate-700">{t.hint}</p>
          <dl className="grid gap-5 sm:grid-cols-2">
            {fields.map((name) => (
              <div key={name} className={name === "message" ? "col-span-full" : "min-w-0"}>
                <dt className="text-sm font-medium text-slate-600">{t.fields[name]}</dt>
                <dd className="mt-1 whitespace-pre-wrap">
                  {name === "preferredLanguage" ? languages[review[name] as keyof typeof languages]
                    : review[name] || <span className="text-slate-500">{t.empty}</span>}
                </dd>
              </div>
            ))}
          </dl>
          {failure && <p ref={feedback} tabIndex={-1} role="alert" className="scroll-mt-32 border-l-2 border-red-800 pl-3 text-red-900">{t[failure]}</p>}
          <div className="grid gap-3 border-t border-stone-300 pt-5 sm:grid-cols-2">
            <button type="button" disabled={pending} className={button + " border border-[#141225]"} onClick={() => changeStep(null)}>{t.back}</button>
            <button type="button" disabled={pending || failure === "oversized" || failure === "invalid"} className={primary} onClick={send}>
              <span aria-live="polite">{pending ? t.pending : failure && failure !== "oversized" && failure !== "invalid" ? t.retry : t.submit}</span>
            </button>
          </div>
        </>
      ) : (
        <form method="post" noValidate onSubmit={check} className="space-y-6">
          {seed.source && (
            <p role="status" className="border-l-2 border-amber-700 bg-amber-50 p-4 text-sm leading-6 text-amber-950">
              {context ? <>{t.sources[seed.source]} · {t.draft}</>
                : <>{t.missing} <Link className="underline" href="/products">{t.catalog}</Link></>}
            </p>
          )}
          <div className="grid gap-5 sm:grid-cols-2">
            {fields.map((name) => {
              const invalid = issue?.field === name;
              const props = {
                id: "inquiry-" + name,
                name,
                className: control,
                value: edits[name] ?? defaults[name] ?? "",
                "aria-invalid": invalid,
                "aria-describedby": invalid ? "inquiry-error" : undefined,
                onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
                  setEdits({ ...edits, [name]: event.target.value });
                  if (invalid) setIssue(null);
                },
              };
              return (
                <div key={name} className={name === "message" ? "col-span-full" : "min-w-0"}>
                  <label htmlFor={props.id} className="mb-2 block text-sm font-medium">{t.fields[name]}</label>
                  {name === "message" ? (
                    <textarea {...props} rows={7} placeholder={t.detailPh} />
                  ) : name === "preferredLanguage" ? (
                    <select {...props}>
                      {Object.entries(languages).map(([code, label]) => <option key={code} value={code} lang={code}>{label}</option>)}
                    </select>
                  ) : (
                    <input {...props} type={name === "email" ? "email" : "text"} required={name === "email"} />
                  )}
                  {invalid && (
                    <p role="alert" id="inquiry-error" className="mt-2 text-sm text-red-900">
                      {issue.reason === "tooLong" ? t.tooLong + limits[name] + t.unit : t[issue.reason]}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
          <button type="submit" className={primary + " w-full"}>{t.next}</button>
        </form>
      )}
    </section>
  );
}
