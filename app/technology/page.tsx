import Link from "next/link";
import Layout from "@/components/XingyueyangSiteLayout";
import type { Metadata } from "next";
export const metadata: Metadata = {
  title: "技术中心 · 光谱原理与工业仿真",
  alternates: { canonical: "/technology" },
};
const articles = [
  [
    "01",
    "近红外光谱",
    "为什么不能直接把峰高当作水分？",
    "近红外光谱中的吸收带常有重叠，颗粒大小和样品表面状态也会影响测得的光谱。实际分析通常需要把一组有代表性的样品光谱与参考化验结果配对，建立校准模型，再用独立样品检验效果。",
    "准备不同批次的样品、参考方法和目标指标范围。",
  ],
  [
    "02",
    "红外光谱",
    "比较两张谱图时，应先确认什么？",
    "先确认样品状态、采样方式和背景是否一致。相同物质用不同方式采集，谱峰强度也可能不同。结合多个特征带的位置和形状进行判断，能减少只看单个峰带来的误解。",
    "记录样品形态、制样过程和背景采集条件。",
  ],
  [
    "03",
    "拉曼光谱",
    "为什么横轴显示的是位移？",
    "入射光照射样品后，少量散射光与分子交换能量。入射光和散射光的波数差称为拉曼位移，反映分子振动等信息。样品荧光可能掩盖较弱的拉曼峰。",
    "说明样品颜色、包装和需要区分的物质。",
  ],
  [
    "04",
    "产线仿真",
    "过程能力上升，综合良率也会升高吗？",
    "在冲压演示中，平面度采用单侧上限和滚动样本估算过程能力。覆膜失配也可能导致缺陷，平面度表现稳定并不能保证其他环节合格。",
    "在稳定生产时保存基准，切换到覆膜失配，对比两个指标。",
  ],
];
export default function Page() {
  return (
    <Layout>
      <main>
        <section className="ux-banner">
          <div className="ux-wrap">
            <div className="ux-eyebrow">Technical library</div>
            <h1>技术中心</h1>
            <p>从一张光谱，到一个工业测点。</p>
            <div className="ux-actions flex-wrap">
              <Link className="ux-btn" prefetch={false} href="/#spectra">
                交互光谱　↗
              </Link>
              <Link className="ux-btn" prefetch={false} href="/smart-factory">
                精密冲压仿真　↗
              </Link>
            </div>
          </div>
        </section>
        <section className="ux-wrap py-16">
          <h2 className="mb-8 text-3xl">技术问答</h2>
          {articles.map(([id, name, title, text, tip]) => (
            <details className="border-t border-stone-300 py-6 group" key={id}>
              <summary className="grid cursor-pointer items-center gap-3 md:grid-cols-[1fr_3fr_auto]">
                <span className="text-sm text-stone-600">
                  {id}　{name}
                </span>
                <strong className="text-xl font-medium">{title}</strong>
                <span className="hidden md:block group-open:rotate-45">＋</span>
              </summary>
              <div className="mt-6 leading-8 text-stone-600 md:ml-[25%] max-w-3xl">
                <p>{text}</p>
                <p className="my-5 border-l border-orange-800 pl-4">{tip}</p>
                <Link
                  prefetch={false}
                  className="text-stone-950 underline"
                  href={id === "04" ? "/smart-factory" : "/#spectra"}
                >
                  {id === "04" ? "打开冲压仿真" : "查看光谱示意"} ↗
                </Link>
              </div>
            </details>
          ))}
          <Link className="ux-btn mt-9" href="/power-plant" prefetch={false}>
            走进火电厂　→
          </Link>
        </section>
      </main>
    </Layout>
  );
}
