"use client";

import { useMemo, useState } from "react";

type TechKey = "nir" | "ir" | "raman";

interface TechProfile {
  key: TechKey;
  label: string;
  en: string;
  axisUnit: string;
  range: [number, number];
  summary: string;
  peaks: Array<{ pos: number; amp: number; width: number; tag: string }>;
}

const PROFILES: Record<TechKey, TechProfile> = {
  nir: {
    key: "nir",
    label: "近红外光谱",
    en: "NEAR-INFRARED (NIR)",
    axisUnit: "nm",
    range: [900, 2500],
    summary:
      "光束经准直镜组照射被测物料，捕捉分子含氢基团倍频与合频吸收特征，适用于快速无损在线监测。",
    peaks: [
      { pos: 0.24, amp: 0.58, width: 0.045, tag: "O-H / C-H 二级倍频区" },
      { pos: 0.52, amp: 0.85, width: 0.055, tag: "水分特征吸收带" },
      { pos: 0.78, amp: 0.66, width: 0.05, tag: "组合频吸收区" },
    ],
  },
  ir: {
    key: "ir",
    label: "红外光谱",
    en: "MID-INFRARED (IR)",
    axisUnit: "cm⁻¹",
    range: [400, 4000],
    summary:
      "基于分子基频振动吸收形成高辨识度特征指纹，用于成分定性定量分析及工业油液/气体在线监测。",
    peaks: [
      { pos: 0.18, amp: 0.74, width: 0.032, tag: "指纹区特征峰" },
      { pos: 0.44, amp: 0.91, width: 0.028, tag: "C=O 伸缩振动带" },
      { pos: 0.74, amp: 0.64, width: 0.038, tag: "C-H 伸缩振动带" },
    ],
  },
  raman: {
    key: "raman",
    label: "拉曼光谱",
    en: "RAMAN SCATTERING",
    axisUnit: "cm⁻¹",
    range: [200, 3200],
    summary:
      "单色激光激发非弹性散射，通过拉曼频移解析分子结构信息，适合复杂工业介质的高分辨识别。",
    peaks: [
      { pos: 0.28, amp: 0.88, width: 0.018, tag: "晶格与骨架散射峰" },
      { pos: 0.56, amp: 0.77, width: 0.02, tag: "特征拉曼位移峰" },
      { pos: 0.81, amp: 0.55, width: 0.022, tag: "高波数振动峰" },
    ],
  },
};

export default function SpectroscopyOverlay() {
  const [tech, setTech] = useState<TechKey>("nir");
  const [cursorRatio, setCursorRatio] = useState(0.52);
  const profile = PROFILES[tech];

  const { pathD, cursorVal, cursorIntensity, nearestPeak } = useMemo(() => {
    const W = 900;
    const H = 220;
    const samples = 180;

    const evalY = (u: number) => {
      let y = 0.08 + 0.025 * Math.sin(u * Math.PI * 5);
      for (const p of profile.peaks) {
        const d = (u - p.pos) / p.width;
        y += p.amp * Math.exp(-0.5 * d * d);
      }
      return Math.min(0.96, y);
    };

    const pts: string[] = [];
    for (let i = 0; i <= samples; i++) {
      const u = i / samples;
      const x = u * W;
      const y = H - evalY(u) * (H - 36) - 18;
      pts.push(`${i === 0 ? "M" : "L"} ${x.toFixed(1)} ${y.toFixed(1)}`);
    }

    const val = Math.round(
      profile.range[0] + cursorRatio * (profile.range[1] - profile.range[0])
    );
    const intensity = evalY(cursorRatio);

    let closest = profile.peaks[0];
    let minDist = Infinity;
    for (const p of profile.peaks) {
      const dist = Math.abs(p.pos - cursorRatio);
      if (dist < minDist) {
        minDist = dist;
        closest = p;
      }
    }

    return {
      pathD: pts.join(" "),
      cursorVal: val,
      cursorIntensity: intensity,
      nearestPeak: minDist < 0.09 ? closest.tag : "连续基线扫描区",
    };
  }, [profile, cursorRatio]);

  return (
    <section
      id="scene-optical"
      className="relative z-10 border-t border-[#E4E6EA]/15 bg-[#050609]/85 py-24 text-[#E4E6EA] backdrop-blur-[2px] lg:py-32"
    >
      <div className="mx-auto max-w-[1440px] px-4 sm:px-8">
        <div className="grid gap-8 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-7">
            <div className="oi-font-mono flex items-center gap-3 text-[12px] tracking-[0.22em] text-[#A8A9A5]">
              <span className="text-[#AF8AFF]">SCENE 05</span>
              <span>/</span>
              <span>MICROSCOPIC SPECTROSCOPY &amp; OPTICAL PATH</span>
            </div>
            <h2 className="oi-font-serif mt-4 text-[clamp(2rem,4.6vw,4.25rem)] font-medium leading-[1.1] text-[#FAFAF7]">
              让不可见的信息变得可测量。
            </h2>
          </div>
          <div className="flex flex-wrap gap-2 lg:col-span-5 lg:justify-end">
            {(Object.values(PROFILES) as TechProfile[]).map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => setTech(item.key)}
                className={`oi-font-mono border px-4 py-2 text-[12px] tracking-[0.1em] transition-colors ${
                  tech === item.key
                    ? "border-[#AF8AFF] bg-[#7952D6]/25 text-white"
                    : "border-[#E4E6EA]/20 text-[#A8A9A5] hover:border-[#E4E6EA]/50 hover:text-white"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-10 border border-[#E4E6EA]/15 bg-[#08090C]/92 p-5 sm:p-8">
          <div className="oi-font-mono mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[#E4E6EA]/12 pb-3 text-[11px] tracking-[0.14em]">
            <span className="text-[#AF8AFF]">{profile.en}</span>
            <span className="border border-[#ED9F45]/40 bg-[#ED9F45]/10 px-2.5 py-0.5 text-[#ED9F45]">
              示意数据 / ILLUSTRATIVE SPECTRUM (非实测报告)
            </span>
          </div>

          <p className="max-w-3xl text-[14px] leading-relaxed text-[#A8A9A5]">
            {profile.summary}
          </p>

          <div className="mt-6 border border-[#E4E6EA]/12 bg-[#050609] p-4">
            <svg
              viewBox="0 0 900 220"
              className="w-full"
              role="img"
              aria-label={`${profile.label}示意光谱曲线`}
            >
              {[55, 110, 165].map((y) => (
                <line
                  key={y}
                  x1="0"
                  y1={y}
                  x2="900"
                  y2={y}
                  stroke="rgba(228,230,234,0.08)"
                />
              ))}
              {[150, 300, 450, 600, 750].map((x) => (
                <line
                  key={x}
                  x1={x}
                  y1="0"
                  x2={x}
                  y2="220"
                  stroke="rgba(228,230,234,0.08)"
                />
              ))}

              <path d={pathD} fill="none" stroke="#AF8AFF" strokeWidth="2.1" />
              <path
                d={pathD}
                fill="none"
                stroke="#E4E6EA"
                strokeWidth="0.7"
                opacity="0.7"
              />

              <line
                x1={cursorRatio * 900}
                y1="0"
                x2={cursorRatio * 900}
                y2="220"
                stroke="#ED9F45"
                strokeWidth="1.2"
                strokeDasharray="4 3"
              />
              <circle
                cx={cursorRatio * 900}
                cy={220 - cursorIntensity * 184 - 18}
                r="5"
                fill="#FAFAF7"
                stroke="#7952D6"
                strokeWidth="2"
              />
            </svg>

            <div className="mt-4 grid gap-4 border-t border-[#E4E6EA]/12 pt-4 sm:grid-cols-12 sm:items-center">
              <div className="sm:col-span-6">
                <label className="oi-font-mono mb-1.5 block text-[11px] tracking-[0.14em] text-[#A8A9A5]">
                  拖动光谱游标观察波段特征
                </label>
                <input
                  type="range"
                  min={2}
                  max={98}
                  value={Math.round(cursorRatio * 100)}
                  onChange={(e) => setCursorRatio(Number(e.target.value) / 100)}
                  className="w-full accent-[#AF8AFF]"
                />
              </div>
              <div className="oi-font-mono grid grid-cols-2 gap-4 text-[12px] sm:col-span-6">
                <div className="border-l border-[#E4E6EA]/15 pl-3">
                  <div className="text-[10px] text-[#72767A]">CURSOR BAND</div>
                  <div className="mt-0.5 text-[#FAFAF7]">
                    {cursorVal} {profile.axisUnit}
                  </div>
                </div>
                <div className="border-l border-[#E4E6EA]/15 pl-3">
                  <div className="text-[10px] text-[#72767A]">FEATURE ZONE</div>
                  <div className="mt-0.5 text-[#AF8AFF]">{nearestPeak}</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
