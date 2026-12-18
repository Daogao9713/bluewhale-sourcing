// The stock is sampled in XY at 0.2 mm. All internal lengths use one grid
// interval as their unit. This models the ball only, without a holder or shank.
export const pitch = .2;
export const X = 600, Y = 400, H = 88;
const cols = X + 1, count = cols * (Y + 1);
export type Piece = "dragon" | "blade" | "die";
export type Direction = "parallel" | "spiral";
export type Display = "metal" | "map" | "target";
export function shape(piece: Piece, dragon?: Uint8ClampedArray) {
  const z = new Float32Array(count);
  for (let y = 0; y <= Y; y++) {
    for (let x = 0; x <= X; x++) {
      const p = x + y * cols, u = x / X * 2 - 1, v = y / Y * 2 - 1;
      if (piece === "blade") {
        // A ruled, twisted airfoil patch with a cambered chord.
        z[p] = 47 + 13 * v + (1 - v * v) * (23 + 11 * u) + 22 * u * v - 6 * u;
      } else if (piece === "die") {
        // Nested offset profiles with an island in the bottom of the pocket.
        const a = Math.abs(u), b = Math.abs(v);
        const dx = a * 1.5 - .9, dy = b - .49;
        const distance = Math.hypot(Math.max(0, dx), Math.max(0, dy)) + Math.min(0, Math.max(dx, dy));
        const t = Math.min(1, Math.max(0, (distance - .01) / .37));
        const boss = Math.max(0, 1 - ((u * 1.5) ** 2 + v ** 2) / .178);
        const slot = Math.max(0, 1 - ((1.5 * a - .74) ** 2 + Math.max(0, b - .23) ** 2) / .044);
        z[p] = 33 + 41 * t * t * (3 - 2 * t) + 25 * boss ** 2 - 13 * slot ** 2;
      } else {
        z[p] = 36 + 25 * (dragon?.[4 * p] ?? 0) / 255;
      }
    }
  }
  return z;
}

function makePath(direction: Direction, step: number) {
  const route: number[] = [];
  let x = 0, y = 0;
  function to(u: number, v: number) {
    while (x !== u || y !== v) {
      x += Math.sign(u - x);
      y += Math.sign(v - y);
      route.push(x + y * cols);
    }
  }
  route.push(0);
  if (direction === "parallel") {
    while (true) {
      to(X - x, y);
      if (y === Y) break;
      to(x, Math.min(Y, y + step));
    }
  } else {
    let left = 0, right = X, top = 0, bottom = Y;
    while (left < right && top < bottom) {
      to(right, top); to(right, bottom); to(left, bottom);
      top = Math.min(top + step, bottom);
      to(left, top);
      left += step;
      right -= step;
      bottom -= step;
      if (top >= bottom) { to(Math.max(x, right), top); break; }
    }
  }
  return route;
}

// For every sampled tool position, find the lowest tip Z that clears all
// target samples within the lower hemisphere. Subtract that same hemisphere.
// Both passes use one discrete kernel, preventing numerical overcut.
export function mill(target: Float32Array, direction: Direction, step: number, radius: number, piece: Piece = "dragon") {
  const route = makePath(direction, step);
  const stock = new Float32Array(count).fill(H);
  const tips = new Float64Array(route.length);
  const offsets: number[] = [], heights: number[] = [], deltas: number[] = [];
  for (let v = -radius; v <= radius; v++) {
    for (let u = -radius; u <= radius; u++) {
      const d = radius * radius - u * u - v * v;
      if (d < 0) continue;
      offsets.push(v * cols + u);
      heights.push(radius - Math.sqrt(d));
      deltas.push(u);
    }
  }
  let current = 0, calculated = 0;
  function move(fraction: number) {
    const end = Math.round(Math.min(1, Math.max(0, fraction)) * route.length);
    if (end < current) { stock.fill(H); current = 0; }
    while (current < end) {
      const p = route[current], x = p % cols;
      const interior = x >= radius && x <= X - radius && p >= radius * cols && p < count - radius * cols;
      if (current >= calculated) {
        let z = 0;
        for (let j = 0; j < offsets.length; j++) {
          const index = p + offsets[j];
          if (!interior && (index < 0 || index >= count || x + deltas[j] < 0 || x + deltas[j] > X)) continue;
          z = Math.max(z, target[index] - heights[j]);
        }
        tips[current] = z;
        calculated++;
      }
      const tip = tips[current];
      for (let j = 0; j < offsets.length; j++) {
        const index = p + offsets[j];
        if (!interior && (index < 0 || index >= count || x + deltas[j] < 0 || x + deltas[j] > X)) continue;
        stock[index] = Math.min(stock[index], tip + heights[j]);
      }
      current++;
    }
    let sum = 0, peak = 0;
    for (let i = 0; i < count; i++) {
      const d = stock[i] - target[i];
      sum += d;
      if (d > peak) peak = d;
    }
    return {
      stock, target, radius, current, route, tips, piece,
      mean: sum * pitch * 1000 / count, peak: peak * pitch * 1000,
    };
  }
  return { move };
}

type Snapshot = ReturnType<ReturnType<typeof mill>["move"]>;
export const W = 1320, T = 820;
export const defaultView = { angle: -.16, tilt: .82, zoom: 1, panX: 0, panY: 0 };
export function camera({ angle, tilt, zoom, panX, panY }: typeof defaultView, divisor = 1) {
  const c = Math.cos(angle), s = Math.sin(angle);
  const width = Math.abs(c) * X + Math.abs(s) * Y;
  const depth = Math.abs(c) * Y + Math.abs(s) * X;
  const rise = Math.sqrt(1 - tilt ** 2);
  const scale = Math.min(W * .855 / width, T * .91 / (depth * tilt + H * rise)) * zoom;
  const cx = W * .5 + panX, cy = T * .5 + H * rise * .5 * scale + panY;
  function project(x: number, y: number, z: number) {
    const u = x - X * .5, v = y - Y * .5;
    return [cx + (u * c - v * s) * scale, cy + ((u * s + v * c) * tilt - z * rise) * scale] as const;
  }
  return { c, s, scale: scale / divisor, tilt, rise, cx: cx / divisor, cy: cy / divisor,
    width: W / divisor, height: T / divisor, divisor, project };
}
type View = ReturnType<typeof camera>;

const colors = [[48,79,161],[62,188,221],[91,223,142],[241,204,89],[255,104,57],[195,30,47]];
const lut = Array.from({length: 201}, (_,i) => {
  const k = Math.min(4, Math.floor(i / 40)), f = i / 40 - k;
  return colors[k].map((v,j) => v * (1 - f) + colors[k + 1][j] * f);
});

// Orthographic column rasterization: march from the nearest wall to the
// farthest. Each new sample paints only the silhouette still visible above it.
export function raster(data: Uint8ClampedArray, state: Snapshot, display: Display, {c,s,scale,tilt,rise,cx,cy,width:W,height:T}: View) {
  data.fill(0);
  const { target, stock } = state;
  const z = display === "target" ? target : stock;
  const invS = 1 / (Math.abs(s) < .00001 ? .00001 : s);
  const invC = 1 / (Math.abs(c) < .00001 ? .00001 : c);
  const stride = Math.min(W < 1000 ? .97 : .55, 1 / (scale * tilt));
  for (let px = 0; px < W; px++) {
    const u = (px - cx) / scale;
    const x1 = (-X * .5 - u * c) * invS, x2 = (X * .5 - u * c) * invS;
    const y1 = (-Y * .5 + u * s) * invC, y2 = (Y * .5 + u * s) * invC;
    const near = Math.min(Math.max(x1, x2), Math.max(y1, y2));
    const far = Math.max(Math.min(x1, x2), Math.min(y1, y2));
    if (near <= far) continue;
    const end = Math.max(far, -cy / (scale * tilt) - 1);
    let edge = Math.min(T, Math.round(cy + near * tilt * scale));
    const start = Math.min(near, ((T - cy) / scale + H * rise) / tilt + 1);
    const side = Math.max(x1, x2) < Math.max(y1, y2);
    const band = 17 * Math.sin(u * .029) + 9 * Math.cos(u * .133);
    for (let t = start; t >= end && edge > 0; t -= stride) {
      const x = Math.max(0, Math.min(X - .00001, X * .5 + u * c + t * s));
      const y = Math.max(0, Math.min(Y - .00001, Y * .5 - u * s + t * c));
      const a = x % 1, b = y % 1, k = (y | 0) * cols + (x | 0);
      const p = z[k], q = z[k + 1], r = z[k + cols], w = z[k + cols + 1];
      const dx = (q - p) * (1 - b) + (w - r) * b;
      const dy = (r - p) * (1 - a) + (w - q) * a;
      const h = p + a * (q - p) + b * dy;
      const top = Math.max(0, Math.round(cy + (t * tilt - h * rise) * scale));
      if (top >= edge) continue;
      if (t === near) {
        const base = side ? 48 : 98;
        for (let py = top; py < edge; py++) {
          const idx = 4 * (py * W + px);
          const v = py === top ? 230 : py === edge - 1 ? 172 :
            (base + band) * (1.20 - (py - top) / (edge - top) * .80) + (py & 1) * 5;
          data[idx] = v * .88;
          data[idx + 1] = v * .91;
          data[idx + 2] = v + 11;
          data[idx + 3] = 255;
        }
      } else if (display === "map") {
        const ideal = (target[k] * (1-a) + target[k+1] * a) * (1-b) +
          (target[k+cols] * (1-a) + target[k+cols+1] * a) * b;
        const rgb = lut[Math.min(200, Math.max(0, Math.round((h - ideal) * pitch * 1000)))];
        while (edge > top) {
          const idx = 4 * (--edge * W + px);
          data[idx] = rgb[0]; data[idx + 1] = rgb[1]; data[idx + 2] = rgb[2]; data[idx + 3] = 255;
        }
      } else {
        const nx = c * dx - s * dy;
        const ny = c * dy + s * dx;
        const nd = 1 / Math.sqrt(1 + dx * dx + dy * dy);
        const shine = Math.max(0, (nx * .18 + ny * .39 + .90) * nd);
        const m2 = shine * shine, m4 = m2 * m2, m8 = m4 * m4, m16 = m8 * m8;
        const line = (nx + .3 * ny) * nd + .31;
        const base = h > H - .001 ? 108 + .12 * u + .16 * t + band :
          14 + 85 * Math.max(0, (.53 + nx * .56 + ny * .43) * nd)
          + 145 * m16 * m16 * m2 + 97 / (1 + 480 * line * line) + h * .81;
        const hot = state.piece === "dragon" && h < H;
        const tint = hot ? Math.min(1, Math.max(0, (h-36.15) / 5)) : 0;
        const v = (base + (px & 1) * 2) * (hot ? .42 + .58 * tint : 1) +
          (hot ? (h - 36) * 1.7 : 0);
        const warm = 26 * tint;
        while (edge > top) {
          const idx = 4 * (--edge * W + px);
          data[idx] = v * .86 + warm;
          data[idx + 1] = v * .92 + warm * .4;
          data[idx + 2] = v + 10 - warm * 1.13;
          data[idx + 3] = 255;
        }
      }
      edge = top;
    }
  }
}

function cutter(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, spin: number) {
  ctx.save();
  ctx.translate(x,y);
  const chrome = (width: number) => {
    const g = ctx.createLinearGradient(-width,0,width,0);
    for (const [stop,color] of [[0,"#38354c"],[.09,"#bfc6dd"],[.17,"#ffffff"],[.36,"#8a889d"],
      [.61,"#333344"],[.83,"#5e6278"],[.94,"#bcbfcb"],[1,"#413d52"]] as const) g.addColorStop(stop,color);
    return g;
  };
  ctx.fillStyle = chrome(r);
  ctx.beginPath(); ctx.moveTo(-r,-134); ctx.lineTo(r,-134); ctx.lineTo(r,-r);
  ctx.arc(0,-r,r,0,Math.PI); ctx.closePath(); ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.lineWidth = r * .66;
  ctx.strokeStyle = "#17172b";
  for (let j=0;j<2;j++) {
    ctx.beginPath();
    for (let i=0;i<126;i++) ctx.lineTo(r * Math.sin(spin + i / r * .50 + j * Math.PI),-i);
    ctx.stroke();
  }
  ctx.restore();
  const w = r + 23;
  ctx.fillStyle = chrome(w);
  ctx.fillRect(-w,-173,2*w,48);
  ctx.fillStyle = "#222337";
  ctx.fillRect(-w-6,-207,2*w+12,35);
  ctx.fillStyle = "#ff6839";
  ctx.fillRect(-w-6,-190,2*w+12,4);
  ctx.fillStyle = chrome(w + 12);
  ctx.fillRect(-w-12,-321,2*w+24,115);
  ctx.fillStyle = "#18182c99";
  for(let i=0;i<3;i++) ctx.fillRect(-w-12,-243+i*7,2*w+24,3);
  ctx.strokeStyle = "#ff6839";
  ctx.lineWidth = 2;
  ctx.shadowColor = "#ff6839";
  ctx.shadowBlur = 12;
  ctx.beginPath(); ctx.ellipse(0,0,r+8,r*.63+5,0,0,Math.PI*2); ctx.stroke();
  ctx.restore();
}

export function draw(ctx: CanvasRenderingContext2D, buffer: ImageData, state: Snapshot,
  display: Display, view: View) {
  const {project,scale,divisor} = view;
  const {route,current,tips} = state;
  raster(buffer.data,state,display,view);
  if (ctx.canvas.width !== buffer.width) {
    ctx.canvas.width=buffer.width;
    ctx.canvas.height=buffer.height;
  }
  ctx.putImageData(buffer,0,0);
  if (current < route.length && display !== "target") {
    ctx.save();
    ctx.scale(1 / divisor, 1 / divisor);
    const index = Math.max(0,current-1);
    const p = route[index];
    const [x,y] = project(p % cols, (p / cols) | 0, current ? tips[index] : H+6);
    ctx.beginPath();
    for (let j=Math.max(0,current-512); j<current;j++) {
      const q = route[j];
      ctx.lineTo(...project(q % cols,(q / cols) | 0,tips[j]));
    }
    ctx.strokeStyle = "#ff6839";
    ctx.lineWidth = 3;
    ctx.stroke();
    cutter(ctx,x,y,state.radius * scale * divisor,current * .025);
    ctx.restore();
  }
}
