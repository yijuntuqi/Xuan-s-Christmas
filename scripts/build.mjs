import { createHash } from "node:crypto";
import { cp, mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { build as bundle } from "esbuild";

const ROOT = fileURLToPath(new URL("../", import.meta.url));
const DIST = path.join(ROOT, "dist");
const PHOTOS = path.join(ROOT, "photos");
const STATIC_ENTRIES = [
  "index.html",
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

await mkdir(PHOTOS, { recursive: true });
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

const entries = await readdir(PHOTOS, { withFileTypes: true });
const unsupported = entries.filter((entry) =>
  entry.isFile() && entry.name !== ".gitkeep" && !IMAGE_EXTENSIONS.has(path.extname(entry.name).toLowerCase())
);
if (unsupported.length) {
  throw new Error(`不支持的照片格式：${unsupported.map((entry) => entry.name).join("、")}`);
}

const files = entries
  .filter((entry) => entry.isFile() && IMAGE_EXTENSIONS.has(path.extname(entry.name).toLowerCase()))
  .map((entry) => entry.name)
  .sort((a, b) => a.localeCompare(b, "zh-CN", { numeric: true, sensitivity: "base" }));

const thumbnailDir = path.join(DIST, "photos", "thumbnails");
const originalDir = path.join(DIST, "photos", "original");
await mkdir(thumbnailDir, { recursive: true });
await mkdir(originalDir, { recursive: true });

const photos = [];
for (const name of files) {
  const source = path.join(PHOTOS, name);
  const hash = createHash("sha256").update(name).digest("hex").slice(0, 12);
  const thumbnailName = `${hash}.webp`;
  await sharp(source)
    .rotate()
    .resize({ width: 1024, height: 1024, fit: "inside", withoutEnlargement: true })
    .webp({ quality: 82 })
    .toFile(path.join(thumbnailDir, thumbnailName));
  await cp(source, path.join(originalDir, name));
  photos.push({
    name: path.basename(name, path.extname(name)),
    url: `./photos/thumbnails/${encodeURIComponent(thumbnailName)}`,
    fullUrl: `./photos/original/${encodeURIComponent(name)}`,
  });
}

await writeFile(
  path.join(DIST, "photos", "manifest.json"),
  JSON.stringify({ photos }, null, 2) + "\n",
  "utf8"
);

const manifest = JSON.parse(await readFile(path.join(DIST, "photos", "manifest.json"), "utf8"));
console.log(`构建完成：${manifest.photos.length} 张照片，输出目录 dist/`);
