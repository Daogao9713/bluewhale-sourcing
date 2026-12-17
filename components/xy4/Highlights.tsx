"use client";
import { useEffect, useState } from "react";
import { Featured, type Product } from "./Catalog";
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
