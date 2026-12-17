import Link from "next/link";
import Layout from "@/components/XingyueyangSiteLayout";
import IndustryExplorer from "@/components/xy6/IndustryExplorer";
import "@/components/xy6/explorer.css";

export const metadata = {
  title: "行业方案中心",
  alternates: { canonical: "/solutions" },
};

export default function Solutions() {
  return (
    <Layout>
      <main className="xy6-solutions" lang="zh-CN">
        <section className="ux-banner">
          <div className="ux-wrap">
            <div className="ux-eyebrow" lang="en">Industrial solutions</div>
            <h1>行业方案中心</h1>
            <p>选择所在行业，先找出需要解决的现场问题，再比较取样检测与在线监测的适用条件。</p>
            <div className="ux-actions">
              <Link className="ux-btn" prefetch={false} href="/power-plant">
                走进火电厂 <span aria-hidden>↗</span>
              </Link>
              <Link className="ux-btn" prefetch={false} href="/smart-factory">
                精密冲压仿真 <span aria-hidden>↗</span>
              </Link>
            </div>
          </div>
        </section>
        <IndustryExplorer />
      </main>
    </Layout>
  );
}
