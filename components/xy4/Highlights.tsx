"use client";
import { useEffect, useState } from "react";
import type { Product } from "./Catalog";
import { productLink } from "./productLink";
import { sceneFor } from "./picture";
import Image from "next/image";
import Link from "next/link";

export default function Highlights() {
  const [items, update] = useState<Product[] | null>(null);
  const [failed, fail] = useState(false);
  const [attempt, retry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    const timer = setTimeout(() => controller.abort(), 8000);
    fetch("/api/products?featured=1", { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw Error();
        const data = await response.json();
        const rows = data.products ?? data.data ?? data;
        if (!Array.isArray(rows)) throw Error();
        if (active) update(rows.filter((p) => p && typeof p.name === "string"));
      })
      .catch(() => {
        if (active) fail(true);
      })
      .finally(() => clearTimeout(timer));
    return () => {
      active = false;
      controller.abort();
      clearTimeout(timer);
    };
  }, [attempt]);
  if (failed)
    return (
      <div className="ux-retry" role="status">
        暂时无法载入精选产品　
        <button
          onClick={() => {
            fail(false);
            retry(attempt + 1);
          }}
        >
          重试
        </button>
        　<Link href="/products">产品中心 ↗</Link>
      </div>
    );
  return items ? (
    <Featured items={items} />
  ) : (
    <div className="ux-retry" role="status">
      <Link href="/products">浏览产品中心　→</Link>
    </div>
  );
}

function Featured({ items }: { items: Product[] }) {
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
