"use client";

import InquiryForm from "@/components/InquiryForm";
import XingyueyangSiteLayout from "@/components/XingyueyangSiteLayout";
import {
  SiteLanguageProvider,
  useSiteLanguage,
} from "@/components/site/SiteLanguageProvider";

function InquiryInner() {
  const { lang, setLang } = useSiteLanguage();

  const text = {
    zh: {
      info: "现场信息",
      items: ["应用行业", "检测对象", "设备型号", "现场条件"],
      kicker: "PROJECT CONSULTATION",
      title: "提交技术与项目需求",
      lead: "请提供应用行业、检测对象、设备需求、项目规模及现场条件等信息，我们将据此进行产品与技术方案沟通。",
      side: "更完整的现场信息，有助于更准确地进行方案判断。",
    },

    ja: {
      info: "現場情報",
      items: ["対象業界", "測定対象", "装置の型番", "現場条件"],
      kicker: "PROJECT CONSULTATION",
      title: "技術・プロジェクトのご相談",
      lead: "対象業界、測定対象、必要な装置、プロジェクト規模、現場条件などをご記入ください。",
      side: "現場情報が具体的であるほど、より適切な技術提案につながります。",
    },

    en: {
      info: "Site information",
      items: ["Industry", "Measurement target", "Equipment model", "Site conditions"],
      kicker: "PROJECT CONSULTATION",
      title: "Submit a technical or project request",
      lead: "Please provide the application industry, measurement target, equipment requirements, project scale and site conditions where possible.",
      side: "More complete site information helps us evaluate the appropriate technical approach.",
    },
  }[lang];

  return (
    <main lang={lang}>
      <section className="relative overflow-hidden bg-[#141225] text-white">
        <span aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[#141225]/70" />

        <div className="relative mx-auto max-w-7xl px-5 py-10 lg:px-8 lg:py-16">
          <div className="mb-8 flex flex-wrap gap-px">
            {(["zh", "ja", "en"] as const).map((code) => (
              <button
                key={code}
                type="button"
                lang={code}
                aria-pressed={lang === code}
                onClick={() => setLang(code)}
                className="min-h-11 !rounded-none border border-white/30 px-4 text-sm aria-pressed:bg-amber-300 aria-pressed:text-slate-950 focus-visible:outline-2 focus-visible:outline-offset-2"
              >
                {{ zh: "中文", ja: "日本語", en: "English" }[code]}
              </button>
            ))}
          </div>
          <p className="text-[10px] font-bold tracking-[.22em] text-amber-400">
            {text.kicker}
          </p>

          <h1 className="mt-5 max-w-4xl text-4xl font-semibold tracking-[-.045em] sm:text-5xl lg:text-6xl">
            {text.title}
          </h1>

          <p className="mt-6 max-w-2xl text-sm leading-7 text-slate-400 sm:text-base">
            {text.lead}
          </p>
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl grid-cols-1 gap-6 px-5 py-8 lg:grid-cols-[minmax(0,.72fr)_minmax(0,1.28fr)] lg:items-start lg:px-8 lg:py-20">
        <InquiryForm />
        <aside className="lg:order-first border border-stone-300 bg-white !rounded-none p-7 lg:sticky lg:top-28 lg:p-9">
          <p className="text-[10px] font-bold tracking-[.18em] text-amber-800">
            {text.info}
          </p>

          <h2 className="mt-5 text-2xl font-semibold tracking-[-.03em]">
            {text.side}
          </h2>

          <ol className="mt-8 space-y-5 text-sm leading-6 text-slate-600">
            {text.items.map((item, index) => (
              <li key={item}>0{index + 1} · {item}</li>
            ))}
          </ol>
        </aside>
      </section>
    </main>
  );
}

export default function InquiryPage() {
  return (
    <SiteLanguageProvider>
      <XingyueyangSiteLayout>
        <InquiryInner />
      </XingyueyangSiteLayout>
    </SiteLanguageProvider>
  );
}
