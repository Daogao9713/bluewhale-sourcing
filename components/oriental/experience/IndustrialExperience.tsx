"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import dynamic from "next/dynamic";
import { getActiveScene, SCENE_SEGMENTS } from "./ScrollTimeline";
import type { CadDisplayMode } from "../scenes/ArmillaryAssembly";
import AdaptiveOrientalHeader from "../ui/AdaptiveOrientalHeader";
import EnergyFieldOverlay from "../ui/EnergyFieldOverlay";
import SpectroscopyOverlay from "../ui/SpectroscopyOverlay";
import ProductCatalogV2, { type CatalogProductV2 } from "../ui/ProductCatalogV2";

const ExperienceCanvas = dynamic(() => import("./ExperienceCanvas"), {
  ssr: false,
  loading: () => null,
});

const FloatingAI = dynamic(() => import("../../FloatingAI"), {
  ssr: false,
  loading: () => null,
});

interface CaseItem {
  id?: string | number;
  slug?: string;
  title?: string;
  industry?: string;
  summary?: string;
}

interface NewsItem {
  id?: string | number;
  slug?: string;
  title?: string;
  published_at?: string;
  created_at?: string;
  summary?: string;
}

function unwrapArray<T>(payload: unknown): T[] {
  if (Array.isArray(payload)) return payload as T[];
  if (payload && typeof payload === "object") {
    const rec = payload as Record<string, unknown>;
    if (Array.isArray(rec.data)) return rec.data as T[];
    if (Array.isArray(rec.items)) return rec.items as T[];
    if (Array.isArray(rec.products)) return rec.products as T[];
    if (Array.isArray(rec.cases)) return rec.cases as T[];
    if (Array.isArray(rec.news)) return rec.news as T[];
  }
  return [];
}

export default function IndustrialExperience() {
  const experienceRef = useRef<HTMLDivElement | null>(null);
  const scrollProgressRef = useRef(0);
  const cadModeRef = useRef<CadDisplayMode>("solid");
  const manualExplodeRef = useRef<number | null>(null);
  const camPlayingRef = useRef(true);

  const [uiScroll, setUiScroll] = useState(0);
  const [activeScene, setActiveScene] = useState(SCENE_SEGMENTS[0]);
  const [cadMode, setCadMode] = useState<CadDisplayMode>("solid");
  const [manualExplode, setManualExplode] = useState<boolean>(false);
  const [camPlaying, setCamPlaying] = useState(true);
  const [camTelemetry, setCamTelemetry] = useState({
    x: -130.0,
    y: -90.0,
    z: 55.0,
    operation: "G01 ROUGHING",
  });

  const [products, setProducts] = useState<CatalogProductV2[]>([]);
  const [cases, setCases] = useState<CaseItem[]>([]);
  const [news, setNews] = useState<NewsItem[]>([]);

  // Fetch live business data without blocking first paint
  useEffect(() => {
    let alive = true;
    Promise.all([
      fetch("/api/products?featured=1").then((r) => (r.ok ? r.json() : [])).catch(() => []),
      fetch("/api/cases").then((r) => (r.ok ? r.json() : [])).catch(() => []),
      fetch("/api/news").then((r) => (r.ok ? r.json() : [])).catch(() => []),
    ]).then(([p, c, n]) => {
      if (!alive) return;
      setProducts(unwrapArray<CatalogProductV2>(p).slice(0, 6));
      setCases(unwrapArray<CaseItem>(c).slice(0, 3));
      setNews(unwrapArray<NewsItem>(n).slice(0, 3));
    });
    return () => {
      alive = false;
    };
  }, []);

  // Unified native scroll listener (zero scroll hijacking, throttled React header sync)
  useEffect(() => {
    let lastUiSync = 0;
    const onScroll = () => {
      const el = experienceRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const maxScroll = Math.max(1, el.offsetHeight - window.innerHeight);
      const current = Math.max(0, Math.min(maxScroll, -rect.top));
      const progress = current / maxScroll;
      scrollProgressRef.current = progress;

      const now = performance.now();
      if (now - lastUiSync > 60) {
        lastUiSync = now;
        setUiScroll(progress);
        const { segment } = getActiveScene(progress);
        setActiveScene((prev) => (prev.id === segment.id ? prev : segment));
      }
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  const handleCadMode = (mode: CadDisplayMode) => {
    cadModeRef.current = mode;
    setCadMode(mode);
  };

  const toggleExplode = () => {
    const next = !manualExplode;
    setManualExplode(next);
    manualExplodeRef.current = next ? 1 : null;
  };

  const toggleCamPlay = () => {
    const next = !camPlaying;
    setCamPlaying(next);
    camPlayingRef.current = next;
  };

  const handleCamTelemetry = useCallback(
    (data: { x: number; y: number; z: number; operation: string }) => {
      setCamTelemetry(data);
    },
    []
  );

  return (
    <div className="oi-root relative min-h-screen">
      {/* Persistent Single WebGL Canvas behind all 7 scenes */}
      <ExperienceCanvas
        scrollProgressRef={scrollProgressRef}
        cadModeRef={cadModeRef}
        manualExplodeRef={manualExplodeRef}
        camPlayingRef={camPlayingRef}
        onCamTelemetry={handleCamTelemetry}
      />

      {/* Adaptive Light/Dark Architectural Header */}
      <AdaptiveOrientalHeader
        theme={activeScene.theme}
        scrollProgress={uiScroll}
        sceneCode={activeScene.code}
        sceneLabel={activeScene.label}
      />

      {/* 7-SCENE CONTINUOUS SCROLL CHOREOGRAPHY TRACK */}
      <div ref={experienceRef} className="relative z-10 pt-[64px]">
        {/* ================================================================
            SCENE 01 | 初始·观象 (0% - 14%) — Xuan Paper & Armillary Opening
            ================================================================ */}
        <section
          id="scene-opening"
          className="oi-xuan-surface oi-cad-grid-light relative flex min-h-[calc(100vh-64px)] items-center"
          style={{ backgroundColor: "rgba(243, 240, 232, 0.72)" }}
        >
          <div className="mx-auto grid w-full max-w-[1440px] gap-10 px-4 py-16 sm:px-8 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-5">
              <div className="oi-font-mono flex items-center gap-3 text-[11px] tracking-[0.22em] text-[#72767A]">
                <span className="text-[#B73528]">SCENE 01</span>
                <span>/</span>
                <span>TO MEASURE THE UNIVERSE</span>
              </div>

              <div className="mt-6 flex items-start gap-4">
                <h1 className="oi-font-serif text-[clamp(3.25rem,6.4vw,6.25rem)] font-medium leading-[1.06] tracking-[0.04em] text-[#151515]">
                  以光为尺
                  <br />
                  洞见万物
                </h1>
                <span className="oi-seal mt-2 shrink-0" title="星玥阳">
                  星
                </span>
              </div>

              <p className="mt-6 max-w-md border-l-2 border-[#B73528] pl-4 text-[16px] leading-relaxed text-[#151515]">
                科学仪器与智能工业在线监测系统
              </p>
              <p className="oi-font-mono mt-3 text-[12px] tracking-[0.16em] text-[#72767A]">
                ORIENTAL MECHANICAL AESTHETICS · UNIVERSE TECH
              </p>

              <div className="mt-10 flex flex-wrap items-center gap-3">
                <Link href="/products" className="oi-btn-primary">
                  <span>探索产品</span>
                  <span className="oi-font-mono">↗</span>
                </Link>
                <a href="#scene-deconstruct" className="oi-btn-secondary">
                  <span>机械解构</span>
                  <span className="oi-font-mono">↓</span>
                </a>
              </div>
            </div>

            <div className="hidden lg:col-span-7 lg:block" aria-hidden="true" />
          </div>
        </section>

        {/* ================================================================
            SCENE 02 | 造物·机械解构 (14% - 28%) — CAD Exploded Inspection
            ================================================================ */}
        <section
          id="scene-deconstruct"
          className="oi-cursor-cad relative flex min-h-screen flex-col justify-between border-t border-[#151515]/15 bg-[#FAFAF7]/55 py-20"
        >
          <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-8">
            <div className="max-w-xl bg-[#FAFAF7]/90 p-6 border border-[#151515]/15">
              <div className="oi-font-mono flex items-center gap-3 text-[11px] tracking-[0.22em] text-[#72767A]">
                <span className="text-[#B73528]">SCENE 02</span>
                <span>/</span>
                <span>MECHANICAL DECONSTRUCTION · CAD</span>
              </div>
              <h2 className="oi-font-serif mt-3 text-[clamp(1.85rem,3.6vw,3.25rem)] font-medium text-[#151515]">
                造物 · 精密机械解构
              </h2>
              <p className="mt-3 text-[14px] leading-relaxed text-[#72767A]">
                随滚动进度沿真实装配轴线逐层展开外环刻度、轴承锁紧件、光学镜组、八叶片光阑、铜质电磁绕组与光谱核心腔体。
              </p>
            </div>
          </div>

          {/* Sharp Architectural CAD Display Toolbar */}
          <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-8">
            <div className="flex flex-wrap items-center justify-between gap-3 border border-[#151515]/20 bg-[#FAFAF7]/95 px-4 py-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    ["solid", "实体显示"],
                    ["translucent", "半透明装配"],
                    ["cad", "CAD 轮廓线"],
                    ["section", "剖面视图"],
                  ] as const
                ).map(([mode, label]) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => handleCadMode(mode)}
                    className={`oi-font-mono border px-3 py-1.5 text-[11px] tracking-[0.08em] transition-colors ${
                      cadMode === mode
                        ? "border-[#151515] bg-[#151515] text-[#FAFAF7]"
                        : "border-[#151515]/20 text-[#151515] hover:border-[#151515]"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={toggleExplode}
                className={`oi-font-mono border px-3.5 py-1.5 text-[11px] tracking-[0.1em] transition-colors ${
                  manualExplode
                    ? "border-[#B73528] bg-[#B73528] text-white"
                    : "border-[#151515]/25 text-[#151515] hover:border-[#151515]"
                }`}
              >
                {manualExplode ? "恢复随滚动装配" : "锁定完全爆炸视图"}
              </button>
            </div>
          </div>
        </section>

        {/* ================================================================
            SCENE 03 | 精工·数字制造 (28% - 43%) — 3D CAM Machining HUD
            ================================================================ */}
        <section
          id="scene-cam"
          className="oi-cursor-cad relative flex min-h-screen flex-col justify-between border-t border-[#151515]/15 bg-[#F3F0E8]/55 py-20"
        >
          <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-8">
            <div className="max-w-xl border border-[#151515]/15 bg-[#FAFAF7]/92 p-6">
              <div className="oi-font-mono flex items-center gap-3 text-[11px] tracking-[0.22em] text-[#72767A]">
                <span className="text-[#7952D6]">SCENE 03</span>
                <span>/</span>
                <span>3D CAM COMPUTATIONAL MANUFACTURING</span>
              </div>
              <h2 className="oi-font-serif mt-3 text-[clamp(1.85rem,3.6vw,3.25rem)] font-medium text-[#151515]">
                精密，始于每一道轨迹。
              </h2>
              <p className="mt-3 text-[14px] leading-relaxed text-[#72767A]">
                三维主轴立铣刀沿 G00 快速定位、紫色粗加工与铜金色精加工路径完成光学镜座成型（概念加工仿真）。
              </p>
            </div>
          </div>

          {/* Engineering Software CAM Telemetry HUD */}
          <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-8">
            <div className="grid gap-4 border border-[#151515]/20 bg-[#FAFAF7]/95 p-4 sm:grid-cols-12 sm:items-center">
              <div className="oi-font-mono grid grid-cols-2 gap-4 text-[11px] sm:col-span-9 sm:grid-cols-4">
                <div>
                  <div className="text-[#72767A]">OPERATION</div>
                  <div className="mt-0.5 font-semibold text-[#7952D6]">
                    {camTelemetry.operation}
                  </div>
                </div>
                <div className="border-l border-[#151515]/15 pl-3">
                  <div className="text-[#72767A]">MACHINE X / Y / Z</div>
                  <div className="mt-0.5 text-[#151515]">
                    {camTelemetry.x} / {camTelemetry.y} / {camTelemetry.z}
                  </div>
                </div>
                <div className="border-l border-[#151515]/15 pl-3">
                  <div className="text-[#72767A]">WORKPIECE</div>
                  <div className="mt-0.5 text-[#151515]">AL-6061 OPTICAL MOUNT</div>
                </div>
                <div className="border-l border-[#151515]/15 pl-3">
                  <div className="text-[#72767A]">SIMULATION</div>
                  <div className="mt-0.5 text-[#B07846]">3D REALTIME</div>
                </div>
              </div>
              <div className="flex justify-end sm:col-span-3">
                <button
                  type="button"
                  onClick={toggleCamPlay}
                  className="oi-font-mono border border-[#151515] bg-[#151515] px-4 py-2 text-[11px] tracking-[0.12em] text-[#FAFAF7] hover:border-[#B73528] hover:bg-[#B73528]"
                >
                  {camPlaying ? "暂停主轴仿真" : "恢复主轴仿真"}
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* ================================================================
            SCENE 04 | 动力·能源工业 (43% - 58%)
            ================================================================ */}
        <EnergyFieldOverlay />

        {/* ================================================================
            SCENE 05 | 观微·光谱检测 (58% - 72%)
            ================================================================ */}
        <SpectroscopyOverlay />

        {/* ================================================================
            SCENE 06 | 星海·宇宙工程 (72% - 88%) — 3D Mechanical Planet Overlay
            ================================================================ */}
        <section
          id="scene-cosmos"
          className="relative flex min-h-screen items-center border-t border-[#E4E6EA]/15 bg-[#050609]/45 py-28 text-[#FAFAF7]"
        >
          <div className="mx-auto max-w-[1440px] px-4 text-center sm:px-8">
            <div className="oi-font-mono text-[12px] tracking-[0.28em] text-[#ED9F45]">
              SCENE 06 / COSMIC ENGINEERING &amp; ARMILLARY ORBITS
            </div>
            <h2 className="oi-font-serif mt-5 text-[clamp(2.5rem,6vw,5.25rem)] font-medium tracking-[0.12em]">
              观微知著 · 测量万物
            </h2>
            <p className="mx-auto mt-6 max-w-2xl text-[15px] leading-8 text-[#C4C7CE]">
              微观光谱数据点化作深空星辰，机械星球与铜质行星轨道与第一幕浑天仪形成跨越尺度的几何共振。
            </p>
          </div>
        </section>

        {/* ================================================================
            SCENE 07 | 归一·企业品牌 (88% - 100%) — Visual Loop Closure
            ================================================================ */}
        <section
          id="scene-brand"
          className="oi-xuan-surface relative flex min-h-[75vh] items-center border-t border-[#151515]/15 py-24 text-[#151515]"
          style={{ backgroundColor: "rgba(243, 240, 232, 0.84)" }}
        >
          <div className="mx-auto max-w-[1440px] px-4 text-center sm:px-8">
            <div className="mx-auto flex justify-center">
              <Image
                src="/xingyueyang-logo.png"
                alt="江苏星玥阳科技有限公司"
                width={64}
                height={64}
                className="h-16 w-16 object-contain"
              />
            </div>
            <div className="oi-font-mono mt-5 text-[12px] tracking-[0.26em] text-[#72767A]">
              SCENE 07 / RETURN TO PRECISION
            </div>
            <h2 className="oi-font-serif mt-3 text-[clamp(2.25rem,5vw,4.25rem)] font-medium tracking-[0.08em]">
              江苏星玥阳科技有限公司
            </h2>
            <div className="oi-font-mono mt-2 text-sm tracking-[0.38em] text-[#B73528]">
              UNIVERSE TECH
            </div>
            <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
              <Link href="/products" className="oi-btn-primary">
                探索核心产品 ↗
              </Link>
              <Link href="/smart-factory" prefetch={false} className="oi-btn-secondary">
                进入 3D 智慧工厂 →
              </Link>
              <Link href="/contact" className="oi-btn-secondary">
                技术咨询与联系 →
              </Link>
            </div>
          </div>
        </section>
      </div>

      {/* LIVE ENGINEERING PRODUCT DIRECTORY */}
      <ProductCatalogV2 products={products} />

      {/* LIVE CASES & NEWS */}
      {(cases.length > 0 || news.length > 0) && (
        <section className="relative z-10 border-t border-[#151515]/15 bg-[#FAFAF7] py-20 text-[#151515]">
          <div className="mx-auto grid max-w-[1440px] gap-12 px-4 sm:px-8 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <div className="flex items-end justify-between border-b border-[#151515]/20 pb-4">
                <div>
                  <div className="oi-font-mono text-[11px] tracking-[0.2em] text-[#72767A]">
                    FIELD DEPLOYMENTS
                  </div>
                  <h2 className="oi-font-serif mt-1 text-2xl font-medium">
                    工程案例
                  </h2>
                </div>
                <Link
                  href="/cases"
                  className="oi-font-mono text-xs tracking-[0.12em] text-[#72767A] hover:text-[#B73528]"
                >
                  ALL CASES →
                </Link>
              </div>
              <div className="divide-y divide-[#151515]/12">
                {cases.map((c, idx) => (
                  <Link
                    key={String(c.id ?? idx)}
                    href={c.slug ? `/cases/${c.slug}` : "/cases"}
                    className="block py-5 transition-colors hover:bg-[#F3F0E8]/60"
                  >
                    <div className="oi-font-mono text-[11px] text-[#B07846]">
                      {c.industry || "INDUSTRIAL CASE"}
                    </div>
                    <div className="mt-1 text-[16px] font-medium">
                      {c.title || "工业现场监测案例"}
                    </div>
                  </Link>
                ))}
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="flex items-end justify-between border-b border-[#151515]/20 pb-4">
                <div>
                  <div className="oi-font-mono text-[11px] tracking-[0.2em] text-[#72767A]">
                    TECHNICAL DISPATCH
                  </div>
                  <h2 className="oi-font-serif mt-1 text-2xl font-medium">
                    企业动态
                  </h2>
                </div>
                <Link
                  href="/news"
                  className="oi-font-mono text-xs tracking-[0.12em] text-[#72767A] hover:text-[#B73528]"
                >
                  ALL NEWS →
                </Link>
              </div>
              <div className="divide-y divide-[#151515]/12">
                {news.map((n, idx) => (
                  <Link
                    key={String(n.id ?? idx)}
                    href={n.slug ? `/news/${n.slug}` : "/news"}
                    className="block py-5 transition-colors hover:bg-[#F3F0E8]/60"
                  >
                    <div className="oi-font-mono text-[11px] text-[#72767A]">
                      {(n.published_at || n.created_at || "").slice(0, 10) || "NEWS"}
                    </div>
                    <div className="mt-1 text-[16px] font-medium">
                      {n.title || "星玥阳科技动态"}
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* FOOTER */}
      <footer className="relative z-10 border-t border-[#E4E6EA]/15 bg-[#08090C] py-14 text-[#A8A9A5]">
        <div className="mx-auto flex max-w-[1440px] flex-col justify-between gap-8 px-4 sm:px-8 md:flex-row md:items-end">
          <div>
            <div className="oi-font-serif text-xl text-[#FAFAF7]">
              江苏星玥阳科技有限公司
            </div>
            <div className="oi-font-mono mt-1 text-[11px] tracking-[0.24em] text-[#B07846]">
              UNIVERSE TECH · TO MEASURE THE UNIVERSE
            </div>
          </div>
          <div className="oi-font-mono flex flex-wrap gap-6 text-[12px]">
            <Link href="/about" className="hover:text-[#FAFAF7]">关于我们</Link>
            <Link href="/products" className="hover:text-[#FAFAF7]">产品中心</Link>
            <Link href="/solutions" className="hover:text-[#FAFAF7]">行业方案</Link>
            <Link href="/cases" className="hover:text-[#FAFAF7]">工程案例</Link>
            <Link href="/smart-factory" prefetch={false} className="hover:text-[#FAFAF7]">智慧工厂</Link>
            <Link href="/contact" className="hover:text-[#FAFAF7]">联系我们</Link>
          </div>
        </div>
      </footer>

      <FloatingAI />
    </div>
  );
}
