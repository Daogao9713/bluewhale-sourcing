#!/usr/bin/env node
/**
 * Bluewhale Sourcing — 东方工业美学 V2.0 一键安装与自动回滚脚本
 * 修复事项：
 *  1. 严格按 CSS 规范将 @import 插入到 app/globals.css 顶部现有 @import 之后（绝不追加到文件末尾）
 *  2. 绝不覆盖现有的 lib/validation/url.ts
 *  3. 完整备份修改文件，并自动生成 rollback-oriental-v2.mjs 一键回滚脚本
 *  4. 支持重复安全执行（幂等）
 */

import fs from "node:fs";
import path from "node:path";

const cwd = process.cwd();
if (!fs.existsSync(path.join(cwd, "package.json"))) {
  console.error("❌ 请在 bluewhale-sourcing 仓库根目录（包含 package.json）运行本脚本。");
  process.exit(1);
}

const ts = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
const backupDir = path.join(cwd, `.oriental-v2-backup-${ts}`);
const backedUpFiles = [];

function backupIfExists(relPath) {
  const full = path.join(cwd, relPath);
  if (!fs.existsSync(full)) return;
  const dest = path.join(backupDir, relPath);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(full, dest);
  backedUpFiles.push(relPath);
  console.log(`📦 已备份: ${relPath}`);
}

backupIfExists("app/globals.css");
backupIfExists("app/page.tsx");

// 1. Insert @import at TOP of app/globals.css (immediately after existing @import/@charset lines)
const globalsPath = path.join(cwd, "app/globals.css");
const importStmt = '@import "../styles/oriental-industrial.css";';

if (fs.existsSync(globalsPath)) {
  const raw = fs.readFileSync(globalsPath, "utf8");
  // Remove any mistakenly appended trailing import from V1 if present
  const cleanedLines = raw
    .split(/\r?\n/)
    .filter((line) => !line.includes("oriental-industrial.css"));

  // Find index right after last top-level @charset / @import line
  let insertIdx = 0;
  for (let i = 0; i < cleanedLines.length; i++) {
    const trimmed = cleanedLines[i].trim();
    if (trimmed === "" || trimmed.startsWith("/*") || trimmed.startsWith("*")) {
      continue;
    }
    if (trimmed.startsWith("@charset") || trimmed.startsWith("@import")) {
      insertIdx = i + 1;
    } else {
      break;
    }
  }

  cleanedLines.splice(insertIdx, 0, importStmt);
  fs.writeFileSync(globalsPath, cleanedLines.join("\n"), "utf8");
  console.log("✅ 已按 CSS 规范在 app/globals.css 顶部插入 oriental-industrial.css 引入");
} else {
  fs.mkdirSync(path.dirname(globalsPath), { recursive: true });
  fs.writeFileSync(globalsPath, `${importStmt}\n`, "utf8");
  console.log("✅ 已创建 app/globals.css");
}

// 2. Point app/page.tsx to V2 IndustrialExperience
const pagePath = path.join(cwd, "app/page.tsx");
const pageCode = `import IndustrialExperience from "@/components/oriental/experience/IndustrialExperience";

export default function HomePage() {
  return <IndustrialExperience />;
}
`;
fs.writeFileSync(pagePath, pageCode, "utf8");
console.log("✅ 已更新 app/page.tsx 指向 V2.0 七幕连续滚动体验（IndustrialExperience）");

// 3. Generate one-click rollback script
const rollbackPath = path.join(cwd, "rollback-oriental-v2.mjs");
const rollbackCode = `#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";

const cwd = process.cwd();
const backupDir = ${JSON.stringify(backupDir)};
const files = ${JSON.stringify(backedUpFiles)};

for (const rel of files) {
  const src = path.join(backupDir, rel);
  const dst = path.join(cwd, rel);
  if (fs.existsSync(src)) {
    fs.copyFileSync(src, dst);
    console.log("↩️  已恢复:", rel);
  }
}
console.log("✅ 回滚完成。");
`;
fs.writeFileSync(rollbackPath, rollbackCode, "utf8");
console.log(`🛡️  已生成一键回滚脚本: rollback-oriental-v2.mjs（备份目录: ${path.basename(backupDir)}）`);

console.log("\n🎉 V2.0 安装完成！建议立即运行以下命令验证：");
console.log("   npx tsc --noEmit");
console.log("   npm run lint");
console.log("   npm run build");
