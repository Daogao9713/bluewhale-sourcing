"use client";

import { useEffect, useId, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";

const navItems = [
  { code: "01", label: "关于我们", href: "/about" },
  { code: "02", label: "产品中心", href: "/products" },
  { code: "03", label: "行业方案", href: "/solutions" },
  { code: "04", label: "工程案例", href: "/cases" },
  { code: "05", label: "智慧工厂", href: "/smart-factory", prefetch: false },
  { code: "06", label: "联系我们", href: "/contact" },
];

export default function AppleGlassHeader() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const mobileNavId = useId();

  useEffect(() => {
    const timer = window.setTimeout(() => setMenuOpen(false), 0);
    return () => window.clearTimeout(timer);
  }, [pathname]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen]);

  return (
    <>
      <header
        className={`apple-glass-navbar sticky top-0 z-[100] ${
          scrolled ? "is-scrolled" : ""
        }`}
      >
        <div className="mx-auto flex h-[64px] max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link href="/" className="flex items-center gap-3 group">
            <Image
              src="/xingyueyang-logo.png"
              alt="江苏星玥阳科技有限公司"
              width={36}
              height={36}
              className="h-9 w-9 rounded-xl object-contain transition-transform duration-300 group-hover:scale-105"
              priority
            />
            <div className="leading-tight">
              <div className="text-[14px] font-semibold tracking-tight text-[#07101d]">
                江苏星玥阳科技有限公司
              </div>
              <div className="text-[10px] font-medium tracking-[0.18em] text-[#697586]">
                UNIVERSE TECH
              </div>
            </div>
          </Link>

          <nav
            aria-label="主导航"
            className="hidden items-center gap-1 rounded-full border border-white/60 bg-white/45 p-1 shadow-inner lg:flex"
          >
            {navItems.map((item) => {
              const active =
                pathname === item.href ||
                (item.href !== "/" && pathname?.startsWith(item.href));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  prefetch={item.prefetch}
                  className={`rounded-full px-3.5 py-1.5 text-[13px] font-medium transition-all duration-200 ${
                    active
                      ? "xy-nav-active-glass font-semibold"
                      : "text-[#334155] hover:bg-white/60 hover:text-[#07101d]"
                  }`}
                >
                  <span className="mr-1.5 text-[10px] font-mono opacity-55">
                    {item.code}
                  </span>
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <button
            type="button"
            aria-expanded={menuOpen}
            aria-controls={mobileNavId}
            onClick={() => setMenuOpen((v) => !v)}
            className="inline-flex items-center gap-2 rounded-full border border-white/70 bg-white/75 px-3.5 py-1.5 text-xs font-semibold tracking-wider text-[#07101d] shadow-sm backdrop-blur-md transition active:scale-95 lg:hidden"
          >
            <span>{menuOpen ? "CLOSE" : "MENU"}</span>
          </button>
        </div>
      </header>

      {menuOpen && (
        <div
          id={mobileNavId}
          role="dialog"
          aria-modal="true"
          aria-label="移动端导航菜单"
          className="xy-mobile-glass-menu fixed inset-0 top-[64px] z-[99] flex flex-col justify-between p-6 lg:hidden"
        >
          <div className="space-y-4">
            <div className="text-[11px] font-mono tracking-[0.22em] text-[#697586]">
              NAVIGATION / UNIVERSE TECH
            </div>
            <nav className="flex flex-col gap-2">
              {navItems.map((item) => {
                const active =
                  pathname === item.href ||
                  (item.href !== "/" && pathname?.startsWith(item.href));
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    prefetch={item.prefetch}
                    onClick={() => setMenuOpen(false)}
                    className={`xy-mobile-nav-item flex items-center justify-between rounded-2xl px-4 py-3.5 text-base font-medium transition ${
                      active
                        ? "xy-mobile-nav-item-active xy-glass font-semibold text-[#07101d]"
                        : "bg-white/45 text-[#1e293b] hover:bg-white/75"
                    }`}
                  >
                    <span>
                      <span className="mr-3 font-mono text-xs text-[#697586]">
                        {item.code}
                      </span>
                      {item.label}
                    </span>
                    <span className="text-xs opacity-50">→</span>
                  </Link>
                );
              })}
            </nav>
          </div>
          <div className="rounded-2xl border border-white/60 bg-white/55 p-4 text-xs text-[#475569]">
            江苏星玥阳科技有限公司 · 工业智造与全球供应链解决方案
          </div>
        </div>
      )}
    </>
  );
}
