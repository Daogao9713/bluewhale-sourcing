"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";

export type Product = {
  model?: string | null;
  name?: string | null;
  slug?: string | null;
  category?: string | null;
  subtitle?: string | null;
  image_url?: string | null;
  description?: string | null;
};

import { sceneFor } from "./picture";
function productLink(p: Product) {
  const slug = p.slug?.trim();
  return slug && slug !== "." && slug !== ".."
    ? "/products/" + encodeURIComponent(slug)
    : "/products";
}

export function Featured({ items }: { items: Product[] }) {
  if (!items.length)
    return (
      <Link href="/products" className="ux-all">
        浏览产品中心　→
      </Link>
    );
  return (
    <section className="ux-featured" aria-label="精选产品">
      {items.slice(0, 3).map((p, i) => (
        <Link
          key={p.slug || i}
          prefetch={false}
          href={productLink(p)}
          className="ux-tile"
        >
          <Image
            unoptimized
            fill
            loading="lazy"
            src={sceneFor(p.model)}
            alt=""
          />
          <div>
            <b>{p.model || p.category || "产品"}</b>
            <h2>{p.name}</h2>
          </div>
          <span aria-hidden>↗</span>
        </Link>
      ))}
    </section>
  );
}

export default function Catalog({ items }: { items: Product[] }) {
  const [filter, setFilter] = useState("");
  const [category, setCategory] = useState("");
  const categories = Array.from(
    new Set(items.map((p) => p.category?.trim() || "").filter(Boolean)),
  );
  const normalize = (s: string) => s.toLowerCase().replace(/[\s-]/g, "");
  const shown = items.filter(
    (p) =>
      (!category || category === p.category?.trim()) &&
      normalize(
        [p.model, p.name, p.category, p.subtitle, p.description].join(" "),
      ).includes(normalize(filter)),
  );
  return (
    <section className="ux-wrap ux-list">
      <div className="ux-controls">
        <input
          value={filter}
          type="search"
          placeholder="搜索型号、产品名称或关键词"
          aria-label="搜索产品"
          onChange={(e) => setFilter(e.currentTarget.value)}
        />
        {categories.length > 1 && (
          <select
            aria-label="产品分类"
            value={category}
            onChange={(e) => setCategory(e.currentTarget.value)}
          >
            <option value="">全部分类</option>
            {categories.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        )}
        <span role="status">共 {shown.length} 项</span>
      </div>
      {shown.map((p, index) => {
        const src = p.image_url?.trim();
        const original =
          src && (/^\/(?![\/\\])/.test(src) || /^https:\/\//i.test(src));
        return (
          <Link
            key={p.slug || index}
            href={productLink(p)}
            prefetch={false}
            className="ux-record"
          >
            <div className={original ? "ux-photo is-packshot" : "ux-photo"}>
              <Image
                unoptimized
                fill
                src={original ? src : sceneFor(p.model)}
                alt={original ? p.name || "产品图" : "应用场景示意"}
              />
            </div>
            <div>
              <b className="ux-eyebrow">{p.model}</b>
              <h2>{p.name}</h2>
              <p>{p.subtitle || p.description}</p>
            </div>
            <span aria-hidden>↗</span>
          </Link>
        );
      })}
      {!shown.length && (
        <div className="ux-empty">
          {items.length ? (
            <>
              <p>没有匹配的产品。</p>
              <button
                className="ux-btn"
                onClick={() => {
                  setCategory("");
                  setFilter("");
                }}
              >
                清空筛选
              </button>
            </>
          ) : (
            <Link className="ux-btn" href="/inquiry">
              咨询产品选型 ↗
            </Link>
          )}
        </div>
      )}
    </section>
  );
}
