"use client";

import { useEffect, useRef, useState } from "react";
import css from "./removal.module.css";

// Dimensionless height field for an independent sample, without a machine postprocessor.
const X = 220, Y = 152, H = 48, R = 11;
const cols = X + 1;
const W = 960, T = 604, scale = 2.86, floor = T * 0.60;
const elevation = 0.56, rise = Math.sqrt(1 - elevation ** 2);
const orange = "#ff562d";
type Point = { x: number; y: number; z: number };
type Pattern = "parallel" | "spiral";

function path(pattern: Pattern, spacing: number) {
  const points: Point[] = [];
  function to(x: number, y: number) {
    const p = points[points.length - 1] || { x, y };
    const count = Math.max(1, Math.ceil(Math.hypot(x - p.x, y - p.y) * 1.5));
    for (let n = 1; n <= count; n++) {
      const u = p.x + (x - p.x) * n / count;
      const v = p.y + (y - p.y) * n / count;
      const z = 26 + 9 * Math.cos(u * 0.049 + v * 0.025)
        + 6 * Math.sin(v * 0.066 - u * 0.013) + 3 * Math.cos(u * 0.03);
      points.push({ x: u, y: v, z });
    }
  }
  if (pattern === "parallel") {
    const rows = Math.ceil((Y - 4) / spacing);
    for (let j = 0; j <= rows; j++) {
      const y = 2 + (Y - 4) * j / rows;
      to(j % 2 ? X : 0, y);
      to(j % 2 ? 0 : X, y);
    }
  } else {
    // An inward rectangular spiral, closing on a final centerline.
    let a = 2, b = X - 2, c = 2, d = Y - 2;
    to(a, c);
    while (c < d) {
      to(b, c); to(b, d); to(a, d);
      c = Math.min(d, c + spacing);
      to(a, c);
      a += spacing;
      b -= spacing;
      d -= spacing;
    }
    to(b, c);
  }
  return points;
}

function mill(pattern: Pattern, spacing: number) {
  const route = path(pattern, spacing);
  const stock = new Float32Array(cols * (Y + 1)).fill(H);
  let at = 0;
  let removed = 0;
  function move(fraction: number) {
    const end = Math.round(fraction * route.length);
    if (end < at) { stock.fill(H); removed = 0; at = 0; }
    // Subtract the lower hemisphere of the cutter at each path sample.
    while (at < end) {
      const {x, y, z} = route[at++];
      for (let j = Math.max(0, Math.ceil(y - R)); j <= Math.min(Y, y + R); j++) {
        const radius2 = R * R - (j - y) ** 2;
        const h = Math.sqrt(radius2);
        for (let i = Math.max(0, Math.ceil(x - h)); i <= Math.min(X, x + h); i++) {
          const k = j * cols + i;
          const bottom = z + R - Math.sqrt(Math.max(0, radius2 - (i - x) ** 2));
          if (bottom < stock[k]) {
            const prev = stock[k];
            stock[k] = bottom;
            removed += prev - stock[k];
          }
        }
      }
    }
    return {
      stock,
      cutter: route[Math.max(0, at - 1)],
      volume: removed / (stock.length * H),
      route, at,
    };
  }
  return {move, samples: route.length};
}

type Snapshot = ReturnType<ReturnType<typeof mill>["move"]>;
function camera(angle: number) {
  const c = Math.cos(angle), s = Math.sin(angle);
  function project(x: number, y: number, z: number) {
    const u = x - X * 0.5, v = y - Y * 0.5;
    return [W * 0.5 + (u * c - v * s) * scale,
      floor + ((u * s + v * c) * elevation - z * rise) * scale] as const;
  }
  return {c, s, project};
}
type View = ReturnType<typeof camera>;
const clamp = (v: number) => Math.min(255, Math.max(0, v));

// Orthographic column rasterizer. Walking from the near edge towards the far
// edge resolves occlusion without requiring a second WebGL context on the page.
function billet(pixels: Uint8ClampedArray, stock: Float32Array, {c,s}: View) {
  pixels.fill(0);
  const invS = 1 / (Math.abs(s) < .00001 ? .00001 : s);
  const invC = 1 / (Math.abs(c) < .00001 ? .00001 : c);
  for (let px = 0; px < W; px++) {
    const u = (px - W / 2) / scale;
    const x1 = (-X * .5 - u * c) * invS, x2 = (X * .5 - u * c) * invS;
    const y1 = (-Y * .5 + u * s) * invC, y2 = (Y * .5 + u * s) * invC;
    const near = Math.min(Math.max(x1, x2), Math.max(y1, y2));
    const far = Math.max(Math.min(x1, x2), Math.min(y1, y2));
    if (near <= far) continue;
    let edge = Math.round(floor + near * elevation * scale);
    const side = Math.max(x1, x2) < Math.max(y1, y2);
    const reflection = 14 * Math.sin(u * .049) + 9 * Math.cos(u * .133);
    for (let t = near; t >= far; t -= .43) {
      const x = Math.max(0, Math.min(X - .00001, X * .5 + u * c + t * s));
      const y = Math.max(0, Math.min(Y - .00001, Y * .5 - u * s + t * c));
      const a = x % 1, b = y % 1, k = (y | 0) * cols + (x | 0);
      const p = stock[k], q = stock[k + 1], r = stock[k + cols], w = stock[k + cols + 1];
      const dx = (q - p) * (1 - b) + (w - r) * b;
      const dy = (r - p) * (1 - a) + (w - q) * a;
      const z = p + a * (q - p) + b * dy;
      const top = Math.round(floor + (t * elevation - z * rise) * scale);
      if (top >= edge) continue;
      if (t === near) {
        const base = side ? 48 : 92;
        for (let py = top; py < edge; py++) {
          const idx = 4 * (py * W + px);
          const band = (py - top) / (edge - top);
          const value = py === top ? 232 : py === edge - 1 ? 160 :
            (base + reflection) * (1.16 - band * .63) + (py & 1) * 5;
          pixels[idx] = value * .87;
          pixels[idx + 1] = value * .92;
          pixels[idx + 2] = value + 12;
          pixels[idx + 3] = 255;
        }
      } else {
        const nx = c * dx - s * dy;
        const ny = c * dy + s * dx;
        const nd = 1 / Math.sqrt(1 + dx * dx + dy * dy);
        // Narrow specular lobe with five squarings on the per-pixel path.
        const shine = Math.max(0, (nx * .22 + ny * .45 + .86) * nd);
        const m2 = shine * shine, m4 = m2 * m2, m8 = m4 * m4, m16 = m8 * m8;
        const line = Math.abs((nx + .3 * ny) * nd + .34);
        const light = z > H - .01 ? 104 + reflection + u * .22 + t * .28 :
          46 + 83 * Math.max(0, (.63 + nx * .56 + ny * .43) * nd)
          + 175 * m16 * m16 * m2 + 90 / (1 + 480 * line * line)
          + z * .88;
        const value = clamp(light + (px & 1) * 2);
        while (edge > top) {
          const idx = 4 * (--edge * W + px);
          pixels[idx] = value * .91;
          pixels[idx + 1] = value * .96;
          pixels[idx + 2] = value + 13;
          pixels[idx + 3] = 255;
        }
      }
      edge = top;
    }
  }
}

function drawTool(ctx: CanvasRenderingContext2D, x: number, y: number, angle: number) {
  ctx.save();
  ctx.translate(x, y);
  const r = R * scale;
  const metal = (w: number) => {
    const shade = ctx.createLinearGradient(-w, 0, w, 0);
    for (const [stop, color] of [[0,"#47485b"],[.07,"#a6a8b7"],[.18,"#fafafa"],[.33,"#9999a3"],
      [.56,"#47465a"],[.71,"#242335"],[.93,"#9da1b2"],[1,"#4c4a59"]] as const)
      shade.addColorStop(stop,color);
    return shade;
  };
  ctx.fillStyle = metal(r);
  ctx.beginPath();
  ctx.moveTo(-r,-148);
  ctx.lineTo(r,-148);
  ctx.lineTo(r,-r);
  ctx.arc(0,-r,r,0,Math.PI);
  ctx.closePath();
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.lineWidth = 13;
  for (let i = 0; i < 4; i++) {
    const a = angle * Math.PI * 2 + i * Math.PI * .5;
    ctx.beginPath();
    let drawing = false;
    for (let j = 0; j < 118; j++) {
      const u = a + j * .039;
      const f = j < r ? Math.sqrt(1 - ((r-j) / r) ** 2) : 1;
      if (Math.cos(u) > 0) {
        if (drawing) ctx.lineTo(Math.sin(u) * r * f,-j);
        else ctx.moveTo(Math.sin(u) * r * f,-j);
        drawing = true;
      } else drawing = false;
    }
    ctx.strokeStyle = "#242537"; ctx.stroke();
    ctx.translate(6,0);
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = "#c7cfe7"; ctx.stroke();
    ctx.translate(-6,0);
    ctx.lineWidth = 13;
  }
  ctx.restore();
  ctx.fillStyle = metal(47);
  ctx.fillRect(-47,-182,94,39);
  ctx.fillStyle = "#17161f";
  ctx.fillRect(-55,-212,110,33);
  ctx.fillStyle = orange;
  ctx.fillRect(-55,-192,110,4);
  ctx.fillStyle = metal(62);
  ctx.fillRect(-62,-340,124,129);
  ctx.fillStyle = "#0b09136b";
  for (let j=0;j<3;j++) ctx.fillRect(-62,-245+8*j,124,3);
  ctx.shadowBlur = 14;
  ctx.shadowColor = orange;
  ctx.strokeStyle = orange;
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(0,-5,r+6,(r+6)*elevation,0,0,Math.PI*2); ctx.stroke();
  ctx.restore();
}

function draw(ctx: CanvasRenderingContext2D, layer: CanvasRenderingContext2D,
  buffer: ImageData, state: Snapshot, angle: number) {
  const view = camera(angle);
  const {project} = view;
  const {stock, at, route, cutter} = state;
  ctx.clearRect(0,0,W,T);
  ctx.lineWidth = 1;
  ctx.strokeStyle = "rgba(197,179,242,.14)";
  ctx.beginPath();
  for (let i = -260; i <= 460; i+=20) {
    ctx.moveTo(...project(i,-250,0)); ctx.lineTo(...project(i,420,0));
    ctx.moveTo(...project(-250,i,0)); ctx.lineTo(...project(460,i,0));
  }
  ctx.stroke();
  ctx.save();
  ctx.shadowColor = "#030206"; ctx.shadowBlur = 28;
  ctx.beginPath();
  ctx.moveTo(...project(0,0,0)); ctx.lineTo(...project(X,0,0));
  ctx.lineTo(...project(X,Y,0)); ctx.lineTo(...project(0,Y,0)); ctx.closePath();
  ctx.fillStyle = "#05040b"; ctx.fill();
  ctx.restore();
  billet(buffer.data, stock, view);
  layer.putImageData(buffer, 0, 0);
  ctx.drawImage(layer.canvas, 0, 0);
  // Show the planned projection on the stock plane, distinct from the cut.
  ctx.lineWidth = 1.25;
  ctx.strokeStyle = "rgba(254,229,213,.62)";
  ctx.setLineDash([5,6]);
  ctx.beginPath();
  for (let i = at; i < route.length; i+=3) {
    const {x,y} = route[i];
    ctx.lineTo(...project(x,y,H+.6));
  }
  ctx.stroke(); ctx.setLineDash([]);
  if (at) {
    ctx.strokeStyle = orange; ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = Math.max(0, at - 560); i < at; i++) {
      const p = route[i];
      ctx.lineTo(...project(p.x,p.y,p.z+1));
    }
    ctx.stroke();
  }
  const [x,y] = project(cutter.x, cutter.y, at ? cutter.z : H+6);
  drawTool(ctx,x,y,at/135);
}

export default function Removal() {
  const screen = useRef<HTMLCanvasElement>(null);
  const progress = useRef(0.58);
  const rotation = useRef(.58);
  const drag = useRef<{x: number; angle: number; id: number} | null>(null);
  const refresh = useRef<() => void>(() => {});
  const [pattern, setPattern] = useState<Pattern>("parallel");
  const [spacing, setSpacing] = useState(8);
  const [playing, setPlaying] = useState(false);
  const [metrics, setMetrics] = useState({ progress: .58, remaining: 0, samples: 0 });
  const [unsupported, setUnsupported] = useState(false);

  useEffect(() => {
    const canvas = screen.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const layer = document.createElement("canvas");
    layer.width = W; layer.height = T;
    const surface = layer.getContext("2d");
    if (!ctx || !surface) { setUnsupported(true); return; }
    const buffer = surface.createImageData(W,T);
    const work = mill(pattern, spacing);
    let visible = false, frame = 0, last = 0, dirty = true;
    const schedule = () => {
      if (visible && !frame) frame = requestAnimationFrame(render);
    };
    function render(now: number) {
      frame = 0;
      if (!visible || !ctx || !surface) return;
      if (playing && last && now - last < 48 && !dirty) { schedule(); return; }
      if (playing && last) {
        progress.current = Math.min(1, progress.current + Math.min(100, now - last) * .24 / work.samples);
      }
      last = now;
      dirty = false;
      const current = work.move(progress.current);
      draw(ctx, surface, buffer, current, rotation.current);
      setMetrics({ progress: progress.current, remaining: 1 - current.volume, samples: work.samples });
      if (progress.current >= 1) setPlaying(false);
      else if (playing) schedule();
    }
    refresh.current = () => { dirty = true; schedule(); };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      last = 0;
      schedule();
    });
    observer.observe(canvas);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      refresh.current = () => {};
    };
  }, [pattern, spacing, playing]);

  const seek = (value: number) => {
    progress.current = value;
    refresh.current();
  };

  return (
    <section id="cam-removal" className={css.stage} aria-labelledby="removal-heading">
      <div className={css.frame}>
        <header className={css.intro}>
          <div>
            <div className={css.eyebrow}><i /> CAM　/　CUT SIMULATION</div>
            <h2 id="removal-heading">材料去除仿真</h2>
          </div>
          <p>同一块毛坯，两种走刀方式。<br />改变步距，观察球头铣刀留下的刀纹。</p>
        </header>
        <div className={css.console}>
          <div className={css.viewport}>
            <div className={css.legend}>
              <span>独立试件　/　自由曲面</span>
              <span><i />已切轨迹　<b />刀路投影</span>
            </div>
            {unsupported ? <div role="status">当前浏览器无法显示仿真，请开启 Canvas。</div> : (
              <canvas
                ref={screen} width={W} height={T} tabIndex={0}
                aria-label="切削仿真。水平拖动或按左右方向键旋转视角"
                onPointerDown={e => {
                  if (!e.isPrimary) return;
                  drag.current = {x: e.clientX, angle: rotation.current, id: e.pointerId};
                  e.currentTarget.setPointerCapture(e.pointerId);
                }}
                onPointerMove={e => {
                  const start = drag.current;
                  if (!start || start.id !== e.pointerId) return;
                  rotation.current = start.angle + (e.clientX - start.x) * .009;
                  refresh.current();
                }}
                onLostPointerCapture={() => { drag.current = null; }}
                onKeyDown={e => {
                  if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
                    e.preventDefault();
                    rotation.current += e.key === "ArrowRight" ? .15 : -.15;
                    refresh.current();
                  }
                }}
              />
            )}
            <div className={css.foot}>
              <span>↔　拖动旋转</span>
              <button onClick={() => { rotation.current = .58; refresh.current(); }}>复位视角　↺</button>
            </div>
          </div>
          <div className={css.panel}>
            <div className={css.block}>
              <h3>走刀策略</h3>
              <div className={css.modes}>
                {(["parallel", "spiral"] as const).map(mode => (
                  <button key={mode} aria-pressed={mode === pattern} onClick={() => setPattern(mode)}>
                    <svg width="30" height="24" viewBox="0 0 30 24" fill="none" aria-hidden>
                      <path stroke="currentColor" strokeWidth="1.5" d={mode === "parallel"
                        ? "M2 3h26v6H2v6h26v6H2" : "M2 3h26v18H2V8h20v8H8v-3h8"} />
                    </svg>
                    {mode === "parallel" ? "平行" : "环绕"}
                  </button>
                ))}
              </div>
            </div>
            <div className={css.block}>
              <label htmlFor="cut-spacing">相对步距<output>{spacing} 格</output></label>
              <input id="cut-spacing" type="range" min="4" max="12" step="1" value={spacing}
                aria-valuetext={spacing + " 格"} onChange={e => setSpacing(Number(e.target.value))} />
            </div>
            <div className={css.metrics}>
              <div>剩余体积<strong>{metrics.samples ? (metrics.remaining * 100).toFixed(1) + "%" : "—"}</strong></div>
              <div>路径采样点<strong>{metrics.samples || "—"}</strong></div>
            </div>
            <div className={css.block}>
              <label htmlFor="cut-progress">仿真进度<output>{(metrics.progress * 100).toFixed(1)}%</output></label>
              <input id="cut-progress" type="range" min="0" max="1000" step="1"
                value={Math.round(metrics.progress * 1000)} aria-valuetext={(metrics.progress * 100).toFixed(1)+"%"}
                onChange={e => { setPlaying(false); seek(Number(e.target.value) / 1000); }} />
              <div className={css.transport}>
                <button onClick={() => {
                  if (progress.current >= 1) seek(0);
                  setPlaying(!playing);
                }}>{playing ? "Ⅱ　暂停" : metrics.progress === 1 ? "↻　重新仿真" : "▶　运行仿真"}</button>
                <button onClick={() => { setPlaying(false); seek(0); }}>重置</button>
              </div>
            </div>
            <small>2.5D 高度场演示，体积按网格估算。仅用于几何预览。</small>
          </div>
        </div>
      </div>
    </section>
  );
}
