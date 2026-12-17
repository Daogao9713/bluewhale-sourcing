export type SceneId =
  | "scene01_opening"
  | "scene02_deconstruct"
  | "scene03_cam"
  | "scene04_energy"
  | "scene05_optical"
  | "scene06_cosmos"
  | "scene07_brand";

export interface SceneSegment {
  id: SceneId;
  code: string;
  label: string;
  start: number;
  end: number;
  theme: "light" | "dark";
}

export const SCENE_SEGMENTS: SceneSegment[] = [
  { id: "scene01_opening", code: "01", label: "初始·观象", start: 0.0, end: 0.14, theme: "light" },
  { id: "scene02_deconstruct", code: "02", label: "造物·机械解构", start: 0.14, end: 0.28, theme: "light" },
  { id: "scene03_cam", code: "03", label: "精工·数字制造", start: 0.28, end: 0.43, theme: "light" },
  { id: "scene04_energy", code: "04", label: "动力·能源工业", start: 0.43, end: 0.58, theme: "dark" },
  { id: "scene05_optical", code: "05", label: "观微·光谱检测", start: 0.58, end: 0.72, theme: "dark" },
  { id: "scene06_cosmos", code: "06", label: "星海·宇宙工程", start: 0.72, end: 0.88, theme: "dark" },
  { id: "scene07_brand", code: "07", label: "归一·企业品牌", start: 0.88, end: 1.0, theme: "light" },
];

export function getActiveScene(progress: number): {
  segment: SceneSegment;
  localProgress: number;
} {
  const p = Math.max(0, Math.min(1, progress));
  for (const seg of SCENE_SEGMENTS) {
    if (p <= seg.end || seg.id === "scene07_brand") {
      const span = Math.max(0.0001, seg.end - seg.start);
      return {
        segment: seg,
        localProgress: Math.max(0, Math.min(1, (p - seg.start) / span)),
      };
    }
  }
  return { segment: SCENE_SEGMENTS[0], localProgress: 0 };
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}
