"use client";

import Link from "next/link";
import { SiteLanguageProvider, useSiteLanguage } from "@/components/site/SiteLanguageProvider";

function Receipt() {
  const { lang } = useSiteLanguage();
  const t = {
    zh: {
      title: "已收到您的咨询",
      detail: "感谢您提交项目需求。技术团队将根据您提供的检测对象与现场条件评估需求，并通过您留下的联系方式与您沟通。",
      home: "返回首页",
      next: "填写新咨询",
    },
    ja: {
      title: "お問い合わせを受け付けました",
      detail: "測定対象や現場条件をもとに技術チームが内容を確認し、ご記入の連絡先にご連絡します。",
      home: "ホームへ",
      next: "新しいお問い合わせ",
    },
    en: {
      title: "We received your inquiry",
      detail: "Our technical team will review your requirements and site conditions and follow up using the contact details you provided.",
      home: "Back to home",
      next: "Start a new inquiry",
    },
  }[lang];

  return (
    <main lang={lang} className="flex min-h-screen items-center justify-center bg-[#141225] px-5 py-16">
      <div className="w-full max-w-2xl border-t-2 border-amber-400 bg-white p-6 md:p-10">
        <p className="text-xs font-semibold tracking-widest text-amber-800">UNIVERSE TECH · 星玥阳</p>
        <h1 className="mt-6 text-3xl font-semibold tracking-tight text-slate-950">{t.title}</h1>
        <p className="mt-4 leading-8 text-slate-700">{t.detail}</p>
        <div className="mt-8 flex flex-wrap gap-4">
          <Link href="/" className="!rounded-none bg-[#141225] px-6 py-3 text-white">{t.home}</Link>
          <Link href="/inquiry" className="!rounded-none border border-slate-400 px-6 py-3 text-slate-800">{t.next}</Link>
        </div>
      </div>
    </main>
  );
}

export default function InquirySuccessPage() {
  return (
    <SiteLanguageProvider>
      <Receipt />
    </SiteLanguageProvider>
  );
}
