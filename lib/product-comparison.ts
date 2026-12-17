import type { Product } from "@/components/xy4/Catalog";
import { points } from "@/components/xy5/points";
import { EMPTY_PROJECT_CONTEXT, type ProjectContext } from "@/lib/ai/project-context";

const STORAGE_KEY = "xy-product-comparison-v1";
const VALID_FOR = 30 * 60 * 1000;
const modelKey = (model?: string | null) =>
  model?.replace(/[-\s]/g, "").toUpperCase();

export function preparation(items: readonly Product[]): string[] {
  if (!items.length) return [];
  const tasks = new Set([
    "检测对象与目标指标",
    "安装位置与现场工况",
    "现有设备与系统接口",
  ]);
  for (const { model } of items) {
    const point = points.find(
      (p) => p.item && modelKey(p.item.model) === modelKey(model),
    );
    if (point?.item) {
      for (const task of point.prepare) tasks.add(`${point.item.model} · ${task}`);
    }
  }
  return [...tasks];
}

function field(value: unknown, limit: number) {
  if (typeof value !== "string") return "";
  return value.replace(/\s+/g, " ").trim().slice(0, limit);
}

// Only public product labels and checklist choices cross the page boundary.
export function saveComparison(
  items: readonly Product[],
  checked: readonly string[],
): string | null {
  if (!items.length || items.length > 3) return null;
  try {
    const token = window.crypto.randomUUID();
    const labels = items.map((p) => ({
      name: field(p.name, 240) || field(p.slug, 240),
      model: field(p.model, 160),
    }));
    if (labels.some((p) => !p.name && !p.model)) return null;
    const ready = preparation(labels).filter((task) => checked.includes(task));
    window.sessionStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ token, created: Date.now(), labels, ready }),
    );
    return "/inquiry?compare=" + token;
  } catch {
    return null;
  }
}

export function comparisonDraft(token: string | null): ProjectContext | null {
  if (!token || !/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(token))
    return null;
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (!raw || raw.length > 10000) return null;
    const saved = JSON.parse(raw);
    if (saved?.token !== token) return null;
    const { created, labels, ready } = saved;
    const age = Date.now() - created;
    if (!Number.isSafeInteger(created) || age < 0 || age > VALID_FOR) {
      window.sessionStorage.removeItem(STORAGE_KEY);
      return null;
    }
    if (!Array.isArray(labels) || !labels.length || labels.length > 3 ||
        !labels.every((p) => p && typeof p.name === "string" &&
          typeof p.model === "string" && (p.name || p.model) &&
          p.name === field(p.name, 240) && p.model === field(p.model, 160)))
      return null;
    const tasks = preparation(labels);
    if (!Array.isArray(ready) || ready.length > tasks.length ||
        !ready.every((task) => tasks.includes(task))) return null;

    const names = labels.map((p) => p.name).filter(Boolean).join(" / ");
    const models = labels.map((p) => p.model).filter(Boolean).join(" / ");
    return {
      ...EMPTY_PROJECT_CONTEXT,
      projectIntent: true,
      product: names.length <= 240 ? names : "产品对比（详见项目需求）",
      model: models.length <= 160 ? models : "详见项目需求",
      requirement: [
        "请协助确认以下产品的适用条件与选型差异。",
        ...labels.map((p) => [p.model, p.name].filter(Boolean).join(" · ")),
        "现场准备清单",
        ...tasks.map((task) => task + (ready.includes(task) ? "：已准备" : "：待补充")),
      ].join("\n"),
    };
  } catch {
    return null;
  }
}

export function clearComparison(token: string | null) {
  if (!token) return;
  const raw = window.sessionStorage.getItem(STORAGE_KEY);
  if (raw && JSON.parse(raw)?.token === token)
    window.sessionStorage.removeItem(STORAGE_KEY);
}
