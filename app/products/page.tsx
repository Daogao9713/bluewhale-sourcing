import { points } from "@/components/xy5/points";
import Layout from "@/components/XingyueyangSiteLayout";
import Catalog, { type Product } from "@/components/xy4/Catalog";
import { publicProducts } from "@/lib/products/server";
import Link from "next/link";
export const dynamic = "force-dynamic";
export default async function Products() {
  const items = (await publicProducts().catch(() => null)) as Product[] | null;
  return (
    <Layout>
      <main className="ux-products">
        <section className="ux-banner">
          <div className="ux-wrap">
            <div className="ux-eyebrow">Product systems</div>
            <h1>产品中心</h1>
            <p>科学仪器与智能工业在线监测系统</p>
          </div>
        </section>
        <details className="ux-wrap my-8">
          <summary className="cursor-pointer py-4 border-y border-black/20">
            按现场测点比较煤电产品　＋
          </summary>
          <div className="grid gap-6 py-6 md:grid-cols-3">
            {points.map((s) =>
              s.item ? (
                <article key={s.id} className="border-l border-black/25 px-5">
                  <strong>
                    {s.item.model}　{s.name}
                  </strong>
                  <p className="my-3">{s.item.name}</p>
                  <p className="mb-5 text-sm text-stone-600 leading-7">
                    {s.prepare.join(" · ")}
                  </p>
                  <Link prefetch={false} href={"/power-plant#" + s.id}>
                    查看测点 ↗
                  </Link>
                  　
                  <Link prefetch={false} href={"/inquiry?point=" + s.id}>
                    咨询 ↗
                  </Link>
                </article>
              ) : null,
            )}
          </div>
        </details>
        {items ? (
          <Catalog items={items} />
        ) : (
          <div className="ux-empty">
            <p>产品目录暂时无法加载。</p>
            <Link className="ux-btn" href="/contact">
              联系技术团队 ↗
            </Link>
          </div>
        )}
      </main>
    </Layout>
  );
}
