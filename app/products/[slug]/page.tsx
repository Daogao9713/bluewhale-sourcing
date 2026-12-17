import { points } from "@/components/xy5/points";
import { sceneFor } from "@/components/xy4/picture";
import Footer from "@/components/XingyueyangFooter";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import XingyueyangHeader from "@/components/XingyueyangHeader";
import { publicProduct } from "@/lib/products/server";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = await publicProduct(slug);

  if (!product) {
    return {
      title: "产品未找到",
      robots: {
        index: false,
        follow: false,
      },
    };
  }

  const title = [product.model, product.name].filter(Boolean).join(" ");

  const description =
    product.subtitle ||
    product.description ||
    `${title}，江苏星玥阳科技有限公司工业在线监测产品。`;

  return {
    title,

    description,

    alternates: {
      canonical: `/products/${slug}`,
    },

    openGraph: {
      type: "website",
      url: `/products/${slug}`,
      title,
      description,

      ...(product.image_url
        ? {
            images: [
              {
                url: product.image_url,
                alt: title,
              },
            ],
          }
        : {}),
    },
  };
}

export default async function Page({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const p = await publicProduct(slug);

  if (!p) notFound();
  const specs = Object.entries(p.specifications || {}).filter(
    ([, v]) =>
      typeof v === "number" || (typeof v === "string" && v.trim().length > 0),
  );

  const point = points.find(
    (t) =>
      t.item &&
      t.item.model.replace("-", "") ===
        p.model?.toUpperCase().replace(/[-\s]/g, ""),
  );
  return (
    <div className="ux-detail">
      <main className="min-h-[65vh]">
        <XingyueyangHeader />
        <section className="mx-auto max-w-7xl px-5 py-16 lg:px-8">
          <Link href="/products" className="text-sm text-slate-500">
            ← 产品中心
          </Link>
          <div className="mt-10 grid items-center gap-12 lg:grid-cols-2">
            <div className="aspect-[4/3] !rounded-none bg-[#eef0f2]">
              {p.image_url ? (
                <Image
                  unoptimized
                  src={p.image_url}
                  width={960}
                  height={720}
                  className="h-full w-full object-contain p-8"
                  alt={p.name || ""}
                />
              ) : (
                <figure className="relative h-full">
                  <Image
                    unoptimized
                    fill
                    className="object-cover"
                    alt="工业应用场景示意"
                    src={sceneFor(p.model)}
                  />
                  <figcaption className="absolute bottom-0 left-0 bg-black/75 px-3 py-2 text-xs text-white">
                    应用场景示意
                  </figcaption>
                </figure>
              )}
            </div>

            <div>
              <p className="text-xs tracking-[.2em] text-amber-600">
                {p.category || "INDUSTRIAL SYSTEM"}
              </p>
              <h1 className="mt-4 text-4xl sm:text-6xl font-semibold tracking-[-.055em]">
                {p.model}
              </h1>
              <h2 className="mt-3 text-2xl">{p.name}</h2>
              {p.subtitle && (
                <p className="mt-5 text-lg text-slate-500">{p.subtitle}</p>
              )}
              <p className="mt-7 leading-8 text-slate-600">{p.description}</p>
              <Link
                href={point ? "/inquiry?point=" + point.id : "/contact"}
                className="mt-8 inline-block !rounded-none bg-[#141225] px-6 py-3 text-sm font-semibold !text-white transition hover:bg-[#162235]"
              >
                咨询技术方案
              </Link>{" "}
              {point && (
                <Link
                  prefetch={false}
                  className="ml-5 inline-block my-4"
                  href={"/power-plant#" + point.id}
                >
                  查看电厂测点 ↗
                </Link>
              )}
            </div>
          </div>
          {p.features?.length || p.applications?.length ? (
            <div className="mt-14 grid gap-5 lg:grid-cols-2">
              <div className="!rounded-none bg-slate-950 p-8 text-white">
                <p className="text-xs tracking-[.18em] text-amber-400">
                  FEATURES
                </p>
                <h3 className="mt-3 text-2xl font-semibold">核心特点</h3>
                <div className="mt-6 space-y-3">
                  {(p.features || []).length ? (
                    (p.features || []).map((x: string, i: number) => (
                      <div
                        key={i}
                        className="border-t border-white/10 py-3 text-sm text-slate-300"
                      >
                        {String(i + 1).padStart(2, "0")} · {x}
                      </div>
                    ))
                  ) : (
                    <p className="text-sm text-slate-500">
                      具体配置请联系技术团队。
                    </p>
                  )}
                </div>
              </div>

              <div className="xy-glass-panel !rounded-none p-6 lg:p-8">
                <p className="text-xs tracking-[.18em] text-amber-600">
                  APPLICATIONS
                </p>
                <h3 className="mt-3 text-2xl font-semibold">应用场景</h3>
                <div className="mt-6 flex flex-wrap gap-2">
                  {(p.applications || []).length ? (
                    (p.applications || []).map((x: string) => (
                      <span
                        key={x}
                        className="!rounded-none bg-slate-100 px-4 py-2 text-sm"
                      >
                        {x}
                      </span>
                    ))
                  ) : (
                    <p className="text-sm text-slate-400">
                      请联系技术团队确认现场条件。
                    </p>
                  )}
                </div>
              </div>
            </div>
          ) : null}
          {specs.length > 0 && (
            <section className="ux-spec">
              <h3>技术参数</h3>
              <dl>
                {specs.map(([label, value]) => (
                  <div key={label}>
                    <dt>{label}</dt>
                    <dd>{String(value)}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}
        </section>
      </main>
      <Footer />
    </div>
  );
}
