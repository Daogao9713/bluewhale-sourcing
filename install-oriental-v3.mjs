#!/usr/bin/env node
/**
 * Bluewhale Sourcing — V3.0 环境艺术与性能重构一键安装脚本
 * - 安全将 @import 插入 app/globals.css 顶部
 * - 绝不覆盖原有 lib/validation/url.ts
 * - 自动备份并生成 rollback-oriental-v3.mjs
 */

import fs from "node:fs";
import path from "node:path";

const cwd = process.cwd();
if (!fs.existsSync(path.join(cwd, "package.json"))) {
  console.error("❌ 请在 bluewhale-sourcing 仓库根目录运行本脚本。");
  process.exit(1);
}

const ts = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
const backupDir = path.join(cwd, `.oriental-v3-backup-${ts}`);
const backedUp = [];

for (const rel of ["app/globals.css", "app/page.tsx"]) {
  const full = path.join(cwd, rel);
  if (!fs.existsSync(full)) continue;
  const dest = path.join(backupDir, rel);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(full, dest);
  backedUp.push(rel);
  console.log(`📦 已备份: ${rel}`);
}

const globalsPath = path.join(cwd, "app/globals.css");
const importStmt = '@import "../styles/oriental-v3.css";';
if (fs.existsSync(globalsPath)) {
  const lines = fs
    .readFileSync(globalsPath, "utf8")
    .split(/\r?\n/)
    .filter((l) => !l.includes("oriental-v3.css"));
  let idx = 0;
  for (let i = 0; i < lines.length; i++) {
    const t = lines[i].trim();
    if (t === "" || t.startsWith("/*") || t.startsWith("*")) continue;
    if (t.startsWith("@charset") || t.startsWith("@import")) idx = i + 1;
    else break;
  }
  lines.splice(idx, 0, importStmt);
  fs.writeFileSync(globalsPath, lines.join("\n"), "utf8");
  console.log("✅ 已在 app/globals.css 顶部引入 styles/oriental-v3.css");
}

const pagePath = path.join(cwd, "app/page.tsx");
fs.writeFileSync(
  pagePath,
  `import OrientalExperienceV3 from "@/components/oriental-v3/OrientalExperienceV3";\n\nexport default function HomePage() {\n  return <OrientalExperienceV3 />;\n}\n`,
  "utf8"
);
console.log("✅ 已将 app/page.tsx 切换为 V3.0 环境艺术与性能重构首页");

const rollbackPath = path.join(cwd, "rollback-oriental-v3.mjs");
fs.writeFileSync(
  rollbackPath,
  `#!/usr/bin/env node\nimport fs from "node:fs";\nimport path from "node:path";\nconst cwd = process.cwd();\nconst backupDir = ${JSON.stringify(backupDir)};\nfor (const rel of ${JSON.stringify(backedUp)}) {\n  const s = path.join(backupDir, rel);\n  if (fs.existsSync(s)) { fs.copyFileSync(s, path.join(cwd, rel)); console.log("↩️  已恢复:", rel); }\n}\nconsole.log("✅ V3 回滚完成。");\n`,
  "utf8"
);
console.log(`🛡️  已生成一键回滚脚本: rollback-oriental-v3.mjs`);
console.log("\n🎉 V3.0 安装完成！请运行：\n   npx tsc --noEmit && npm run build && npm run start");
