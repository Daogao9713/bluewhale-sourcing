#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
const cwd = process.cwd();
const backupDir = "E:\\Project\\global\\bluewhale-sourcing\\.oriental-v3-backup-2026-12-17T15-17-34";
for (const rel of ["app/globals.css","app/page.tsx"]) {
  const s = path.join(backupDir, rel);
  if (fs.existsSync(s)) { fs.copyFileSync(s, path.join(cwd, rel)); console.log("↩️  已恢复:", rel); }
}
const assetBackupDir = path.join(cwd, ".oriental-v3-shared-assets-backup-2026-12-17T15-15-00");
for (const rel of [
  "public/photography/energy/thermal-power-field.webp",
  "public/photography/coal/nc300-coal-conveyor.webp",
  "public/photography/pipeline/nc500-pulverized-pipe.webp",
  "public/photography/lubrication/nc700-oil-bearing.webp",
  "public/textures/brushed-metal/albedo.png",
  "public/textures/brushed-metal/roughness.png",
  "public/textures/copper/brushed.png",
  "public/textures/rice-paper/fiber.png",
  "public/textures/carbon/weave.png",
]) {
  const src = path.join(assetBackupDir, rel);
  if (fs.existsSync(src)) {
    fs.copyFileSync(src, path.join(cwd, rel));
    console.log("↩️  已恢复 V2 资源:", rel);
  }
}
console.log("✅ V3 回滚完成。");
