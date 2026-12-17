import LineFilm from "@/components/factory/LineFilm";
import Link from "next/link";
import Image from "next/image";
import Header from "@/components/XingyueyangHeader";
import Footer from "@/components/XingyueyangFooter";
import Hero from "@/components/xy4/Hero";
import Highlights from "@/components/xy4/Highlights";
import Spectra from "@/components/xy4/Spectra";
import FloatingAILauncher from "@/components/FloatingAILauncher";
export default function Home() {
  return (
    <div className="ux-home">
      <Header />
      <main>
        <Hero />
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
              <LineFilm />
            </div>
          </div>
        </section>
      </main>
      <Footer />
      <FloatingAILauncher />
    </div>
  );
}
