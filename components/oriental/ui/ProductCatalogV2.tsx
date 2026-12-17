"use client";

import Link from "next/link";
import Image from "next/image";
import { resolveSafeImageUrl } from "@/lib/oriental/safe-image";

export interface CatalogProductV2 {
  id?: string | number;
  slug?: string;
  model?: string;
  name?: string;
  title?: string;
  summary?: string;
  description?: string;
  cover_url?: string;
  image_url?: string;
}

const THEMES: Record<
  string,
  { fallbackPhoto: string; accent: string; tag: string }
> = {
  "NC-300": {
    fallbackPhoto: "/photography/coal/nc300-coal-conveyor.webp",
    accent: "#ED9F45",
    tag: "COAL QUALITY / AMBER-CHARCOAL",
  },
  "NC-500": {
    fallbackPhoto: "/photography/pipeline/nc500-pulverized-pipe.webp",
    accent: "#7952D6",
    tag: "AIR-POWDER FLOW / VIOLET-SILVER",
  },
  "NC-700": {
    fallbackPhoto: "/photography/lubrication/nc700-oil-bearing.webp",
    accent: "#B07846",
    tag: "LUBRICATION / AMBER-GOLD",
  },
};

const FALLBACK_LIST: CatalogProductV2[] = [
  {
    model: "NC-300",
    name: "入炉煤煤质在线监测系统",
    summary: "面向能源与电力行业的在线光谱监测系统，实时感知入炉煤品质与运行变化。",
  },
  {
    model: "NC-500",
    name: "风粉在线监测系统",
    summary: "针对一次风管煤粉输送状态进行连续在线监测，为锅炉精细化配风提供依据。",
  },
  {
    model: "NC-700",
    name: "润滑油在线监测系统",
    summary: "面向大型工业旋转机械与发电设备，持续监测润滑油品质与健康状态。",
  },
];

export default function ProductCatalogV2({
  products,
}: {
  products: CatalogProductV2[];
}) {
  const list = products.length > 0 ? products : FALLBACK_LIST;

  return (
    <section
      id="product-catalog"
      className="relative z-10 border-t border-[#151515]/15 bg-[#F3F0E8] py-20 text-[#151515] lg:py-28"
    >
      <div className="mx-auto max-w-[1440px] px-4 sm:px-8">
        <div className="flex flex-wrap items-end justify-between gap-6 pb-10">
          <div>
            <div className="oi-font-mono flex items-center gap-3 text-[12px] tracking-[0.2em] text-[#72767A]">
              <span className="text-[#B73528]">TECHNICAL DIRECTORY</span>
              <span>/</span>
              <span>CORE INSTRUMENTATION</span>
            </div>
            <h2 className="oi-font-serif mt-4 text-[clamp(2rem,4vw,3.5rem)] font-medium leading-[1.12]">
              核心科学仪器与在线监测目录
            </h2>
          </div>

          <Link href="/products" className="oi-btn-secondary">
            进入完整产品中心 ↗
          </Link>
        </div>

        <div className="border-t border-[#151515]/20">
          {list.map((item, idx) => {
            const matchedModel =
              item.model ||
              item.name?.match(/NC-\d+/i)?.[0]?.toUpperCase() ||
              `SYS-0${idx + 1}`;
            const theme = THEMES[matchedModel] ?? {
              fallbackPhoto: "/photography/energy/thermal-power-field.webp",
              accent: "#B73528",
              tag: "INDUSTRIAL INSTRUMENTATION",
            };
            const displayName = item.name || item.title || "工业在线监测系统";
            const displayDesc =
              item.summary ||
              item.description ||
              "工业级在线光谱监测与智能检测解决方案。";
            const href = item.slug ? `/products/${item.slug}` : "/products";
            const rawImg = item.cover_url || item.image_url;
            const resolvedImg = resolveSafeImageUrl(rawImg, theme.fallbackPhoto);
            const isConceptFallback = resolvedImg === theme.fallbackPhoto;

            return (
              <Link
                key={String(item.id ?? item.slug ?? idx)}
                href={href}
                className="oi-catalog-row group grid gap-6 py-8 lg:grid-cols-12 lg:items-center lg:px-4"
              >
                <div className="lg:col-span-3">
                  <div className="oi-font-mono text-[10px] tracking-[0.18em] text-[#72767A]">
                    {theme.tag}
                  </div>
                  <div
                    className="oi-font-mono mt-1 text-[clamp(2.25rem,3.6vw,3.75rem)] font-semibold leading-none tracking-tight text-[#151515] transition-colors group-hover:text-[#B73528]"
                  >
                    {matchedModel}
                  </div>
                </div>

                <div className="lg:col-span-5">
                  <h3 className="text-[20px] font-medium text-[#151515]">
                    {displayName}
                  </h3>
                  <p className="mt-2 line-clamp-2 text-[14px] leading-relaxed text-[#72767A]">
                    {displayDesc}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-4 lg:col-span-4 lg:justify-end">
                  <div className="oi-chamfer relative h-[108px] w-[210px] overflow-hidden border border-[#151515]/15 bg-[#101115]">
                    <Image
                      src={resolvedImg}
                      alt={displayName}
                      fill
                      sizes="210px"
                      className="object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    {isConceptFallback && (
                      <span className="oi-font-mono absolute bottom-1.5 left-1.5 bg-[#08090C]/75 px-1.5 py-0.5 text-[9px] tracking-[0.12em] text-[#E4E6EA]">
                        CONCEPT
                      </span>
                    )}
                  </div>

                  <span className="oi-font-mono inline-flex h-11 w-11 shrink-0 items-center justify-center border border-[#151515]/25 text-lg text-[#151515] transition-colors group-hover:border-[#151515] group-hover:bg-[#151515] group-hover:text-[#FAFAF7]">
                    ↗
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
