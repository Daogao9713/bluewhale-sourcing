#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";

const cwd = process.cwd();
const backupDir = "E:\\Project\\global\\bluewhale-sourcing\\.oriental-v2-backup-2026-12-17T14-59-51";
const files = ["app/globals.css","app/page.tsx"];

for (const rel of files) {
  const src = path.join(backupDir, rel);
  const dst = path.join(cwd, rel);
  if (fs.existsSync(src)) {
    fs.copyFileSync(src, dst);
    console.log("↩️  已恢复:", rel);
  }
}
console.log("✅ 回滚完成。");
