"use client";
import { useState } from "react";
import Link from "next/link";
const bands = [
  {
    title: "近红外",
    range: [900, 2500],
    unit: "nm",
    axis: "波长",
    y: "相对吸光度",
    text: "观察样品对不同波长近红外光的吸收。配合参考样品和校准模型，可以分析水分等指标。",
    peaks: [
      [1200, 42, 0.24],
      [1450, 62, 0.6],
      [1730, 45, 0.22],
      [1940, 60, 0.9],
      [2160, 35, 0.33],
      [2300, 55, 0.47],
    ],
  },
  {
    title: "中红外",
    range: [4000, 400],
    unit: "cm⁻¹",
    axis: "波数",
    y: "相对吸光度",
    text: "分子中的化学键会吸收特定波段的红外光。对比特征峰和指纹区，可以识别样品中的官能团。",
    peaks: [
      [3370, 210, 0.67],
      [2980, 34, 0.43],
      [2880, 39, 0.36],
      [1715, 32, 0.84],
      [1450, 40, 0.32],
      [1230, 41, 0.5],
      [1100, 24, 0.74],
      [990, 28, 0.43],
      [760, 30, 0.34],
    ],
  },
  {
    title: "拉曼",
    range: [200, 2000],
    unit: "cm⁻¹",
    axis: "拉曼位移",
    y: "相对强度",
    text: "激光照射样品后，少量散射光的频率会发生变化。拉曼位移能反映物质的分子振动特征。",
    peaks: [
      [415, 14, 0.23],
      [619, 8, 0.35],
      [799, 10, 0.27],
      [1002, 10, 0.92],
      [1156, 10, 0.54],
      [1310, 9, 0.2],
      [1450, 13, 0.36],
      [1601, 9, 0.71],
    ],
  },
];
export default function Spectra() {
  const [index, pick] = useState(0);
  const [cursor, move] = useState(65);
  const {
    range: [min, max],
    peaks,
    unit,
    axis,
    y,
    text,
  } = bands[index];
  function at(p: number) {
    const x = min + (max - min) * p;
    const v = peaks.reduce(
      (s, [mid, width, h]) => s + h * Math.exp(-0.5 * ((x - mid) / width) ** 2),
      0.045 + 0.008 * Math.sin(p * 76),
    );
    return { x: Math.round(x), v, y: 185 - v * 165 };
  }
  const curve = Array.from(
    { length: 641 },
    (_, i) => i + "," + at(i / 640).y.toFixed(2),
  ).join(" ");
  const point = at(cursor / 100);
  return (
    <section id="spectra" className="ux-spectra">
      <div className="ux-wrap ux-duo">
        <div>
          <div className="ux-eyebrow">Spectroscopy</div>
          <h2>光谱分析</h2>
          <div className="ux-tabs">
            {bands.map((b, i) => (
              <button
                key={b.title}
                aria-pressed={i === index}
                onClick={() => {
                  pick(i);
                  move([65, 63.5, 44.5][i]);
                }}
              >
                {b.title}
              </button>
            ))}
          </div>
          <p>{text}</p>
          <Link
            href="/technology"
            prefetch={false}
            className="ux-textlink"
            style={{ marginRight: 28 }}
          >
            技术原理　↗
          </Link>
          <Link href="/inquiry" prefetch={false} className="ux-textlink">
            咨询检测方案　↗
          </Link>
        </div>
        <figure>
          <figcaption>
            原理示意 · 模拟数据{" "}
            <output>
              {axis} {point.x} {unit}　{y} {point.v.toFixed(2)}
            </output>
          </figcaption>
          <div className="ux-plot">
            <svg
              viewBox="0 0 640 190"
              preserveAspectRatio="none"
              aria-label={bands[index].title + "模拟光谱"}
              role="img"
            >
              <defs>
                <linearGradient id="ux-spectrum" x2="0" y2="1">
                  <stop stopColor="#c9b8ff" stopOpacity=".6" />
                  <stop offset="1" stopColor="#806ccc" stopOpacity="0" />
                </linearGradient>
              </defs>
              <polygon
                points={"0,190 " + curve + " 640,190"}
                fill="url(#ux-spectrum)"
              />
              <polyline
                points={curve}
                stroke="#d4c6ff"
                strokeWidth="2"
                vectorEffect="non-scaling-stroke"
                fill="none"
              />
            </svg>
            <i style={{ left: cursor + "%" }}>
              <b style={{ top: (point.y / 190) * 100 + "%" }} />
            </i>
            <input
              type="range"
              min="0"
              max="100"
              step=".1"
              aria-label={"移动光谱游标，" + axis}
              aria-valuetext={
                point.x + " " + unit + " " + y + point.v.toFixed(2)
              }
              value={cursor}
              onChange={(e) => move(e.target.valueAsNumber)}
            />
          </div>
          <div className="ux-axis">
            {[0, 0.25, 0.5, 0.75, 1].map((t) => (
              <span key={t}>{at(t).x}</span>
            ))}
          </div>
          <small>
            拖动游标查看曲线　·　{axis} ({unit})
          </small>
        </figure>
      </div>
    </section>
  );
}
