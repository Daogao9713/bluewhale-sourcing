"use client";

import { useEffect, useId, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";

const NAV_ITEMS = [
  { code: "01", label: "产品中心", href: "/products", hasCatalog: true },
  { code: "02", label: "行业方案", href: "/solutions" },
  { code: "03", label: "工程案例", href: "/cases" },
  { code: "04", label: "智慧工厂", href: "/smart-factory", prefetch: false },
  { code: "05", label: "关于我们", href: "/about" },
  { code: "06", label: "联系我们", href: "/contact" },
];

const QUICK_PRODUCTS = [
  {
    model: "NC-300",
    name: "入炉煤煤质在线监测系统",
    photo: "/photography/coal/nc300-coal-conveyor.webp",
    accent: "#ED9F45",
  },
  {
    model: "NC-500",
    name: "风粉在线监测系统",
    photo: "/photography/pipeline/nc500-pulverized-pipe.webp",
    accent: "#AF8AFF",
  },
  {
    model: "NC-700",
    name: "润滑油在线监测系统",
    photo: "/photography/lubrication/nc700-oil-bearing.webp",
    accent: "#B07846",
  },
];

export default function AdaptiveOrientalHeader({
  theme = "light",
  scrollProgress = 0,
  sceneCode = "01",
  sceneLabel = "初始·观象",
}: {
  theme?: "light" | "dark";
  scrollProgress?: number;
  sceneCode?: string;
  sceneLabel?: string;
}) {
  const pathname = usePathname();
  const [previousPathname, setPreviousPathname] = useState(pathname);
  const [menuOpen, setMenuOpen] = useState(false);
  const [catalogOpen, setCatalogOpen] = useState(false);
  const drawerId = useId();
  const isDark = theme === "dark";

  if (pathname !== previousPathname) {
    setPreviousPathname(pathname);
    setMenuOpen(false);
    setCatalogOpen(false);
  }

  useEffect(() => {
    if (!menuOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenuOpen(false);
        setCatalogOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  return (
    <>
      <header
        onMouseLeave={() => setCatalogOpen(false)}
        className={`fixed left-0 right-0 top-0 z-[100] border-b transition-colors duration-300 ${
          isDark
            ? "border-[#E4E6EA]/15 bg-[#08090C]/88 text-[#FAFAF7]"
            : "border-[#151515]/15 bg-[#F3F0E8]/92 text-[#151515]"
        } backdrop-blur-sm`}
      >
        {/* Ultra-thin Top Scroll Progress Hairline */}
        <div
          aria-hidden="true"
          className="h-[2px] w-full bg-transparent"
        >
          <div
            className="h-full transition-[width] duration-75"
            style={{
              width: `${Math.round(scrollProgress * 100)}%`,
              backgroundColor: isDark ? "#AF8AFF" : "#B73528",
            }}
          />
        </div>

        <div className="mx-auto flex h-[62px] max-w-[1440px] items-center justify-between px-4 sm:px-8">
          <Link href="/" className="flex items-center gap-3.5">
            <Image
              src="/xingyueyang-logo.png"
              alt="江苏星玥阳科技有限公司"
              width={34}
              height={34}
              className="h-8 w-8 object-contain"
              priority
            />
            <div
              className={`border-l pl-3.5 leading-tight ${
                isDark ? "border-[#E4E6EA]/20" : "border-[#151515]/20"
              }`}
            >
              <div className="text-[14px] font-semibold tracking-[0.04em]">
                江苏星玥阳科技有限公司
              </div>
              <div className="oi-font-mono text-[10px] tracking-[0.22em] opacity-65">
                UNIVERSE TECH · {sceneCode} {sceneLabel}
              </div>
            </div>
          </Link>

          <nav aria-label="主导航" className="hidden items-center lg:flex">
            {NAV_ITEMS.map((item) => {
              const active =
                pathname === item.href ||
                (item.href !== "/" && pathname?.startsWith(item.href));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  prefetch={item.prefetch}
                  onMouseEnter={() => {
                    if (item.hasCatalog) setCatalogOpen(true);
                    else setCatalogOpen(false);
                  }}
                  className={`relative flex h-[62px] items-center gap-2 border-l px-5 text-[13px] tracking-[0.05em] transition-colors ${
                    isDark ? "border-[#E4E6EA]/10" : "border-[#151515]/10"
                  } ${
                    active
                      ? isDark
                        ? "bg-[#FAFAF7] text-[#151515]"
                        : "bg-[#151515] text-[#FAFAF7]"
                      : isDark
                        ? "hover:bg-white/10"
                        : "hover:bg-[#FAFAF7]"
                  }`}
                >
                  <span
                    className={`oi-font-mono text-[10px] ${
                      isDark ? "text-[#AF8AFF]" : "text-[#B73528]"
                    }`}
                  >
                    {item.code}
                  </span>
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          <button
            type="button"
            aria-expanded={menuOpen}
            aria-controls={drawerId}
            onClick={() => setMenuOpen((v) => !v)}
            className={`oi-font-mono border px-3.5 py-1.5 text-[11px] tracking-[0.18em] lg:hidden ${
              isDark
                ? "border-[#E4E6EA]/30 bg-[#101115] text-[#FAFAF7]"
                : "border-[#151515]/30 bg-[#FAFAF7] text-[#151515]"
            }`}
          >
            {menuOpen ? "CLOSE" : "INDEX"}
          </button>
        </div>

        {/* Industrial Mega-Directory Dropdown for Products */}
        {catalogOpen && (
          <div
            className={`hidden border-t lg:block ${
              isDark
                ? "border-[#E4E6EA]/15 bg-[#08090C]/98 text-[#FAFAF7]"
                : "border-[#151515]/15 bg-[#FAFAF7]/98 text-[#151515]"
            }`}
          >
            <div className="mx-auto grid max-w-[1440px] grid-cols-3 gap-px bg-current/10 px-8 py-6">
              {QUICK_PRODUCTS.map((p) => (
                <Link
                  key={p.model}
                  href="/products"
                  onClick={() => setCatalogOpen(false)}
                  className={`group flex items-center gap-4 p-4 transition-colors ${
                    isDark ? "bg-[#08090C] hover:bg-[#14161F]" : "bg-[#FAFAF7] hover:bg-[#F3F0E8]"
                  }`}
                >
                  <div className="relative h-16 w-28 shrink-0 overflow-hidden border border-current/15">
                    <Image
                      src={p.photo}
                      alt={p.name}
                      fill
                      sizes="112px"
                      className="object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  </div>
                  <div>
                    <div
                      className="oi-font-mono text-lg font-semibold"
                      style={{ color: p.accent }}
                    >
                      {p.model}
                    </div>
                    <div className="text-[13px] opacity-85">{p.name}</div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}
      </header>

      {/* Mobile Drawer */}
      {menuOpen && (
        <div
          id={drawerId}
          role="dialog"
          aria-modal="true"
          aria-label="移动端导航"
          className={`fixed inset-0 top-[64px] z-[99] flex flex-col justify-between p-6 lg:hidden ${
            isDark ? "bg-[#08090C] text-[#FAFAF7]" : "bg-[#F3F0E8] text-[#151515]"
          }`}
        >
          <nav className="flex flex-col">
            {NAV_ITEMS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                prefetch={item.prefetch}
                onClick={() => setMenuOpen(false)}
                className="flex items-center justify-between border-b border-current/15 py-4 text-[16px]"
              >
                <span className="flex items-center gap-3">
                  <span className="oi-font-mono text-xs opacity-60">
                    {item.code}
                  </span>
                  {item.label}
                </span>
                <span className="oi-font-mono text-xs">→</span>
              </Link>
            ))}
          </nav>
          <div className="oi-font-mono border-t border-current/15 pt-4 text-xs opacity-70">
            TO MEASURE THE UNIVERSE · UNIVERSE TECH
          </div>
        </div>
      )}
    </>
  );
}
