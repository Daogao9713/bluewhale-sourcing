"use client";

import { useRef, useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import LineFilm from "../factory/LineFilm";
import dynamic from "next/dynamic";

const Workshop = dynamic(() => import("./Workshop"), {
  ssr: false,
  loading: () => <p role="status">正在载入交互模型…</p>,
});
const slides = [
  {
    art: "dawn",
    src: "/xy4/dawn.webp",
    tag: "Optical sensing",
    title: ["以光为尺", "洞见万物"],
    text: "科学仪器与智能工业在线监测系统",
    action: "探索产品",
    url: "/products",
  },
  {
    art: "turbine",
    src: "/photography/energy/thermal-power-field.webp",
    tag: "Process monitoring",
    title: ["透过光谱", "看见变化"],
    text: "入炉煤煤质、风粉与润滑油在线监测",
    action: "走进电厂",
    url: "/power-plant",
  },
  {
    art: "plant",
    src: "/environments/energy/industrial-dusk.webp",
    tag: "Industrial systems",
    title: ["从实验室", "到生产线"],
    text: "从离线检测到工业现场的连续分析",
    action: "工程案例",
    url: "/cases",
  },
];
export default function Hero() {
  const [i, change] = useState(0);
  const [open, setOpen] = useState(false);
  const modal = useRef<HTMLDialogElement>(null);
  const scene = slides[i];
  const art = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = art.current;
    if (!el) return;
    const motion = matchMedia(
      "(min-width: 900px) and (prefers-reduced-motion: no-preference)",
    );
    let frame = 0;
    function setPosition() {
      frame = 0;
      if (el)
        el.style.setProperty(
          "--shift",
          motion.matches ? Math.min(20, scrollY * 0.05) + "px" : "0px",
        );
    }
    function scroll() {
      if (!frame && scrollY < 1400) frame = requestAnimationFrame(setPosition);
    }
    scroll();
    window.addEventListener("scroll", scroll, { passive: true });
    motion.addEventListener("change", scroll);
    return () => {
      window.removeEventListener("scroll", scroll);
      motion.removeEventListener("change", scroll);
      cancelAnimationFrame(frame);
    };
  }, [i]);
  return (
    <>
      <section className="ux-hero" aria-label="品牌与行业" data-art={scene.art}>
        <div className="ux-view" ref={art} key={scene.art}>
          <Image
            unoptimized
            src={scene.src}
            fill
            fetchPriority="high"
            loading="eager"
            alt=""
          />
        </div>
        <svg className="ut-orbit" viewBox="0 0 600 600" aria-hidden="true">
          <g fill="none" stroke="currentColor" strokeWidth="0.8">
            <circle cx="300" cy="300" r="251" strokeDasharray="1 7" strokeWidth="5"/>
            <ellipse cx="300" cy="300" rx="299" ry="112" transform="rotate(-32 300 300)"/>
            <path d="M74 463L537 129M295 49h10M300 44v10M44 300h10M49 295v10"/>
          </g>
          <g className="ut-path" fill="currentColor"><circle cx="300" cy="49" r="4"/><circle cx="300" cy="551" r="2"/></g>
        </svg>
        <div className="ux-wrap ux-copy">
          <div key={scene.tag} aria-live="polite">
            <div className="ux-eyebrow">{scene.tag}</div>
            <h1>
              {scene.title[0]}
              <br />
              {scene.title[1]}
              {i === 0 && (
                <span className="ux-seal" aria-hidden>
                  星<br />玥
                </span>
              )}
            </h1>
            <p>{scene.text}</p>
            <div className="ux-actions">
              <Link href={scene.url} prefetch={false} className="ux-btn">
                {scene.action}
                <span aria-hidden>↗</span>
              </Link>
              <LineFilm />
              <button
                className="ut-lab"
                onClick={() => {
                  modal.current?.showModal();
                  setOpen(true);
                }}
                aria-haspopup="dialog"
              >
                <span aria-hidden className="ux-cube">
                  ◇
                </span>
                三维实验室
              </button>
            </div>
          </div>
        </div>
        <div className="ux-switch">
          <span>0{i + 1}</span>
          <i style={{ backgroundSize: ((i + 1) / 3) * 100 + "% 100%" }} />
          <span>03</span>
          <button aria-label="上一张" onClick={() => change((i + 2) % 3)}>
            ←
          </button>
          <button aria-label="下一张" onClick={() => change((i + 1) % 3)}>
            →
          </button>
        </div>
      </section>
      <dialog
        ref={modal}
        aria-label="三维实验室"
        className="ux-dialog"
        onClose={() => setOpen(false)}
        onClick={(e) => {
          if (e.target === modal.current) modal.current?.close();
        }}
      >
        <div>
          <button
            className="ux-close"
            aria-label="关闭三维实验室"
            onClick={() => modal.current?.close()}
          >
            ×
          </button>
          {open && <Workshop />}
        </div>
      </dialog>
    </>
  );
}
