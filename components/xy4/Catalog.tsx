"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { sceneFor } from "./picture";
import { productLink } from "./productLink";
import Comparison from "../xy7/Comparison";
import styles from "../xy7/comparison.module.css";
import { preparation } from "@/lib/product-comparison";

export type Product = {
  id?: string | number | null;
  model?: string | null;
  name?: string | null;
  slug?: string | null;
  category?: string | null;
  subtitle?: string | null;
  image_url?: string | null;
  description?: string | null;
  applications?: unknown;
  features?: unknown;
  specifications?: unknown;
};

const limit = 3;

export default function Catalog({ items }: { items: Product[] }) {
  const [filter, setFilter] = useState("");
  const [category, setCategory] = useState("");
  const [selection, setSelection] = useState<string[]>([]);
  const [checked, setChecked] = useState<string[]>([]);
  const catalog = items.map((product, index) => ({
    key: product.id != null ? "id:" + product.id : "row:" + index,
    product,
  }));
  const byKey = new Map(catalog.map(({ key, product }) => [key, product]));
  const activeKeys = selection.filter((key) => byKey.has(key));
  const selected = activeKeys.flatMap((key) => byKey.get(key) ?? []);

  function changeSelection(keys: string[]) {
    const remaining = keys.flatMap((key) => byKey.get(key) ?? []);
    const valid = preparation(remaining);
    setChecked((previous) => remaining.length ? previous.filter((task) => valid.includes(task)) : []);
    setSelection(keys);
  }

  function remove(index: number) {
    changeSelection(activeKeys.filter((_, i) => i !== index));
    document.getElementById(selected.length > 1 ? "comparison" : "products-list")?.focus();
  }

  const categories = Array.from(
    new Set(items.map((p) => p.category?.trim() || "").filter(Boolean)),
  );
  const normalize = (s: string) => s.toLowerCase().replace(/[\s-]/g, "");
  const shown = catalog.filter(
    ({ product: p }) =>
      (!category || category === p.category?.trim()) &&
      normalize(
        [p.model, p.name, p.category, p.subtitle, p.description].join(" "),
      ).includes(normalize(filter)),
  );
  return (
    <section className={`ux-wrap ux-list ${styles.catalog}`} id="products-list" tabIndex={-1}>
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
      {items.length > 0 && (
        <div className={styles.bar}>
          <span role="status" aria-atomic="true">
            产品对比　<strong>{selected.length} / {limit}</strong>
            {selected.length === limit && " 已满"}
          </span>
          {!selected.length ? (
            <span>选择产品，生成现场准备清单</span>
          ) : (
            <>
              <button type="button" onClick={() => {
                document.getElementById("products-list")?.focus();
                changeSelection([]);
              }}>清空</button>
              <a href="#comparison">查看对比 ↓</a>
            </>
          )}
        </div>
      )}
      {shown.map(({ product: p, key }) => {
        const active = selection.includes(key);
        const src = p.image_url?.trim();
        const original =
          src && (/^\/(?![\/\\])/.test(src) || /^https:\/\//i.test(src));
        return (
          <div key={key} className={styles.record}>
            <Link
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
            <button
              type="button"
              aria-pressed={active}
              disabled={!active && selected.length >= limit}
              onClick={() => changeSelection(active
                ? activeKeys.filter((item) => item !== key)
                : [...activeKeys, key])}
            >
              {active ? "取消对比" : "加入对比"}
              <span className="sr-only"> {p.model} {p.name}</span>
            </button>
          </div>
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
      {selected.length > 0 && (
        <Comparison items={selected} checked={checked} onCheck={setChecked} onRemove={remove} />
      )}
    </section>
  );
}
