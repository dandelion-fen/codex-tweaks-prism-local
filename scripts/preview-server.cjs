const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const root = path.resolve(__dirname, "..");
const types = {".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".jpg": "image/jpeg"};
const allowed = new Set(["/preview/index.html", "/preview/shell.css", "/preview/dist/preview.js", "/preview/dist/preview.css"]);
const provider = import(pathToFileURL(path.join(root, "src/usage-provider.js")).href);
const randomProvider = import(pathToFileURL(path.join(root, "src/random-wallpaper.js")).href);
const categories = new Set(["pc", "fj", "moe", "ys", "miku", "mp"]);
let randomRequests = 0;
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost");
  const pathname = url.pathname;
  const origin = `http://127.0.0.1:${server.address().port}`;
  if (req.headers.host !== `127.0.0.1:${server.address().port}` ||
      (req.headers.origin && req.headers.origin !== origin) ||
      (req.headers["sec-fetch-site"] && !["same-origin", "none"].includes(req.headers["sec-fetch-site"]))) {
    res.writeHead(403); res.end(); return;
  }
  if (pathname === "/api/wallpaper") {
    if (req.method !== "POST") { res.writeHead(405, {Allow: "POST"}); res.end(); return; }
    if (req.headers.origin !== origin || req.headers["content-type"] !== "application/json" || url.search) {
      res.writeHead(403); res.end(); return;
    }
    if (randomRequests >= 2) { res.writeHead(429); res.end(JSON.stringify({error: "已有图片正在下载，请稍后再试。"})); return; }
    const declaredLength = req.headers["content-length"];
    if (declaredLength && (!/^\d+$/.test(declaredLength) || Number(declaredLength) > 1024)) {
      res.writeHead(413); res.end(); return;
    }
    randomRequests++;
    const controller = new AbortController();
    const cancel = () => controller.abort();
    const timeout = setTimeout(() => {
      cancel();
      // An AbortSignal alone cannot interrupt an unfinished incoming body.
      if (!req.complete) req.destroy();
    }, 30000);
    res.on("close", cancel);
    req.on("aborted", cancel);
    let readingBody = true, statusCode = 400;
    try {
      const chunks = []; let length = 0;
      for await (const chunk of req) {
        length += chunk.length;
        if (length > 1024) { statusCode = 413; throw new Error("invalid-body"); }
        controller.signal.throwIfAborted();
        chunks.push(chunk);
      }
      const body = JSON.parse(Buffer.concat(chunks).toString("utf8"));
      if (!body || typeof body !== "object" || Array.isArray(body) || !categories.has(body.category)) throw new Error("invalid-category");
      const {category} = body;
      readingBody = false;
      const {fetchRandomWallpaper} = await randomProvider;
      const result = await fetchRandomWallpaper({category, signal: controller.signal});
      if (!res.destroyed) {
        res.writeHead(200, {"Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store",
          "X-Content-Type-Options": "nosniff", "Cross-Origin-Resource-Policy": "same-origin"});
        res.end(JSON.stringify(result));
      }
    } catch {
      if (!res.destroyed) {
        res.writeHead(readingBody ? statusCode : 502, {"Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store"});
        res.end(JSON.stringify({error: readingBody ? "随机背景请求无效。" : "下载失败或超时，当前背景已保留。"}));
      }
    } finally {
      clearTimeout(timeout); res.removeListener("close", cancel); req.removeListener("aborted", cancel); randomRequests--;
    }
    return;
  }
  if (req.method !== "GET") { res.writeHead(405, {Allow: "GET"}); res.end(); return; }
  if (pathname === "/api/usage") {
    if (url.search) { res.writeHead(400); res.end(); return; }
    try {
      const { readUsageSnapshot } = await provider;
      const snapshot = await readUsageSnapshot();
      res.writeHead(200, {"Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff", "Cross-Origin-Resource-Policy": "same-origin"});
      res.end(JSON.stringify(snapshot));
    } catch {
      res.writeHead(503); res.end();
    }
    return;
  }
  if (pathname === "/") {
    res.writeHead(307, {Location: `/preview/index.html${url.search}`, "Cache-Control": "no-store"});
    res.end();
    return;
  }
  let file;
  if (pathname === "/sample.jpg") file = "C:/Windows/Web/Wallpaper/Spotlight/img14.jpg";
  else {
    if (!allowed.has(pathname)) { res.writeHead(404); res.end(); return; }
    file = path.join(root, pathname);
  }
  fs.readFile(file, (error, body) => {
    if (error) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, {"Content-Type": types[path.extname(file)] || "application/octet-stream", "Cache-Control": "no-store"});
    res.end(body);
  });
});
server.listen(Number(process.env.PORT || 4387), "127.0.0.1", () => console.log(`Prism Local preview: http://127.0.0.1:${server.address().port}`));
