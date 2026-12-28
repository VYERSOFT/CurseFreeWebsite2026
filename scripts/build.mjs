import { cp, mkdir, readdir, rm } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";

const root = fileURLToPath(new URL("../", import.meta.url));
const output = resolve(root, "dist");
// Only this generated output directory is replaced. Source files are never removed.
await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });
const publicFiles = [
  "index.html",
  "damn-nation",
  "games",
  "privacy",
  "delete-account",
  "assets",
  "uploads",
  "robots.txt",
  "sitemap.xml",
  "favicon.ico",
];
// Preserve existing image URLs without publishing development files.
for (const entry of await readdir(root, { withFileTypes: true })) {
  if (entry.isFile() && /\.(png|jpe?g|webp|gif|svg)$/i.test(entry.name))
    publicFiles.push(entry.name);
}
for (const name of publicFiles)
  await cp(resolve(root, name), resolve(output, name), { recursive: true });
console.log(
  "Published site files prepared in dist/. Vercel builds api/ separately.",
);
