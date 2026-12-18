// Geometry-only demonstration, in workpiece coordinates (mm, Z up).
export type XYZ = [number, number, number];
export const bladeCount = 14;
export const cutFraction = 0.76;

// Matches the Blender blade crown. Every other vane is a shorter splitter.
export function crown(blade: number, t: number): XYZ {
  const s = blade % 2 ? 0.31 + 0.69 * t : t;
  const r = 31 + 27 * s ** 1.4;
  const theta = blade * 2 * Math.PI / bladeCount + 1.35 * s
    + 0.5 * s * (1 - s) - 0.32 * (1 - s) ** 1.8 + 0.05 * s;
  return [r * Math.cos(theta), r * Math.sin(theta), 16 + 33 * (1 - s) ** 1.8];
}

const ease = (x: number) => x * x * (3 - 2 * x);

export function toolPosition(progress: number): XYZ {
  const step = Math.min(1, Math.max(0, progress)) * bladeCount;
  const i = Math.floor(step), t = step - i;
  if (t <= cutFraction) return crown(i, t / cutFraction);
  const from = crown(i, 1), to = crown(i + 1, 0);
  const u = (t - cutFraction) / (1 - cutFraction);
  const move = ease(Math.max(0, Math.min(1, (u - 0.19) / 0.58)));
  const height = u < 0.5 ? from[2] : to[2];
  return [
    from[0] + (to[0] - from[0]) * move,
    from[1] + (to[1] - from[1]) * move,
    height + (62 - height) * ease(Math.min(1, Math.min(u, 1 - u) / 0.41)),
  ];
}
