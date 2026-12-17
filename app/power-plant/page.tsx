import type { Metadata } from "next";
import Header from "@/components/XingyueyangHeader";
import Footer from "@/components/XingyueyangFooter";
import Plant from "@/components/xy5/Plant";
export const metadata: Metadata = {
  title: "火电厂交互导览 · 现场测点",
  description:
    "沿输煤、制粉、燃烧、汽轮机、发电五个环节，了解煤质、风粉和润滑油在线监测。",
  alternates: { canonical: "/power-plant" },
  openGraph: {
    url: "/power-plant",
    title: "星玥阳 · 火电厂交互导览",
    images: ["/xy5/plant.webp"],
  },
};
export default function Page() {
  return (
    <>
      <Header />
      <Plant />
      <Footer />
    </>
  );
}
