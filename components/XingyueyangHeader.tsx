"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { company } from "@/lib/xingyueyang";
import "./xy4/design.css";

const routes = [
  ["/", "首页"],
  ["/products", "产品中心"],
  ["/solutions", "行业方案"],
  ["/cases", "工程案例"],
  ["/power-plant", "电厂导览"],
  ["/technology", "技术中心"],
  ["/about", "关于我们"],
];

export default function XingyueyangHeader() {
  const path = usePathname();
  const [expanded, setExpanded] = useState(false);
  const header = useRef<HTMLElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!expanded) return;
    function outside(e: Event) {
      if (!header.current?.contains(e.target as Node)) setExpanded(false);
    }
    function key(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setExpanded(false);
        trigger.current?.focus();
      }
    }
    document.addEventListener("keydown", key);
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    return () => {
      document.removeEventListener("keydown", key);
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
    };
  }, [expanded]);
  return (
    <header ref={header} className="ux-head">
      <div className="ux-wrap ux-bar">
        <Link
          href="/"
          className="ux-brand"
          aria-label={company.nameZh + "首页"}
          onClick={() => setExpanded(false)}
        >
          <span>
            <Image
              src="/xingyueyang-logo.png"
              alt=""
              width={118}
              height={138}
              loading="eager"
            />
          </span>
          <b>
            {company.shortName}
            <small>UNIVERSE TECH</small>
          </b>
        </Link>
        <Link
          prefetch={false}
          href="/contact"
          className="ux-contact"
          onClick={() => setExpanded(false)}
        >
          联系我们 <span aria-hidden>↗</span>
        </Link>
        <button
          ref={trigger}
          type="button"
          className="ux-menu"
          aria-controls="ux-nav"
          aria-label={expanded ? "关闭导航" : "展开导航"}
          aria-expanded={expanded}
          onClick={() => setExpanded(!expanded)}
        >
          <i />
          <i />
        </button>
        <nav id="ux-nav" aria-label="主要导航" data-open={expanded}>
          {routes.map(([href, label]) => (
            <Link
              key={href}
              prefetch={false}
              href={href}
              aria-current={
                path === href || path.startsWith(href + "/")
                  ? "page"
                  : undefined
              }
              onClick={() => setExpanded(false)}
            >
              {label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
