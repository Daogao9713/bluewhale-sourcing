import fs from "node:fs";
import path from "node:path";
import { createHash, randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import { gunzipSync } from "node:zlib";

const here = path.dirname(fileURLToPath(import.meta.url));
const sha = (data) => createHash("sha256").update(data).digest("hex");
const read = (p) => fs.readFileSync(p);
const [action = "check", requested] = process.argv.slice(2);
const archivePath = path.join(here, "payload.gz");
function unpack(data) {
  const payload = JSON.parse(gunzipSync(data).toString());
  if (payload.version !== 4) throw Error("Invalid package");
  return payload;
}
function findRoot() {
  const paths = requested
    ? [requested]
    : [
        here,
        path.dirname(here),
        process.cwd(),
        path.resolve(here, "../bluewhale-sourcing"),
      ];
  for (const p of paths) {
    const file = path.resolve(p, "package.json");
    if (
      fs.existsSync(file) &&
      JSON.parse(read(file).toString()).name === "bluewhale-sourcing"
    )
      return fs.realpathSync(p);
  }
  throw Error(
    "未找到项目。请把整个 XY4 文件夹放在 bluewhale-sourcing 项目根目录内，或将项目文件夹拖到安装脚本上。",
  );
}
function target(root, key) {
  if (
    !/^(app|public|components)\/[a-zA-Z0-9._/\[\]-]+$/.test(key) ||
    key.split("/").some((k) => !k || k === "." || k === "..")
  )
    throw Error("路径校验失败 " + key);
  let file = root;
  for (const part of key.split("/")) {
    file = path.join(file, part);
    if (fs.lstatSync(file, { throwIfNoEntry: false })?.isSymbolicLink())
      throw Error("跳过符号链接，已中止 " + file);
  }
  return file;
}
function replace(file, bytes) {
  if (bytes === null) {
    if (fs.existsSync(file)) fs.unlinkSync(file);
    return;
  }
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const temp = file + ".tmp-" + randomUUID();
  try {
    fs.writeFileSync(temp, bytes, { flag: "wx" });
    fs.renameSync(temp, file);
  } finally {
    fs.rmSync(temp, { force: true });
  }
}
function readFile(file) {
  return fs.existsSync(file) ? read(file) : null;
}
const hash = (bytes) => (bytes === null ? null : sha(bytes));
function normalized(bytes) {
  return bytes === null
    ? null
    : sha(
        bytes
          .toString()
          .replace(/^\uFEFF/, "")
          .replaceAll("\r\n", "\n")
          .trimEnd(),
      );
}
function apply(changes) {
  const done = [];
  try {
    for (const row of changes) {
      if (hash(readFile(row.file)) !== hash(row.before))
        throw Error("写入期间检测到外部变更 " + row.file);
      replace(row.file, row.after);
      done.push(row);
    }
  } catch (e) {
    for (const row of done.reverse()) {
      try {
        if (hash(readFile(row.file)) === hash(row.after))
          replace(row.file, row.before);
      } catch {
        console.error("需要手动恢复 " + row.file);
      }
    }
    throw e;
  }
}
function run() {
  if (!["check", "install", "rollback"].includes(action))
    throw Error("node upgrade.mjs check|install|rollback [project-directory]");
  const root = findRoot();
  console.log("项目", root);
  const archive = read(archivePath);
  if (sha(archive) !== "0a34ff481bdd1ff5923b14ed50e41fdbf6fa36c65455d606a97919702806bec6")
    throw Error("升级资源校验失败，请重新解压。");
  const { entries, requires } = unpack(archive);
  const base = path.join(
    path.dirname(root),
    "." + path.basename(root) + "-xy4-backups",
  );
  const db = path.join(base, "active.json");
  if (fs.lstatSync(base, { throwIfNoEntry: false })?.isSymbolicLink())
    throw Error("备份目录不能是符号链接");
  if (action === "rollback") {
    if (!fs.existsSync(db)) {
      console.log("没有待回滚的 V4 安装。");
      return;
    }
    const snapshot = JSON.parse(read(db).toString());
    if (snapshot.root !== root || !/^v4-[a-f0-9-]+$/.test(snapshot.id))
      throw Error("项目与备份不匹配");
    const changes = [];
    for (const row of snapshot.files) {
      if (!Object.hasOwn(entries, row.key)) throw Error("未知备份路径");
      const file = target(root, row.key),
        before = readFile(file);
      const after =
        row.old === null
          ? null
          : read(target(path.join(base, snapshot.id), row.key));
      if (hash(after) !== row.old)
        throw Error("备份有变更，停止恢复 " + row.key);
      if (hash(before) === row.old) continue;
      if (hash(before) !== row.new)
        throw Error(
          "安装后文件已被修改，请先另存并恢复到安装版再回滚：" + row.key,
        );
      changes.push({ file, before, after });
    }
    apply(changes);
    fs.renameSync(db, path.join(base, snapshot.id, "restored.json"));
    console.log("回滚完成，恢复文件数", changes.length);
    return;
  }
  const missing = requires.filter(
    (key) => !fs.existsSync(path.join(root, key)),
  );
  if (missing.length)
    throw Error("需要原项目和 V3 模块，缺少 " + missing.join(", "));
  const changes = [],
    conflicts = [];
  for (const [key, entry] of Object.entries(entries)) {
    const file = target(root, key),
      before = readFile(file),
      after = Buffer.from(entry.data, "base64");
    if (hash(before) === hash(after)) continue;
    if (normalized(before) !== entry.base) {
      conflicts.push(key);
      continue;
    }
    changes.push({ key, file, before, after });
  }
  if (conflicts.length)
    throw Error(
      "以下文件与适配版本不同，已停止，未覆盖本地修改：\n" +
        conflicts.join("\n"),
    );
  if (!changes.length) {
    console.log("当前已是此版本。");
    return;
  }
  if (fs.existsSync(db))
    throw Error("发现未完成或已修改的安装，请先用同版本脚本执行 rollback。");
  console.log("将更新", changes.length, "个文件。备份位置", base);
  for (const row of changes)
    console.log(row.before === null ? "+" : "~", row.key);
  if (action === "check") return;
  fs.mkdirSync(base, { recursive: true });
  const id = "v4-" + randomUUID();
  const directory = path.join(base, id);
  fs.mkdirSync(directory);
  const files = changes.map(({ key, before, after }) => {
    if (before !== null) replace(target(directory, key), before);
    return { key, old: hash(before), new: hash(after) };
  });
  fs.writeFileSync(db, JSON.stringify({ id, root, files }, null, 2), {
    flag: "wx",
  });
  try {
    apply(changes);
  } catch (e) {
    if (changes.every((row) => hash(readFile(row.file)) === hash(row.before)))
      fs.renameSync(db, path.join(directory, "aborted.json"));
    throw e;
  }
  console.log("V4 安装完成。请重启本地开发服务器。");
}
try {
  run();
} catch (e) {
  console.error(e.message);
  process.exitCode = 1;
}
