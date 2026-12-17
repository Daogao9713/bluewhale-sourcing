"use client";

import Link from "next/link";
import { useEffect, useSyncExternalStore } from "react";
import { industries } from "@/lib/industries";

function subscribe(update: () => void) {
  window.addEventListener("hashchange", update);
  window.addEventListener("popstate", update);
  return () => {
    window.removeEventListener("hashchange", update);
    window.removeEventListener("popstate", update);
  };
}

function currentIndustry() {
  return industries.find(({ id }) => location.hash === "#" + id) ?? industries[0];
}

const plantStops = [
  ["coal", "输煤皮带"],
  ["mill", "送粉管道"],
  ["turbine", "汽轮机油路"],
];

export default function IndustryExplorer() {
  // Keep all six guides and their anchor destinations usable without scripts.
  const active = useSyncExternalStore(subscribe, currentIndustry, () => null);
  useEffect(() => {
    // Next may scroll to a later guide before hydration collapses earlier ones.
    const frame = requestAnimationFrame(() => {
      const { id } = currentIndustry();
      if (location.hash === "#" + id) {
        document.getElementById(id)?.scrollIntoView({ behavior: "instant" });
      }
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <div className="ux-wrap xy6-explorer">
      <nav aria-label="选择行业">
        {industries.map(({ id, name }, index) => (
          <a key={id} href={"#" + id} aria-current={active?.id === id ? "location" : undefined}>
            <span aria-hidden>0{index + 1}</span>{name}
          </a>
        ))}
      </nav>
      {industries.map(({ id, name, scene, problem, steps, prepare, inquiryHref }) => (
        <section
          key={id}
          id={id}
          tabIndex={-1}
          aria-labelledby={id + "-title"}
          hidden={active !== null && active.id !== id}
        >
          <div className="xy6-guide">
            <div>
              <div className="ux-eyebrow">{name} · 现场问题</div>
              <h2 id={id + "-title"}>{scene}</h2>
              <p>{problem}</p>
              {id === "coal-power" && (
                <div className="xy6-stops">
                  {plantStops.map(([stop, label]) => (
                    <Link key={stop} href={"/power-plant#" + stop} prefetch={false}>
                      {label} <span aria-hidden>↗</span>
                    </Link>
                  ))}
                </div>
              )}
            </div>
            <div>
              <h3>选型路径</h3>
              <ol>
                {steps.map((step, index) => (
                  <li key={step}><span aria-hidden>0{index + 1}</span>{step}</li>
                ))}
              </ol>
              <h3>咨询前请准备</h3>
              <p>{prepare}</p>
              <div className="ux-actions">
                <Link href={inquiryHref} className="ux-btn" prefetch={false}>
                  {name}项目咨询 <span aria-hidden>↗</span>
                </Link>
                <Link href="/products" className="ux-btn ux-plain" prefetch={false}>
                  产品中心 <span aria-hidden>→</span>
                </Link>
              </div>
            </div>
          </div>
        </section>
      ))}
    </div>
  );
}
