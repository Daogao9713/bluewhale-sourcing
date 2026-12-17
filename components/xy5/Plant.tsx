"use client";
import { useState, useRef, useEffect } from "react";
import dynamic from "next/dynamic";
import "../xy12/studio.css";
import Image from "next/image";
import Link from "next/link";
import { points } from "./points";
import { sceneFor } from "../xy4/picture";
import "./plant.css";

const PowerModel=dynamic(()=>import("../xy12/PowerModel"),{ssr:false,loading:()=> <p role="status">正在加载三维沙盘…</p>});
type Row = { model?: string; slug?: string };
const key = (s?: string) =>
  typeof s === "string" ? s.replace(/[-\s]/g, "").toUpperCase() : "";
function centerPoint(view: HTMLDivElement | null, index: number) {
  const stage = view?.firstElementChild;
  if (!view || !stage) return;
  const rect = stage.getBoundingClientRect();
  const origin = view.scrollLeft + rect.left - view.getBoundingClientRect().left;
  view.scrollTo({
    left: origin + (rect.width * points[index].x) / 1440 - view.clientWidth / 2,
    behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
      ? "instant"
      : "smooth",
  });
}

export default function Plant() {
  const [index, change] = useState(0),
    [run, tour] = useState(false),
    [rows, catalog] = useState<Row[]>([]);
  const [spatial,show]=useState(false);
  const modal=useRef<HTMLDialogElement>(null);
  const map = useRef<HTMLDivElement>(null);
  const point = points[index],
    product = point.item;
  const slug = product
    ? rows.find((t) => key(t?.model) === key(product.model))?.slug
    : null;
  const details =
    typeof slug === "string" && /^[a-zA-Z0-9_-]+$/.test(slug)
      ? "/products/" + slug
      : "";
  useEffect(() => {
    const ac = new AbortController();
    fetch("/api/products?view=links", { signal: ac.signal })
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data?.products)) catalog(data.products);
      })
      .catch(() => {});
    function sync() {
      const i = points.findIndex((s) => location.hash === "#" + s.id);
      change(Math.max(0, i));
      centerPoint(map.current, Math.max(0, i));
      tour(false);
    }
    function stop() {
      if (document.hidden) tour(false);
    }
    sync();
    window.addEventListener("hashchange", sync);
    document.addEventListener("visibilitychange", stop);
    return () => {
      ac.abort();
      window.removeEventListener("hashchange", sync);
      document.removeEventListener("visibilitychange", stop);
    };
  }, []);
  useEffect(() => {
    const el = map.current;
    if (!el) return;
    const center = () => centerPoint(el, index);
    window.addEventListener("resize", center);
    return () => window.removeEventListener("resize", center);
  }, [index]);
  function select(i: number, auto = false) {
    centerPoint(map.current, i);
    change(i);
    tour(auto);
    history.replaceState(history.state, "", "#" + points[i].id);
  }
  useEffect(() => {
    const el = map.current;
    if (!run || !el) return;
    const observer = typeof IntersectionObserver === "undefined"
      ? null
      : new IntersectionObserver(([entry]) => {
          if (!entry.isIntersecting) tour(false);
        });
    observer?.observe(el);
    const timer = setTimeout(() => {
      const bounds = el.getBoundingClientRect();
      if (document.hidden || bounds.bottom <= 0 || bounds.top >= innerHeight ||
          index === points.length - 1) tour(false);
      else select(index + 1, true);
    }, 6400);
    return () => {
      clearTimeout(timer);
      observer?.disconnect();
    };
  }, [index, run]);
  return (
    <main className="pp">
      <section className="pp-world" aria-label="电厂工艺示意">
        <div className="pp-head ux-wrap">
          <div>
            <small>FIELD ATLAS　/　01</small>
            <h1>火电厂交互导览</h1>
          </div>
          <div className="ut-modes">
          <button onClick={()=>{tour(false);modal.current?.showModal();show(true)}} aria-haspopup="dialog">◇ 3D 沙盘</button>
          <button
            aria-pressed={run}
            onClick={() =>
              run ? tour(false) : select(index === points.length - 1 ? 0 : index, true)
            }
          >
            {run ? "Ⅱ　暂停导览" : "▶　自动导览"}
          </button>
          </div>
        </div>
        <dialog className="ut-theater" ref={modal} onClose={()=>show(false)} aria-label="火电厂三维沙盘">
          <header><strong>火电厂　/　工艺示意</strong><button onClick={()=>modal.current?.close()}>关闭 ×</button></header>
          <p>拖动旋转 · 滚轮或双指缩放 · 选择工序聚焦</p>
          {spatial&&<PowerModel index={index} select={select}/>}
        </dialog>
        <div
          className="pp-window"
          ref={map}
          onFocus={() => tour(false)}
          onPointerDown={() => tour(false)}
          onWheel={() => tour(false)}
        >
          <div className="pp-stage">
            <Image
              priority
              unoptimized
              fill
              src="/xy5/plant.webp"
              alt="暮色中的火力发电厂，输煤廊道、锅炉、汽轮机及输电塔自左向右排列"
            />
            <svg viewBox="0 0 1440 550" aria-hidden>
              <path
                d={point.line}
                stroke="#ffad58"
                opacity=".55"
                strokeWidth="6"
              />
              <path
                d={point.line}
                stroke="#fff2bd"
                strokeWidth="3"
                strokeDasharray="11 10"
                className="pp-flow"
              />
            </svg>
            {points.map((p, i) => (
              <button
                key={p.id}
                className="pp-pin"
                aria-label={"查看" + p.name}
                aria-pressed={i === index}
                style={{ left: p.x / 14.4 + "%", top: p.y / 5.5 + "%" }}
                onClick={() => select(i)}
              >
                <span>
                  <b>0{i + 1}</b> {p.name}
                </span>
                <i />
              </button>
            ))}
          </div>
        </div>
        <nav
          aria-label="工序选择"
          className="pp-tabs ux-wrap"
          onFocus={() => tour(false)}
          onPointerDown={() => tour(false)}
        >
          {points.map((p, i) => (
            <button
              key={p.id}
              onClick={() => select(i)}
              aria-current={index === i ? "step" : undefined}
            >
              <b>0{i + 1}</b>
              {p.label}
              <em>{p.item?.model || "工艺说明"}</em>
            </button>
          ))}
        </nav>
        <div className="pp-note ux-wrap">
          <p aria-live="polite">{point.caption}</p>
          <span>工艺示意　/　非实时数据</span>
          <button type="button" onClick={() => select(index)}>
            定位当前工序
          </button>
        </div>
      </section>
      <section
        className="pp-detail ux-wrap"
        aria-label="环节说明"
        onFocus={() => tour(false)}
        onPointerDown={() => tour(false)}
      >
        <div className="pp-media">
          <Image
            unoptimized
            fill
            src={sceneFor(product?.model)}
            alt={point.name + "相关工业场景示意"}
          />
          <span>
            0{index + 1}　/　{point.en}
          </span>
        </div>
        <article>
          <small>
            {product?.model || "PROCESS"}　/　{point.name}
          </small>
          <h2>{product?.name || point.name}</h2>
          <p>{point.text}</p>
          {product ? (
            <>
              <h3>咨询前可准备</h3>
              <ul>
                {point.prepare.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
              <div className="pp-actions">
                <Link prefetch={false} href={"/inquiry?point=" + point.id}>
                  咨询此测点　↗
                </Link>
                <Link prefetch={false} href={details || "/products"}>
                  {details ? "查看产品详情" : "浏览产品中心"}　→
                </Link>
              </div>
            </>
          ) : (
            <div className="pp-actions">
              <button
                onClick={() => {
                  select(point.related);
                  map.current?.scrollIntoView({ block: "center" });
                }}
              >
                查看{points[point.related].name}　↑
              </button>
            </div>
          )}
        </article>
      </section>
      <aside className="pp-more ux-wrap">
        <h2>继续探索</h2>
        <Link prefetch={false} href="/technology">
          光谱技术　↗
        </Link>
        <Link prefetch={false} href="/smart-factory">
          精密冲压仿真　↗
        </Link>
        <Link prefetch={false} href="/cases">
          工程案例　↗
        </Link>
      </aside>
    </main>
  );
}

