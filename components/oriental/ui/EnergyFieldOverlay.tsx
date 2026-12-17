"use client";

import Link from "next/link";
import Image from "next/image";

const NODES = [
  {
    code: "NC-300",
    title: "入炉煤煤质在线监测系统",
    zone: "燃料输送侧 · 输煤皮带",
    photo: "/photography/coal/nc300-coal-conveyor.webp",
    accent: "#ED9F45",
    desc: "面向火电输煤系统，实时感知入炉煤品质与水分/热值波动趋势。",
  },
  {
    code: "NC-500",
    title: "风粉在线监测系统",
    zone: "一次风管 · 锅炉燃烧侧",
    photo: "/photography/pipeline/nc500-pulverized-pipe.webp",
    accent: "#AF8AFF",
    desc: "连续追踪风粉管道颗粒流动与风煤配比状态，辅助燃烧精细化控制。",
  },
  {
    code: "NC-700",
    title: "润滑油在线监测系统",
    zone: "汽轮机组 · 传动润滑侧",
    photo: "/photography/lubrication/nc700-oil-bearing.webp",
    accent: "#B07846",
    desc: "持续监测大型旋转机械润滑油液品质与磨损特征，预防非计划停机。",
  },
];

export default function EnergyFieldOverlay() {
  return (
    <section
      id="scene-energy"
      className="oi-carbon-surface relative z-10 overflow-hidden border-t border-[#E4E6EA]/15 py-24 text-[#E4E6EA] lg:py-32"
    >
      {/* Cinematic Industrial Field Concept Photography Backdrop */}
      <div className="pointer-events-none absolute inset-0 z-0 opacity-35">
        <Image
          src="/photography/energy/thermal-power-field.webp"
          alt="能源工业汽轮机与光学监测概念场景"
          fill
          sizes="100vw"
          className="object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#08090C] via-[#08090C]/70 to-[#050609]" />
      </div>

      {/* Diagonal Spectral Purple Scanline */}
      <div
        aria-hidden="true"
        className="oi-scanline pointer-events-none absolute inset-y-0 left-0 z-10 w-[2px] bg-gradient-to-b from-transparent via-[#AF8AFF] to-transparent shadow-[0_0_28px_5px_rgba(175,138,255,0.5)]"
      />

      <div className="relative z-20 mx-auto max-w-[1440px] px-4 sm:px-8">
        <div className="grid gap-8 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-7">
            <div className="oi-font-mono flex items-center gap-3 text-[12px] tracking-[0.22em] text-[#A8A9A5]">
              <span className="text-[#ED9F45]">SCENE 04</span>
              <span>/</span>
              <span>POWER &amp; ENERGY INDUSTRIAL FIELD</span>
            </div>
            <h2 className="oi-font-serif mt-4 text-[clamp(2rem,4.6vw,4.25rem)] font-medium leading-[1.1] text-[#FAFAF7]">
              感知工业运行的每一次变化。
            </h2>
          </div>
          <div className="lg:col-span-5">
            <p className="text-[15px] leading-relaxed text-[#C4C7CE]">
              从精密加工延续至大型能源工业现场——汽轮机转子、铜质绕组、输煤皮带与风粉管道之中，光学监测节点构成连续可量化的工业神经脉络。
            </p>
            <div className="oi-font-mono mt-3 text-[11px] tracking-[0.14em] text-[#ED9F45]">
              CONCEPT INDUSTRIAL PHOTOGRAPHY · 点击节点进入对应产品方案
            </div>
          </div>
        </div>

        {/* 3 Industrial Monitoring Nodes with Concept Photography */}
        <div className="mt-12 grid gap-px bg-[#E4E6EA]/15 lg:grid-cols-3">
          {NODES.map((node) => (
            <Link
              key={node.code}
              href="/products"
              className="group flex flex-col justify-between bg-[#08090C]/90 transition-colors hover:bg-[#12141D]"
            >
              <div className="relative h-[210px] w-full overflow-hidden border-b border-[#E4E6EA]/12">
                <Image
                  src={node.photo}
                  alt={node.title}
                  fill
                  sizes="(max-width: 1024px) 100vw, 33vw"
                  className="object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#08090C] via-transparent to-transparent" />
                <div className="oi-font-mono absolute left-4 top-3 bg-[#08090C]/80 px-2.5 py-1 text-[10px] tracking-[0.16em] text-[#E4E6EA]">
                  {node.zone}
                </div>
              </div>

              <div className="flex flex-1 flex-col justify-between p-6">
                <div>
                  <div className="flex items-baseline justify-between">
                    <span
                      className="oi-font-mono text-3xl font-semibold tracking-tight"
                      style={{ color: node.accent }}
                    >
                      {node.code}
                    </span>
                    <span className="oi-font-mono text-sm text-[#AF8AFF] transition-transform group-hover:translate-x-0.5">
                      ↗
                    </span>
                  </div>
                  <h3 className="mt-2 text-[17px] font-medium text-[#FAFAF7]">
                    {node.title}
                  </h3>
                  <p className="mt-2.5 text-[13px] leading-relaxed text-[#A8A9A5]">
                    {node.desc}
                  </p>
                </div>

                <div className="oi-font-mono mt-6 border-t border-[#E4E6EA]/12 pt-3 text-[11px] tracking-[0.14em] text-[#72767A] group-hover:text-[#AF8AFF]">
                  进入 {node.code} 技术与产品目录 →
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
