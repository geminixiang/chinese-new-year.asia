import { cp, mkdir, rm } from "node:fs/promises";
import { resolve } from "node:path";

const projectRoot = resolve(import.meta.dirname, "..");
const distRoot = resolve(projectRoot, "dist");

await rm(distRoot, { recursive: true, force: true });
await mkdir(distRoot, { recursive: true });

for (const year of ["2026", "2027"]) {
  await cp(
    resolve(projectRoot, "dist-years", year),
    resolve(distRoot, year),
    { recursive: true }
  );
}

// The legacy 2026 page loads a classic script, which Vite intentionally leaves
// external instead of copying into its build output.
await mkdir(resolve(distRoot, "2026", "js"), { recursive: true });
await cp(
  resolve(projectRoot, "src", "2026", "js", "script.js"),
  resolve(distRoot, "2026", "js", "script.js")
);

await cp(
  resolve(projectRoot, "cloudflare", "_worker.js"),
  resolve(distRoot, "_worker.js")
);
for (const file of ["robots.txt", "sitemap.xml"]) {
  await cp(
    resolve(projectRoot, "cloudflare", file),
    resolve(distRoot, file)
  );
}

console.log("Assembled Cloudflare Pages output in dist/");
