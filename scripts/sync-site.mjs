import { createHash } from "node:crypto";
import { readFile, writeFile, readdir } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const pages = [
  "index.html",
  "damn-nation/index.html",
  "privacy/index.html",
  "delete-account/index.html",
];
for (const name of await readdir(resolve(root, "games")))
  pages.push(`games/${name}/index.html`);
const versions = {};
for (const name of ["site.css", "site.js"])
  versions[name] = createHash("sha256")
    .update(await readFile(resolve(root, "assets", name)))
    .digest("hex")
    .slice(0, 10);
const hashes = new Set();
for (const page of pages) {
  const path = resolve(root, page);
  let html = await readFile(path, "utf8");
  for (const [name, version] of Object.entries(versions))
    html = html.replaceAll(
      new RegExp(`/assets/${name.replace(".", "\\.")}\\?v=[a-f0-9]+`, "g"),
      `/assets/${name}?v=${version}`,
    );
  for (const [, data] of html.matchAll(
    /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g,
  )) {
    JSON.parse(data);
    hashes.add(
      `'sha256-${createHash("sha256").update(data).digest("base64")}'`,
    );
  }
  await writeFile(path, html);
}
const configPath = resolve(root, "vercel.json");
const config = JSON.parse(await readFile(configPath, "utf8"));
const csp = config.headers[0].headers.find(
  (header) => header.key === "Content-Security-Policy",
);
csp.value = csp.value.replace(
  /script-src [^;]+;/,
  `script-src 'self' ${[...hashes].join(" ")};`,
);
await writeFile(configPath, JSON.stringify(config, null, 2) + "\n");
console.log(
  `Synced asset versions and structured-data hashes for ${pages.length} pages.`,
);
