import Header from "@/components/XingyueyangHeader";
import Footer from "@/components/XingyueyangFooter";
import Hero from "@/components/xy4/Hero";
import Removal from "@/components/cam/Removal";

export const metadata = {
  title: "以数为刃 · 曲面刀路实验室",
  alternates: { canonical: "/cam" },
};

export default function ImpellerLab() {
  return (
    <div className="ux-home">
      <Header />
      <main>
        <Hero />
        <Removal />
      </main>
      <Footer />
    </div>
  );
}
