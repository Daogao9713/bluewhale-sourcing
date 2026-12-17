import Layout from "@/components/XingyueyangSiteLayout";
import Link from "next/link";
import { company } from "@/lib/xingyueyang";

const questions: Record<string, string> = {
  炼油: "要分析哪种油品？请说明取样点、温度范围，以及目前使用的实验室参照方法。",
  化工: "原料、反应过程还是成品？请提供样品状态、目标组分和预期的分析周期。",
  煤电: "关注入炉煤、风粉输送还是机组润滑？请说明测点位置、安装空间和现场通信要求。",
  制药: "需要鉴别原料还是跟踪混合过程？请说明样品形态和已有的检验流程。",
  烟草: "从原料到加工环节，请说明希望跟踪的指标、物料形态和输送速度。",
  农业: "请说明作物品种、含水范围、样品处理方式和检测地点。",
};
export default function Solutions() {
  return (
    <Layout>
      <main>
        <section className="ux-banner text-white">
          <div className="ux-wrap">
            <div className="ux-eyebrow">Industrial solutions</div>
            <h1>行业方案</h1>
            <p>从取样位置、物料特性和检测频率出发，确定在线或离线分析方式。</p>
            <div className="ux-actions" style={{ flexWrap: "wrap" }}>
              <Link className="ux-btn" prefetch={false} href="/power-plant">
                走进火电厂　↗
              </Link>
              <Link className="ux-btn" prefetch={false} href="/smart-factory">
                精密冲压仿真　↗
              </Link>
            </div>
          </div>
        </section>
        <section className="ux-wrap ux-sectors">
          <h2>技术沟通前，准备哪些现场信息？</h2>
          {company.industries.map((name) => (
            <div key={name}>
              <h3>{name}</h3>
              <p>{questions[name] || "请说明检测对象、现场条件和测量要求。"}</p>
              <Link
                href={"/inquiry?industry=" + encodeURIComponent(name)}
                prefetch={false}
                aria-label={name + "项目咨询"}
              >
                项目咨询 ↗
              </Link>
            </div>
          ))}
        </section>
      </main>
    </Layout>
  );
}
