import { spawn } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { composeSoundtrack } from "./audio.mjs";
import { launch } from "./cdp.mjs";

const root = resolve(import.meta.dirname, "..", "..");
const outDir = resolve(root, "src", "2027", "public", "assets");
const FPS = 30;
const stills = process.argv.includes("--stills");

const siteHtml = readFileSync(resolve(root, "src", "2027", "index.html"), "utf8");
const sheep = siteHtml.match(/<svg class="sheep"[\s\S]*?<\/svg>/)?.[0];
if (!sheep) throw new Error("sheep artwork not found in src/2027/index.html");

const page = await launch({ width: 1920, height: 1080 });
await page.goto(pathToFileURL(resolve(import.meta.dirname, "rewind.html")).href, 1500);
await page.eval(`document.getElementById("sheep-slot").outerHTML = ${JSON.stringify(sheep.replace('class="sheep"', 'class="sheep a rise"').replace(' id="thread-start"', ""))}; true`);
const duration = await page.eval("window.DURATION");
for (let ms = 0; ms <= duration; ms += 500) await page.eval(`window.seek(${ms}); true`);
await page.eval("document.fonts.ready.then(() => true)");
await page.sleep(800);

const frame = async (ms) => {
  await page.eval(`window.seek(${ms}); new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => done(true))))`);
  const { data } = await page.send("Page.captureScreenshot", { format: "jpeg", quality: 94, optimizeForSpeed: true });
  return Buffer.from(data, "base64");
};

if (stills) {
  const dir = join(tmpdir(), "cny-rewind-stills");
  mkdirSync(dir, { recursive: true });
  const times = [1000, 2800, 5600, 9500, 13500, 17000, 19200, 22000, 23500, 26800, 31000, 33000, 37500, 42500];
  for (const ms of times) writeFileSync(join(dir, `t${String(ms).padStart(5, "0")}.jpg`), await frame(ms));
  console.log(dir);
  console.log(JSON.stringify(page.logs));
  await page.close();
  process.exit(0);
}

const wavPath = join(tmpdir(), "cny-rewind-2027.wav");
writeFileSync(wavPath, composeSoundtrack(duration / 1000));

const ffmpeg = spawn("ffmpeg", [
  "-y", "-loglevel", "error",
  "-f", "image2pipe", "-framerate", String(FPS), "-c:v", "mjpeg", "-i", "-",
  "-i", wavPath,
  "-c:v", "libx264", "-preset", "slow", "-crf", "24", "-pix_fmt", "yuv420p", "-profile:v", "high",
  "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart", "-shortest",
  resolve(outDir, "rewind-2027.mp4")
], { stdio: ["pipe", "inherit", "inherit"] });
const finished = new Promise((done, fail) => ffmpeg.on("exit", (code) => (code === 0 ? done() : fail(new Error(`ffmpeg exited ${code}`)))));

const total = Math.floor((duration / 1000) * FPS);
for (let index = 0; index < total; index++) {
  const buffer = await frame((index / FPS) * 1000);
  if (!ffmpeg.stdin.write(buffer)) await new Promise((done) => ffmpeg.stdin.once("drain", done));
  if (index % 150 === 0) console.log(`frame ${index}/${total}`);
}
ffmpeg.stdin.end();
await finished;

writeFileSync(resolve(outDir, "rewind-2027-poster.jpg"), await frame(43000));
console.log(JSON.stringify(page.logs));
await page.close();
console.log("done");
