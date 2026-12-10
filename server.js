const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = 5173;
const ROOT = path.join(__dirname, "dist");
const NOT_FOUND = path.join(ROOT, "404.html");
const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".bmp": "image/bmp",
  ".svg": "image/svg+xml",
  ".wasm": "application/wasm",
  ".task": "application/octet-stream",
  ".tgz": "application/gzip",
};

function sendNotFound(res) {
  fs.readFile(NOT_FOUND, (error, data) => {
    if (error) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("404 Not Found");
      return;
    }
    res.writeHead(404, { "Content-Type": MIME[".html"] });
    res.end(data);
  });
}

const server = http.createServer((req, res) => {
  let urlPath;
  try {
    urlPath = decodeURIComponent((req.url || "/").split("?")[0]);
  } catch (error) {
    res.writeHead(400, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("400 Bad Request");
    return;
  }

  if (/^\/t\/[a-f0-9]{32}$/.test(urlPath)) {
    res.writeHead(308, { Location: urlPath + "/" });
    res.end();
    return;
  }
  if (urlPath === "/") urlPath = "/index.html";
  else if (urlPath.endsWith("/")) urlPath += "index.html";

  const fp = path.resolve(ROOT, "." + urlPath);
  if (fp !== ROOT && !fp.startsWith(ROOT + path.sep)) {
    res.writeHead(403, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("403 Forbidden");
    return;
  }

  if (urlPath.startsWith("/t/") || urlPath.startsWith("/trees/")) {
    res.setHeader("X-Robots-Tag", "noindex, nofollow, noarchive");
  }
  const ext = path.extname(fp).toLowerCase();
  const ctype = MIME[ext] || "application/octet-stream";
  fs.readFile(fp, (err, data) => {
    if (err) {
      sendNotFound(res);
      return;
    }
    res.writeHead(200, { "Content-Type": ctype });
    res.end(data);
  });
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`✅ Server running at http://127.0.0.1:${PORT}`);
});
