import { createHash } from "node:crypto";
import { cp, mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { build as bundle } from "esbuild";

const ROOT = fileURLToPath(new URL("../", import.meta.url));
const DIST = path.join(ROOT, "dist");
const TREES = path.join(ROOT, "photos", "trees");
const STATIC_ENTRIES = [
  "index.html",
  "404.html",
  "robots.txt",
  "favicon.svg",
  "tree-loader.js",
  "styles.css",
  "main.js",
  "app.js",
  "store.js",
  "gesture-learn.js",
  "hand_landmarker.task",
  "vendor",
  "LICENSE",
  "NOTICE.md",
];
const IMAGE_EXTENSIONS = new Set([".jpg", ".jpeg", ".png", ".webp", ".avif", ".gif"]);
const TREE_ID_PATTERN = /^[a-f0-9]{32}$/;
const REQUIRED_STRING_FIELDS = ["pageTitle", "brand", "recipient", "letterTitle"];

function configError(treeId, message) {
  throw new Error(`圣诞树 ${treeId}：${message}`);
}

async function loadConfig(treeId) {
  const configPath = path.join(TREES, treeId, "config.json");
  let config;
  try {
    config = JSON.parse(await readFile(configPath, "utf8"));
  } catch (error) {
    configError(treeId, `config.json 读取或解析失败（${error.message}）`);
  }
  if (!config || Array.isArray(config) || typeof config !== "object") {
    configError(treeId, "config.json 必须是对象");
  }

  for (const field of REQUIRED_STRING_FIELDS) {
    if (typeof config[field] !== "string" || !config[field].trim()) {
      configError(treeId, `${field} 必须是非空字符串`);
    }
    config[field] = config[field].trim();
  }
  if (!Number.isInteger(config.year)) configError(treeId, "year 必须是整数");
  if (!Array.isArray(config.letterMessage) || !config.letterMessage.length) {
    configError(treeId, "letterMessage 必须是非空字符串数组");
  }
  config.letterMessage = config.letterMessage.map((line, index) => {
    if (typeof line !== "string" || !line.trim()) {
      configError(treeId, `letterMessage[${index}] 必须是非空字符串`);
    }
    return line.trim();
  });
  if (!Array.isArray(config.wishes) || !config.wishes.length) {
    configError(treeId, "wishes 必须是非空数组");
  }
  config.wishes = config.wishes.map((wish, index) => {
    if (!wish || typeof wish.zh !== "string" || !wish.zh.trim() || typeof wish.en !== "string" || !wish.en.trim()) {
      configError(treeId, `wishes[${index}] 必须包含非空 zh 和 en`);
    }
    return { zh: wish.zh.trim(), en: wish.en.trim() };
  });
  for (const field of ["tagline", "introEyebrow", "dedicationFoot"]) {
    if (config[field] !== undefined && (typeof config[field] !== "string" || !config[field].trim())) {
      configError(treeId, `${field} 如果提供，必须是非空字符串`);
    }
  }

  return {
    ...config,
    tagline: config.tagline?.trim() || "愿这一树星光，落进你的掌心",
    introEyebrow: config.introEyebrow?.trim() || `A letter for ${config.brand}`,
    dedicationFoot: config.dedicationFoot?.trim() || `Merry Christmas · ${config.year}`,
  };
}

async function buildTree(treeId, templatePath) {
  if (!TREE_ID_PATTERN.test(treeId)) {
    configError(treeId, "目录名必须是 32 位小写十六进制字符");
  }
  const treeDir = path.join(TREES, treeId);
  const config = await loadConfig(treeId);
  const entries = await readdir(treeDir, { withFileTypes: true });
  const unsupported = entries.filter((entry) =>
    entry.name !== "config.json" && (!entry.isFile() || !IMAGE_EXTENSIONS.has(path.extname(entry.name).toLowerCase()))
  );
  if (unsupported.length) {
    configError(treeId, `不支持的照片或目录：${unsupported.map((entry) => entry.name).join("、")}`);
  }

  const files = entries
    .filter((entry) => entry.isFile() && IMAGE_EXTENSIONS.has(path.extname(entry.name).toLowerCase()))
    .map((entry) => entry.name)
    .sort((a, b) => a.localeCompare(b, "zh-CN", { numeric: true, sensitivity: "base" }));

  const outputDir = path.join(DIST, "trees", treeId);
  const thumbnailDir = path.join(outputDir, "thumbnails");
  const originalDir = path.join(outputDir, "original");
  const pageDir = path.join(DIST, "t", treeId);
  await Promise.all([
    mkdir(thumbnailDir, { recursive: true }),
    mkdir(originalDir, { recursive: true }),
    mkdir(pageDir, { recursive: true }),
  ]);

  const photos = [];
  for (const name of files) {
    const source = path.join(treeDir, name);
    const hash = createHash("sha256").update(`${treeId}/${name}`).digest("hex").slice(0, 12);
    const thumbnailName = `${hash}.webp`;
    await sharp(source)
      .rotate()
      .resize({ width: 1024, height: 1024, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 82 })
      .toFile(path.join(thumbnailDir, thumbnailName));
    await cp(source, path.join(originalDir, name));
    photos.push({
      name: path.basename(name, path.extname(name)),
      url: `/trees/${treeId}/thumbnails/${encodeURIComponent(thumbnailName)}`,
      fullUrl: `/trees/${treeId}/original/${encodeURIComponent(name)}`,
    });
  }

  await Promise.all([
    cp(templatePath, path.join(pageDir, "index.html")),
    writeFile(
      path.join(outputDir, "manifest.json"),
      JSON.stringify({ config, photos }, null, 2) + "\n",
      "utf8"
    ),
  ]);
  console.log(`${treeId}：${photos.length} 张照片`);
}

await mkdir(TREES, { recursive: true });
await rm(DIST, { recursive: true, force: true });
await mkdir(DIST, { recursive: true });

await Promise.all(STATIC_ENTRIES.map(async (entry) => {
  await cp(path.join(ROOT, entry), path.join(DIST, entry), { recursive: true });
}));

await bundle({
  entryPoints: [path.join(ROOT, "vendor", "hand-gesture-kit", "runtime.ts")],
  outfile: path.join(DIST, "vendor", "hand-gesture-kit.js"),
  bundle: true,
  format: "esm",
  platform: "browser",
  target: "es2020",
});

const treeEntries = await readdir(TREES, { withFileTypes: true });
const unexpectedFiles = treeEntries.filter((entry) => !entry.isDirectory() && entry.name !== ".gitkeep");
if (unexpectedFiles.length) {
  throw new Error(`photos/trees/ 中只能放置树目录：${unexpectedFiles.map((entry) => entry.name).join("、")}`);
}
const treeIds = treeEntries.filter((entry) => entry.isDirectory()).map((entry) => entry.name).sort();
for (const treeId of treeIds) {
  await buildTree(treeId, path.join(ROOT, "tree.html"));
}

console.log(`构建完成：${treeIds.length} 棵圣诞树，输出目录 dist/`);
