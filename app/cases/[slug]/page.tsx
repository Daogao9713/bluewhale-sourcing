import { notFound } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import Layout from "@/components/XingyueyangSiteLayout";
import { publicCase } from "@/lib/cases/server";
import { getSafeImageUrl } from "@/lib/image-url";

export const dynamic = "force-dynamic";
export default async function CaseDetail({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const record = await publicCase(slug);
  if (!record) notFound();
  const src = getSafeImageUrl(record.image_url);
  return (
    <Layout>
      <main>
        <article className="ux-article">
          <Link href="/cases">← 工程案例</Link>
          <div className="ux-eyebrow">
            {[record.industry, record.location].filter(Boolean).join(" · ") ||
              "工程案例"}
          </div>
          <h1>{record.title}</h1>
          {record.summary && <p>{record.summary}</p>}
          {src && (
            <Image unoptimized src={src} alt="" width={1200} height={660} />
          )}
          {record.content && record.content !== record.summary && (
            <p>{record.content}</p>
          )}
          {record.related_product && <p>相关产品　{record.related_product}</p>}
          <Link className="ux-btn" href="/inquiry">
            咨询相似工况　↗
          </Link>
        </article>
      </main>
    </Layout>
  );
}
