import Genesis from "@/components/genesis/Genesis";
import Surface from "@/components/genesis/Surface";
import genesis from "@/components/genesis/genesis.module.css";
import Culture from "@/components/xy12/Culture";
import FieldLens from "@/components/xy11/FieldLens";
import Link from "next/link";
import Image from "next/image";
import Header from "@/components/XingyueyangHeader";
import Footer from "@/components/XingyueyangFooter";
import Highlights from "@/components/xy4/Highlights";
import Spectra from "@/components/xy4/Spectra";
import FloatingAILauncher from "@/components/FloatingAILauncher";
import { industries } from "@/lib/industries";
import styles from "@/components/xy6/entry.module.css";

export default function Home() {
  return (
    <div className={"ux-home " + genesis.home}>
      <Header />
      <main>
        <Genesis />
        <Surface />
        <FieldLens />
        <section className={styles.entry} aria-labelledby="industries-title">
          <div className="ux-wrap">
            <div className="ux-eyebrow">Industry solutions</div>
            <h2 id="industries-title">按行业选择监测方案</h2>
            <nav aria-labelledby="industries-title">
              {industries.map(({ id, name, scene }, i) => (
                <Link key={id} prefetch={false} href={`/solutions#${id}`}>
                  <span aria-hidden="true">0{i + 1}</span>
                  <strong>{name}</strong>
                  <small>{scene}</small>
                  <span aria-hidden="true">↗</span>
                </Link>
              ))}
            </nav>
          </div>
        </section>
        <Highlights />
        <Spectra />
        <section className="ux-field">
          <Image
            src="/xy5/plant.webp"
            style={{ objectPosition: "center 50%" }}
            alt=""
            fill
            unoptimized
          />
          <div className="ux-wrap">
            <div className="ux-eyebrow">Industrial applications</div>
            <h2>走进工业现场</h2>
            <p>
              从输煤皮带、送粉管道到机组油路，按测量对象和安装条件选择监测方案。
            </p>
            <div className="ux-actions" style={{ flexWrap: "wrap" }}>
              <Link className="ux-btn" prefetch={false} href="/power-plant">
                电厂导览 <span>↗</span>
              </Link>
              <Link
                className="ux-btn ux-plain"
                href="/smart-factory"
                prefetch={false}
              >
                智慧工厂 →
              </Link>
              <Link className="ux-btn ux-plain" href="/#spectra">光谱实验 →</Link>
            </div>
          </div>
        </section>
        <Culture />
      </main>
      <Footer />
      <FloatingAILauncher />
    </div>
  );
}

