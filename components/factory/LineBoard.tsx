import { useState } from "react";
import {
  stations,
  processModel,
  formatTime,
  controls,
  type FactoryState,
} from "@/lib/factory/simulation";

export function focusStation(state: FactoryState) {
  const { params: p, metrics: m } = state;
  if (state.wear) return [5, "模具磨损 · 检查冲裁刃口"] as const;
  if (
    state.buffer > 10 ||
    p.unloader < Math.min(p.speed, p.loader, p.marking, 4 * p.leveler)
  )
    return [6, "下料受限 · 检查机械手与缓冲区"] as const;
  if (processModel(p).filmError > 0.08)
    return [3, "覆膜失配 · 核对送料线速"] as const;
  if (p.leveler / 0.25 < p.speed) return [1, "整平送料限制产能"] as const;
  if (p.marking < p.speed) return [4, "打码能力低于冲压节拍"] as const;
  if (p.loader < p.speed) return [5, "上料机械手限制产能"] as const;
  if (p.speed > 85) return [5, "高速冲压 · 关注毛刺与平面度"] as const;
  if (p.cleaning < p.speed / 4) return [2, "擦洁更新低于模拟需求"] as const;
  if (m.burr > 1 || m.cpk < 1.33 || m.yieldRate < 98.5)
    return [5, "质量波动 · 核查冲压节拍与 AOI"] as const;
  return [-1, state.running ? "各工序协调运行" : "仿真暂停"] as const;
}
const equipment = [
  <g key="coil">
    <circle r="38" cy="6" />
    <circle r="27" cy="6" />
    <circle r="10" cy="6" fill="currentColor" />
    <path d="M-15 44L0 6L15 44Z" />
  </g>,
  <g key="level">
    <rect x="-39" y="-24" width="78" height="65" />
    {[-23, 0, 23].map((x) => (
      <g key={x}>
        <circle cx={x} cy="-5" r="10" />
        <circle cx={x} cy="20" r="10" />
      </g>
    ))}
  </g>,
  <g key="wipe">
    <path d="M-36 45V-42H36V45M-29-27H29V1H-29Z" />
    <circle cx="-19" cy="19" r="11" />
    <circle cx="19" cy="19" r="11" />
  </g>,
  <g key="film">
    <path d="M-36 44V-40H36V44M-20-24L15 10H46" />
    <circle cx="-16" cy="-23" r="16" />
    <circle cx="14" cy="1" r="10" />
    <circle cx="14" cy="24" r="10" />
  </g>,
  <g key="mark">
    <path d="M-34 45V-42H18V-30H-23V45Z" />
    <path d="M-6-30H21V-10L15-5H1L-6-10ZM8-5V16M-17 16H31V24H-17Z" />
  </g>,
  <g key="press">
    <path d="M-42 44V-64H42V44H30V-31H-30V44ZM-26 20H26V43H-26Z" />
    <path className="line-ram" d="M-11-31H11V-9H25V6H-25V-9H-11Z" />
    <path d="M-28-52H12M-28-45H12" />
  </g>,
  <g key="inspect">
    <path d="M-39 44V-44H39V44M-30 18H30V28H-30Z" />
    <path d="M-15-44H15V-20H-15ZM-9-20H9V-12H-9Z" />
    <path strokeDasharray="3 3" d="M-8-12L-24 18H24L8-12Z" />
  </g>,
];
type Props = {
  state: FactoryState;
  selected: number;
  select: (s: number) => void;
};
export function LineBoard({ state, selected, select }: Props) {
  const [issue] = focusStation(state);
  return (
    <div className="line-map" data-running={state.running}>
      <div>
        <span>UT / SUS</span>
        <span>
          {state.running ? state.metrics.throughput.toFixed(0) : 0} 件/min
        </span>
      </div>
      <svg viewBox="0 0 800 226" aria-label="精密冲压产线工序示意">
        <path d="M14 157H786M26 165H775" stroke="#b3bcd0" />
        <path
          className="line-feed"
          d="M16 161H786"
          stroke="#ffca80"
          strokeWidth="3"
          strokeDasharray="13 15"
        />
        {stations.map((s, i) => (
          <g
            key={i}
            onClick={() => select(i)}
            transform={"translate(" + (68 + i * 111) + " 112)"}
            color={
              issue === i ? "#ff9565" : selected === i ? "#ecdcff" : "#9faec5"
            }
          >
            <rect
              x="-51"
              y="-85"
              width="102"
              height="177"
              fill={selected === i ? "#af8cff22" : "transparent"}
              stroke={selected === i ? "#c5afff" : "none"}
            />
            <g stroke="currentColor" fill="#191e2c" strokeWidth="2">
              {equipment[i]}
            </g>
            <text
              x="0"
              y="79"
              textAnchor="middle"
              fill="currentColor"
              fontSize="15"
            >
              {s.name}
            </text>
            {issue === i && <circle cy="-75" r="5" fill="currentColor" />}
          </g>
        ))}
      </svg>
      <p>选择设备查看工序与参数</p>
    </div>
  );
}
export function Compare({ state }: { state: FactoryState }) {
  const [snap, set] = useState<FactoryState | null>(null);
  const rows = (s: FactoryState) => [
    s.metrics.cpk,
    s.metrics.yieldRate,
    s.metrics.burr,
    s.running ? s.metrics.throughput : 0,
    s.buffer,
    ...controls.map((c) => s.params[c.key]),
  ];
  const names = [
    "Cpu",
    "良率 %",
    "毛刺率 %",
    "产能 件/min",
    "缓冲 件",
    ...controls.map((c) => c.label + " " + c.unit),
  ];
  const now = rows(state),
    before = snap ? rows(snap) : [];
  function download() {
    const csv = [
      [
        "仿真指标",
        snap ? formatTime(snap.tick) + " 基准" : "未设基准",
        formatTime(state.tick) + " 当前",
      ],
      ...names.map((n, i) => [
        n,
        before[i]?.toFixed(3) ?? "",
        now[i].toFixed(3),
      ]),
    ];
    const url = URL.createObjectURL(
      new Blob(["\ufeff" + csv.map((row) => row.join(",")).join("\r\n")], {
        type: "text/csv;charset=utf-8",
      }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "UT-simulation-" + state.tick + ".csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }
  return (
    <section className="line-compare">
      <div>
        <strong>工况对比</strong>
        <small>
          {snap
            ? "基准 " + formatTime(snap.tick) + " · 差值为当前减基准"
            : "保存当前工况，再调参观察变化"}
        </small>
        <button onClick={() => set(state)}>
          {snap ? "更新基准" : "保存基准"}
        </button>
        {snap && <button onClick={() => set(null)}>清除</button>}
        <button onClick={download}>导出 CSV ↓</button>
      </div>
      {snap && (
        <div>
          {names.slice(0, 5).map((name, i) => (
            <div key={name}>
              <small>{name}</small>
              <b>
                {(now[i] - before[i]).toFixed(2)}
                {i === 1 || i === 2 ? " pp" : ""}
              </b>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
