"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import dynamic from "next/dynamic";
import type { ActiveEnvId } from "./core/RenderDirector";
import type { CadModeV3 } from "./environments/ArmillaryEnv";
import { resolveV3Image } from "@/lib/oriental-v3/safe-image";

const RenderDirector = dynamic(() => import("./core/RenderDirector"), {
  ssr: false,
  loading: () => null,
});

const FloatingAI = dynamic(() => import("../FloatingAI"), {
  ssr: false,
  loading: () => null,
});

interface CatalogItem {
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

const NAV_ITEMS = [
  { code: "01", label: "产品中心", href: "/products" },
  { code: "02", label: "行业方案", href: "/solutions" },
  { code: "03", label: "工程案例", href: "/cases" },
  { code: "04", label: "智慧工厂", href: "/smart-factory", prefetch: false },
  { code: "05", label: "关于我们", href: "/about" },
  { code: "06", label: "联系我们", href: "/contact" },
];

const PRODUCT_FALLBACKS: Record<string, string> = {
  "NC-300": "/photography/coal/nc300-coal-conveyor.webp",
  "NC-500": "/photography/pipeline/nc500-pulverized-pipe.webp",
  "NC-700": "/photography/lubrication/nc700-oil-bearing.webp",
};

const DEFAULT_PRODUCTS: CatalogItem[] = [
  {
    model: "NC-300",
    name: "入炉煤煤质在线监测系统",
    summary: "面向火电输煤系统，实时感知燃料品质波动。",
  },
  {
    model: "NC-500",
    name: "风粉在线监测系统",
    summary: "追踪一次风管煤粉颗粒运动与风煤配比状态。",
  },
  {
    model: "NC-700",
    name: "润滑油在线监测系统",
    summary: "连续监测旋转机械润滑油液品质与磨损特征。",
  },
];

function unwrapArray<T>(payload: unknown): T[] {
  if (Array.isArray(payload)) return payload as T[];
  if (payload && typeof payload === "object") {
    const rec = payload as Record<string, unknown>;
    if (Array.isArray(rec.data)) return rec.data as T[];
    if (Array.isArray(rec.items)) return rec.items as T[];
    if (Array.isArray(rec.products)) return rec.products as T[];
  }
  return [];
}

export default function OrientalExperienceV3() {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const openingBgRef = useRef<HTMLDivElement | null>(null);

  const activeEnvRef = useRef<ActiveEnvId>("armillary");
  const localProgressRef = useRef(0);
  const explodeRef = useRef(0);
  const cadModeRef = useRef<CadModeV3>("solid");
  const camProgressRef = useRef(0.32);

  const [isDarkNav, setIsDarkNav] = useState(false);
  const [scrollPct, setScrollPct] = useState(0);
  const [cadMode, setCadMode] = useState<CadModeV3>("solid");
  const [camHud, setCamHud] = useState({
    x: -110,
    y: -70,
    z: 14,
    operation: "G01 ROUGHING",
  });
  const [products, setProducts] = useState<CatalogItem[]>([]);

  useEffect(() => {
    let alive = true;
    fetch("/api/products?featured=1")
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => {
        if (!alive) return;
        setProducts(unwrapArray<CatalogItem>(data).slice(0, 6));
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  // Native passive scroll listener driving both 2.5D parallax & single 3D env slot
  useEffect(() => {
    let lastSync = 0;
    const onScroll = () => {
      const el = trackRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const total = Math.max(1, el.offsetHeight - window.innerHeight);
      const y = Math.max(0, Math.min(total, -rect.top));
      const p = y / total;

      // Subtle 2.5D parallax on the static Jiangnan opening panorama (0.05 factor)
      if (openingBgRef.current && p < 0.25) {
        openingBgRef.current.style.transform = `translate3d(0, ${(p * 90).toFixed(1)}px, 0)`;
      }

      // Mount only ONE active Three.js environment at a time (true disposal on switch)
      if (p < 0.34) {
        activeEnvRef.current = "armillary";
        localProgressRef.current = p / 0.34;
        explodeRef.current = p > 0.14 ? Math.min(1, (p - 0.14) / 0.16) : 0;
      } else if (p < 0.54) {
        activeEnvRef.current = "cam";
        const camLocal = (p - 0.34) / 0.2;
        localProgressRef.current = camLocal;
        camProgressRef.current = Math.max(0, Math.min(1, camLocal));
      } else if (p < 0.72) {
        // Energy industrial dusk chapter is 100% rich photography + CSS (0 GPU WebGL!)
        activeEnvRef.current = "none";
      } else if (p < 0.9) {
        activeEnvRef.current = "cosmic";
        localProgressRef.current = (p - 0.72) / 0.18;
      } else {
        activeEnvRef.current = "none";
      }

      const now = performance.now();
      if (now - lastSync > 60) {
        lastSync = now;
        setScrollPct(Math.round(p * 100));
        setIsDarkNav(p >= 0.52 && p < 0.9);
      }
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const handleCamTelemetry = useCallback(
    (d: { x: number; y: number; z: number; operation: string }) => setCamHud(d),
    []
  );

  const changeCadMode = (m: CadModeV3) => {
    cadModeRef.current = m;
    setCadMode(m);
  };

  const catalogList = products.length > 0 ? products : DEFAULT_PRODUCTS;

  return (
    <div className="v3-root relative min-h-screen">
      {/* Adaptive Architectural Navigation Bar */}
      <header
        className={`fixed left-0 right-0 top-0 z-[100] border-b transition-colors duration-300 ${
          isDarkNav
            ? "border-[#E4E6EA]/15 bg-[#08090C]/88 text-[#FAFAF7]"
            : "border-[#151515]/15 bg-[#F3F0E8]/90 text-[#151515]"
        } backdrop-blur-sm`}
      >
        <div className="h-[2px] w-full bg-transparent">
          <div
            className="h-full transition-[width] duration-75"
            style={{
              width: `${scrollPct}%`,
              backgroundColor: isDarkNav ? "#AF8AFF" : "#B73528",
            }}
          />
        </div>
        <div className="mx-auto flex h-[62px] max-w-[1440px] items-center justify-between px-4 sm:px-8">
          <Link href="/" className="flex items-center gap-3">
            <Image
              src="/xingyueyang-logo.png"
              alt="江苏星玥阳科技有限公司"
              width={34}
              height={34}
              className="h-8 w-8 object-contain"
              priority
            />
            <div className="border-l border-current/20 pl-3 leading-tight">
              <div className="text-[14px] font-semibold tracking-[0.04em]">
                江苏星玥阳科技有限公司
              </div>
              <div className="v3-mono text-[10px] tracking-[0.22em] opacity-65">
                UNIVERSE TECH
              </div>
            </div>
          </Link>

          <nav className="hidden items-center lg:flex">
            {NAV_ITEMS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                prefetch={item.prefetch}
                className="flex h-[62px] items-center gap-1.5 border-l border-current/10 px-5 text-[13px] tracking-[0.05em] transition-colors hover:bg-current/5"
              >
                <span
                  className="v3-mono text-[10px]"
                  style={{ color: isDarkNav ? "#AF8AFF" : "#B73528" }}
                >
                  {item.code}
                </span>
                {item.label}
              </Link>
            ))}
          </nav>
        </div>
      </header>

      {/* Single Centralized WebGL RenderDirector (On-Demand Dirty Rendering) */}
      <RenderDirector
        activeEnvRef={activeEnvRef}
        localProgressRef={localProgressRef}
        explodeRef={explodeRef}
        cadModeRef={cadModeRef}
        camProgressRef={camProgressRef}
        onCamTelemetry={handleCamTelemetry}
      />

      {/* Cinematic 2.5D Scroll Narrative */}
      <div ref={trackRef} className="relative z-20 pt-[64px]">
        {/* 01. OPENING — Jiangnan Mountains + Future Industrial Civilization Panorama */}
        <section className="relative flex min-h-[calc(100vh-64px)] items-center overflow-hidden">
          <div
            ref={openingBgRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-0"
          >
            <Image
              src="/environments/opening/jiangnan-industry-panorama.webp"
              alt=""
              fill
              priority
              sizes="100vw"
              className="object-cover object-bottom"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#F3F0E8]/90 via-[#F3F0E8]/35 to-transparent" />
          </div>

          <div className="relative z-10 mx-auto grid w-full max-w-[1440px] px-4 py-16 sm:px-8 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <div className="v3-mono flex items-center gap-3 text-[11px] tracking-[0.22em] text-[#6B7075]">
                <span className="text-[#B73528]">01</span>
                <span>/</span>
                <span>FUTURE ORIENTAL INDUSTRIAL CIVILIZATION</span>
              </div>

              <div className="mt-6 flex items-start gap-4">
                <h1 className="v3-serif text-[clamp(3.2rem,6.4vw,6rem)] font-medium leading-[1.06] tracking-[0.04em] text-[#151515]">
                  以光为尺
                  <br />
                  洞见万物
                </h1>
                <span className="v3-seal mt-2 shrink-0">星</span>
              </div>

              <p className="mt-6 max-w-md border-l-2 border-[#B73528] pl-4 text-[16px] leading-relaxed text-[#151515]">
                科学仪器与智能工业在线监测系统
              </p>

              <div className="mt-10 flex flex-wrap gap-3">
                <Link href="/products" className="v3-btn-primary">
                  探索产品 ↗
                </Link>
                <a href="#v3-lab" className="v3-btn-secondary">
                  进入工程实验室 ↓
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* 02. MECHANICAL DECONSTRUCTION — Precision Engineering Laboratory Environment */}
        <section
          id="v3-lab"
          className="relative flex min-h-screen flex-col justify-between overflow-hidden border-t border-[#151515]/15 py-20"
        >
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0">
            <Image
              src="/environments/engineering/precision-laboratory.webp"
              alt=""
              fill
              sizes="100vw"
              className="object-cover"
            />
            <div className="v3-cad-grid-light absolute inset-0 bg-[#FAFAF7]/55" />
          </div>

          <div className="relative z-10 mx-auto w-full max-w-[1440px] px-4 sm:px-8">
            <div className="max-w-lg border border-[#151515]/15 bg-[#FAFAF7]/90 p-6">
              <div className="v3-mono text-[11px] tracking-[0.2em] text-[#B73528]">
                02 / PRECISION ENGINEERING LABORATORY
              </div>
              <h2 className="v3-serif mt-3 text-[clamp(1.85rem,3.6vw,3.1rem)] font-medium">
                造物 · 机械解构
              </h2>
              <p className="mt-3 text-[14px] leading-relaxed text-[#6B7075]">
                将江南远山背景无缝过渡至精密光学实验室，以 InstancedMesh 与真实 CAD 轮廓线呈现镜组、轴承锁紧件与光路装配关系。
              </p>
            </div>
          </div>

          <div className="relative z-10 mx-auto w-full max-w-[1440px] px-4 sm:px-8">
            <div className="flex flex-wrap items-center gap-2 border border-[#151515]/20 bg-[#FAFAF7]/95 p-3">
              {(
                [
                  ["solid", "实体显示"],
                  ["translucent", "半透明装配"],
                  ["cad", "CAD 轮廓线"],
                  ["section", "剖面视图"],
                ] as const
              ).map(([m, label]) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => changeCadMode(m)}
                  className={`v3-mono border px-3 py-1.5 text-[11px] tracking-[0.08em] ${
                    cadMode === m
                      ? "border-[#151515] bg-[#151515] text-[#FAFAF7]"
                      : "border-[#151515]/20 text-[#151515] hover:border-[#151515]"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* 03. CAM HEIGHTFIELD MANUFACTURING — Reversible Localized Material Removal */}
        <section className="relative flex min-h-screen flex-col justify-between border-t border-[#151515]/15 bg-[#ECE9E0]/75 py-20">
          <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-8">
            <div className="max-w-lg border border-[#151515]/15 bg-[#FAFAF7]/92 p-6">
              <div className="v3-mono text-[11px] tracking-[0.2em] text-[#7952D6]">
                03 / HEIGHTFIELD CNC MATERIAL REMOVAL
              </div>
              <h2 className="v3-serif mt-3 text-[clamp(1.85rem,3.6vw,3.1rem)] font-medium">
                精工 · 数字制造
              </h2>
              <p className="mt-3 text-[14px] leading-relaxed text-[#6B7075]">
                随滚动进度可逆计算高度场毛坯局部切削状态，精确同步立铣刀路径与实时坐标。
              </p>
            </div>
          </div>

          <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-8">
            <div className="v3-mono grid grid-cols-2 gap-4 border border-[#151515]/20 bg-[#FAFAF7]/95 p-4 text-[11px] sm:grid-cols-4">
              <div>
                <div className="text-[#6B7075]">OPERATION</div>
                <div className="mt-0.5 font-semibold text-[#7952D6]">{camHud.operation}</div>
              </div>
              <div className="border-l border-[#151515]/15 pl-3">
                <div className="text-[#6B7075]">TOOL X / Y / Z</div>
                <div className="mt-0.5">{camHud.x} / {camHud.y} / {camHud.z}</div>
              </div>
              <div className="border-l border-[#151515]/15 pl-3">
                <div className="text-[#6B7075]">METHOD</div>
                <div className="mt-0.5">HEIGHTFIELD 28×20</div>
              </div>
              <div className="border-l border-[#151515]/15 pl-3">
                <div className="text-[#6B7075]">GPU BUDGET</div>
                <div className="mt-0.5 text-[#A78051]">SINGLE ACTIVE ENV</div>
              </div>
            </div>
          </div>
        </section>

        {/* 04. ENERGY INDUSTRIAL DUSK — Zero WebGL Cost, Pure Cinema Photography */}
        <section className="relative overflow-hidden border-t border-[#E4E6EA]/15 bg-[#0B0C10] py-28 text-[#FAFAF7]">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 opacity-65">
            <Image
              src="/environments/energy/industrial-dusk.webp"
              alt=""
              fill
              sizes="100vw"
              className="object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-[#0B0C10]/70 via-[#0B0C10]/45 to-[#050609]" />
          </div>

          <div className="relative z-10 mx-auto max-w-[1440px] px-4 sm:px-8">
            <div className="v3-mono text-[11px] tracking-[0.22em] text-[#ED9F45]">
              04 / INDUSTRIAL DUSK · ZERO-WEBGL PHOTOGRAPHIC LAYER
            </div>
            <h2 className="v3-serif mt-4 text-[clamp(2rem,4.5vw,4rem)] font-medium">
              感知工业运行的每一次变化。
            </h2>
            <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-[#C4C7CE]">
              在重型工业黄昏场景中主动释放上一阶段三维显存，将 GPU 预算留给真正需要交互的光学与宇宙章节。
            </p>
          </div>
        </section>

        {/* 05. COSMIC ENVIRONMENT — Pre-rendered Deep Space Panorama + Lightweight Planet */}
        <section className="relative flex min-h-screen items-center overflow-hidden border-t border-[#E4E6EA]/15 bg-[#050609] py-28 text-[#FAFAF7]">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0">
            <Image
              src="/environments/cosmic/deep-space.webp"
              alt=""
              fill
              sizes="100vw"
              className="object-cover opacity-90"
            />
          </div>

          <div className="relative z-10 mx-auto max-w-[1440px] px-4 text-center sm:px-8">
            <div className="v3-mono text-[12px] tracking-[0.28em] text-[#ED9F45]">
              05 / DEEP SPACE &amp; ARMILLARY ORBITS
            </div>
            <h2 className="v3-serif mt-5 text-[clamp(2.5rem,6vw,5rem)] font-medium tracking-[0.12em]">
              观微知著 · 测量万物
            </h2>
            <div className="v3-mono mt-3 text-sm tracking-[0.4em] text-[#AF8AFF]">
              UNIVERSE TECH
            </div>
          </div>
        </section>

        {/* 06. ENGINEERING PRODUCT DIRECTORY */}
        <section className="border-t border-[#151515]/15 bg-[#F3F0E8] py-20 text-[#151515]">
          <div className="mx-auto max-w-[1440px] px-4 sm:px-8">
            <div className="flex flex-wrap items-end justify-between gap-4 pb-8">
              <div>
                <div className="v3-mono text-[11px] tracking-[0.2em] text-[#B73528]">
                  TECHNICAL DIRECTORY
                </div>
                <h2 className="v3-serif mt-2 text-[clamp(2rem,4vw,3.25rem)] font-medium">
                  核心科学仪器与在线监测系统
                </h2>
              </div>
              <Link href="/products" className="v3-btn-secondary">
                查看全部产品 ↗
              </Link>
            </div>

            <div className="border-t border-[#151515]/20">
              {catalogList.map((item, idx) => {
                const model =
                  item.model ||
                  item.name?.match(/NC-\d+/i)?.[0]?.toUpperCase() ||
                  `SYS-0${idx + 1}`;
                const fallback =
                  PRODUCT_FALLBACKS[model] ||
                  "/photography/energy/thermal-power-field.webp";
                const imgSrc = resolveV3Image(
                  item.cover_url || item.image_url,
                  fallback
                );
                return (
                  <Link
                    key={String(item.id ?? item.slug ?? idx)}
                    href={item.slug ? `/products/${item.slug}` : "/products"}
                    className="group grid gap-6 border-b border-[#151515]/15 py-7 transition-colors hover:bg-[#FAFAF7] lg:grid-cols-12 lg:items-center lg:px-4"
                  >
                    <div className="v3-mono text-4xl font-semibold text-[#151515] group-hover:text-[#B73528] lg:col-span-3">
                      {model}
                    </div>
                    <div className="lg:col-span-5">
                      <div className="text-[19px] font-medium">
                        {item.name || item.title}
                      </div>
                      <p className="mt-1.5 line-clamp-2 text-[14px] text-[#6B7075]">
                        {item.summary || item.description}
                      </p>
                    </div>
                    <div className="flex items-center justify-between gap-4 lg:col-span-4 lg:justify-end">
                      <div className="v3-chamfer relative h-[96px] w-[184px] overflow-hidden bg-[#101115]">
                        <Image
                          src={imgSrc}
                          alt={item.name || model}
                          fill
                          sizes="184px"
                          className="object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      </div>
                      <span className="v3-mono inline-flex h-10 w-10 items-center justify-center border border-[#151515]/25 text-base group-hover:bg-[#151515] group-hover:text-[#FAFAF7]">
                        ↗
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>

        {/* FOOTER */}
        <footer className="border-t border-[#E4E6EA]/15 bg-[#0B0C10] py-12 text-[#A8A9A5]">
          <div className="mx-auto flex max-w-[1440px] flex-col justify-between gap-6 px-4 sm:px-8 md:flex-row md:items-end">
            <div>
              <div className="v3-serif text-xl text-[#FAFAF7]">
                江苏星玥阳科技有限公司
              </div>
              <div className="v3-mono mt-1 text-[11px] tracking-[0.22em] text-[#A78051]">
                UNIVERSE TECH · V3.0 ENVIRONMENTAL ARCHITECTURE
              </div>
            </div>
            <div className="v3-mono flex flex-wrap gap-6 text-[12px]">
              <Link href="/about" className="hover:text-[#FAFAF7]">关于我们</Link>
              <Link href="/products" className="hover:text-[#FAFAF7]">产品中心</Link>
              <Link href="/solutions" className="hover:text-[#FAFAF7]">行业方案</Link>
              <Link href="/cases" className="hover:text-[#FAFAF7]">工程案例</Link>
              <Link href="/smart-factory" prefetch={false} className="hover:text-[#FAFAF7]">智慧工厂</Link>
              <Link href="/contact" className="hover:text-[#FAFAF7]">联系我们</Link>
            </div>
          </div>
        </footer>
      </div>

      <FloatingAI />
    </div>
  );
}
