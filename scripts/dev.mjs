import http from "node:http";
import { readFile, stat } from "node:fs/promises";
import { resolve, extname, sep } from "node:path";
import { fileURLToPath } from "node:url";
import handler from "../api/roblox-stats.js";

const root = resolve(fileURLToPath(new URL("../", import.meta.url)));
const config = JSON.parse(
  await readFile(new URL("../vercel.json", import.meta.url)),
);
const port = Number(process.env.PORT || 4173);
const types = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".webp": "image/webp",
  ".jpg": "image/jpeg",
  ".ico": "image/x-icon",
  ".ttf": "font/ttf",
  ".woff2": "font/woff2",
  ".xml": "application/xml",
  ".txt": "text/plain; charset=utf-8",
};
const server = http.createServer(async (req, res) => {
  for (const header of config.headers[0].headers) {
    // HTTPS upgrades and HSTS apply on Vercel; local preview uses HTTP.
    if (header.key === "Strict-Transport-Security") continue;
    res.setHeader(
      header.key,
      header.value.replace("; upgrade-insecure-requests", ""),
    );
  }
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Content-Type", "text/plain; charset=utf-8");
  try {
    const path = decodeURIComponent(
      new URL(req.url, "http://localhost").pathname,
    );
    const redirect = config.redirects.find((item) => item.source === path);
    if (redirect) {
      res.writeHead(308, { Location: redirect.destination });
      return res.end();
    }
    if (path === "/api/roblox-stats") {
      res.status = (code) => {
        res.statusCode = code;
        return res;
      };
      res.json = (data) => {
        res.setHeader("Content-Type", "application/json; charset=utf-8");
        res.end(JSON.stringify(data));
        return res;
      };
      return await handler(req, res);
    }
    if (!["GET", "HEAD"].includes(req.method)) {
      res.writeHead(405, { Allow: "GET, HEAD" });
      return res.end("Method not allowed");
    }
    // Only public site files are served; development files stay outside the preview.
    if (
      !(
        path === "/" ||
        /^\/(damn-nation|privacy|delete-account)(\/|\/index\.html)?$/.test(
          path,
        ) ||
        /^\/games\/(carpet-cleaning-simulator|drain-simulator|fit-check)(\/|\/index\.html)?$/.test(
          path,
        ) ||
        /^\/(assets|uploads)\//.test(path) ||
        ["/index.html", "/favicon.ico", "/robots.txt", "/sitemap.xml"].includes(
          path,
        )
      )
    ) {
      res.writeHead(404);
      return res.end("Not found");
    }
    let file = resolve(root, "." + path);
    if (
      (file !== root && !file.startsWith(root + sep)) ||
      path.split("/").some((part) => part.startsWith(".") && part !== "")
    ) {
      res.writeHead(404);
      return res.end("Not found");
    }
    if ((await stat(file)).isDirectory()) {
      if (!path.endsWith("/")) {
        res.writeHead(308, { Location: path + "/" });
        return res.end();
      }
      file = resolve(file, "index.html");
    }
    const data = await readFile(file);
    res.writeHead(200, {
      "Content-Type": types[extname(file)] || "application/octet-stream",
      "Content-Length": data.length,
    });
    res.end(req.method === "HEAD" ? undefined : data);
  } catch {
    res.writeHead(404);
    res.end("Not found");
  }
});
server.listen(port, "127.0.0.1", () =>
  console.log(`Local: http://127.0.0.1:${port}`),
);
process.on("SIGTERM", () => server.close());
process.on("SIGINT", () => server.close());
