import { company } from "@/lib/xingyueyang";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import type { Product } from "../xy4/Catalog";
import { preparation, saveComparison } from "@/lib/product-comparison";
import styles from "./comparison.module.css";

function lines(value: unknown) {
  return Array.isArray(value)
    ? value.filter((item) => typeof item === "string" && item.trim()).join(" · ")
    : "";
}

function specifications({ specifications: data }: Product) {
  const fields = new Map<string, string>();
  if (data && typeof data === "object" && !Array.isArray(data)) {
    for (const [name, value] of Object.entries(data)) {
      if (name.trim() && (typeof value === "string" || typeof value === "number") && String(value).trim()) {
        fields.set(name.trim(), String(value).trim());
      }
    }
  }
  return fields;
}

type Props = {
  items: Product[];
  checked: string[];
  onCheck: (next: string[]) => void;
  onRemove: (index: number) => void;
};

export default function Comparison({ items, checked, onCheck, onRemove }: Props) {
  const router = useRouter();
  const [failed, setFailed] = useState(false);
  const tasks = preparation(items);
  const specs = items.map(specifications);
  const labels = new Set(specs.flatMap((values) => Array.from(values.keys())));
  const rows: [string, (string | undefined)[]][] = [
    ["产品名称", items.map((p) => p.name?.trim())],
    ["分类", items.map((p) => p.category?.trim())],
    ["产品说明", items.map((p) => p.subtitle?.trim() || p.description?.trim())],
    ["应用场景", items.map((p) => lines(p.applications))],
    ["核心特点", items.map((p) => lines(p.features))],
  ];
  for (const label of labels) {
    rows.push([label, specs.map((values) => values.get(label))]);
  }

  function consult() {
    const path = saveComparison(items, checked);
    if (path) router.push(path);
    else setFailed(true);
  }

  return (
    <section className={styles.sheet} id="comparison" aria-labelledby="comparison-title" tabIndex={-1}>
      <div className={styles.heading}>
        <h2 id="comparison-title"><span className={styles.printBrand}>{company.nameZh} · </span>产品对比</h2>
        <a href="#products-list">继续选品 ↑</a>
      </div>
      <p>“—” 表示目录未提供该项，请与技术团队确认。</p>
      {items.length > 1 && <small>小屏可左右滑动表格查看完整内容。</small>}
      <div className={styles.scroller} tabIndex={0} role="region" aria-label="产品对比表">
        <table aria-label="所选产品及技术参数">
          <thead>
            <tr>
              <th scope="col">型号</th>
              {items.map((p, index) => (
                <th scope="col" key={index}>
                  {p.model?.trim() || p.name?.trim() || "—"}
                  <button type="button" onClick={() => onRemove(index)}>
                    移除<span className="sr-only"> {p.model} {p.name}</span>
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(([label, values], row) => (
              <tr key={row}>
                <th scope="row">{label}</th>
                {values.map((value, index) => <td key={index}>{value || "—"}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <fieldset>
        <legend>现场准备清单</legend>
        <p role="status">已备齐 {checked.length} / {tasks.length} 项</p>
        <div className={styles.tasks}>
          {tasks.map((task) => {
            const done = checked.includes(task);
            return (
              <label key={task}>
                <input
                  type="checkbox"
                  checked={done}
                  onChange={() => onCheck(done
                    ? checked.filter((entry) => entry !== task)
                    : [...checked, task])}
                />
                <span>{done ? "[已备]" : "[待备]"}</span>
                {task}
              </label>
            );
          })}
        </div>
      </fieldset>
      <div className={styles.actions}>
        <button type="button" onClick={() => window.print()}>打印对比与清单</button>
        <button type="button" onClick={consult}>带入咨询 ↗</button>
        <p>带入咨询后，选型草稿在当前标签页内 30 分钟有效，可修改后提交。</p>
        {failed && (
          <p role="alert">
            无法带入所选内容。请打印清单，或<Link prefetch={false} href="/inquiry?compare=">手动填写咨询</Link>。
          </p>
        )}
      </div>
    </section>
  );
}
