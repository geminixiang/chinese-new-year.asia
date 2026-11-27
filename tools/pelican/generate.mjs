import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const ROUNDS = [
  { name: "still", prompt: "Generate an SVG of a pelican riding a bicycle", dir: "pelicans" },
  { name: "animated", prompt: "Generate an animated SVG of a pelican riding a bicycle", dir: "pelicans-animated" }
];
const root = resolve(import.meta.dirname, "..", "..");
const rawRoot = process.env.PELICAN_RAW_DIR || join(tmpdir(), "cny-pelican-raw");
const assetRoot = resolve(root, "src", "2027", "public", "assets");
const dataPath = resolve(root, "src", "2027", "js", "pelican-data.js");
const buildOnly = process.argv.includes("--build-only");
const onlyRound = process.argv.find((arg) => arg.startsWith("--round="))?.slice(8);

const NOT_TEXT_MODELS = /image|imagine|tts|video/i;
const VARIANT_SUFFIX = /-(high|xhigh|thinking|1m|tiered|medium)$/;
const FORBIDDEN = [/<script/i, /<foreignObject/i, /\son[a-z]+\s*=/i, /javascript:/i, /<(image|a|iframe|embed|object)\b/i, /(href|src)\s*=\s*["']\s*(https?:|\/\/|data:)/i, /@import/i, /url\(\s*["']?\s*(https?:|\/\/|data:)/i, /<!ENTITY/i, /<!DOCTYPE/i];
const MOVES = /<animate\b|<animateTransform\b|<animateMotion\b|<set\b|@keyframes/i;
const MALFORMED_COMMENT = /<!--(?:(?!-->)[\s\S])*?--(?!>)/;
const FAMILIES = [["Claude", /^claude/], ["GPT", /^(gpt|codex)/], ["Gemini", /^gemini/], ["Grok", /^grok/]];

const canonical = (id) => id
  .replace(/^[a-z]+\//, "")
  .replace(/\./g, "-")
  .replace(VARIANT_SUFFIX, "")
  .replace(/^claude-5-fable$/, "claude-fable-5")
  .replace(/-\d{8}$/, "");

const family = (key) => FAMILIES.find(([, pattern]) => pattern.test(key))?.[0] ?? "其他";

function extractSvg(text) {
  if (!text) return null;
  const end = text.lastIndexOf("</svg>");
  if (end < 0) return null;
  const openings = [...text.slice(0, end).matchAll(/<svg\b[^>]*>/gi)];
  const opening = openings.find((match) => match[0].includes("xmlns")) ?? openings[0];
  return opening ? text.slice(opening.index, end + 6) : null;
}

function classify(errors) {
  const text = errors.join(" ");
  if (/no longer available|not_found|not-found|does not exist|not supported/i.test(text)) return "gone";
  if (/spending-limit|out of credits|\b402\b/i.test(text)) return "quota";
  if (/no svg/i.test(text)) return "nosvg";
  return "error";
}

async function collect(round) {
  const baseUrl = process.env.PELICAN_BASE_URL?.replace(/\/$/, "");
  const apiKey = process.env.PELICAN_API_KEY;
  if (!baseUrl || !apiKey) throw new Error("Set PELICAN_BASE_URL and PELICAN_API_KEY to an OpenAI-compatible endpoint.");
  const headers = { authorization: `Bearer ${apiKey}`, "content-type": "application/json" };
  const rawDir = join(rawRoot, round.name);
  mkdirSync(rawDir, { recursive: true });

  const listed = (await (await fetch(`${baseUrl}/v1/models`, { headers })).json()).data;
  const chosen = new Map();
  const rank = (id) => (id.includes("/") ? 2 : 0) + (VARIANT_SUFFIX.test(id) ? 1 : 0);
  for (const model of listed) {
    if (NOT_TEXT_MODELS.test(model.id)) continue;
    const key = canonical(model.id);
    if (!chosen.has(key) || rank(model.id) < rank(chosen.get(key))) chosen.set(key, model.id);
  }

  const call = async (path, body, pick) => {
    const response = await fetch(`${baseUrl}${path}`, { method: "POST", headers, body: JSON.stringify(body), signal: AbortSignal.timeout(600000) });
    const text = await response.text();
    if (!response.ok) throw new Error(`${response.status}: ${text.slice(0, 240)}`);
    const json = JSON.parse(text);
    return { text: pick(json), tokens: json.usage?.completion_tokens ?? json.usage?.output_tokens ?? null };
  };
  const apis = [
    (id) => call("/v1/chat/completions", { model: id, messages: [{ role: "user", content: round.prompt }], max_tokens: 32000, stream: false }, (json) => {
      const content = json.choices?.[0]?.message?.content;
      return typeof content === "string" ? content : (content ?? []).map((part) => part.text ?? "").join("");
    }),
    (id) => call("/v1/responses", { model: id, input: round.prompt, max_output_tokens: 32000 }, (json) => json.output_text ?? (json.output ?? []).flatMap((item) => item.content ?? []).map((part) => part.text ?? "").join(""))
  ];

  const run = async ([key, id]) => {
    const metaPath = join(rawDir, `${key}.json`);
    if (existsSync(metaPath) && JSON.parse(readFileSync(metaPath, "utf8")).ok) return;
    const started = Date.now();
    const meta = { key, id, ok: false, errors: [] };
    for (const api of apis) {
      try {
        const result = await api(id);
        meta.usage = { completion_tokens: result.tokens };
        const svg = extractSvg(result.text);
        if (svg) {
          writeFileSync(join(rawDir, `${key}.svg`), svg);
          meta.ok = true;
          break;
        }
        meta.errors.push(`no svg in ${result.text?.length ?? 0} chars`);
        if (result.text) break;
      } catch (error) {
        meta.errors.push(String(error.message ?? error).slice(0, 300));
      }
    }
    meta.seconds = Math.round((Date.now() - started) / 1000);
    writeFileSync(metaPath, JSON.stringify(meta, null, 1));
    console.log(`${round.name} ${meta.ok ? "ok  " : "FAIL"} ${key} ${meta.seconds}s`);
  };

  const queue = [...chosen.entries()];
  await Promise.all(Array.from({ length: 6 }, async () => {
    while (queue.length) await run(queue.shift());
  }));
}

function readRound(round) {
  const rawDir = join(rawRoot, round.name);
  const outDir = join(assetRoot, round.dir);
  rmSync(outDir, { recursive: true, force: true });
  mkdirSync(outDir, { recursive: true });
  const results = new Map();
  if (!existsSync(rawDir)) return results;
  for (const file of readdirSync(rawDir).filter((name) => name.endsWith(".json"))) {
    const meta = JSON.parse(readFileSync(join(rawDir, file), "utf8"));
    if (!meta.ok) {
      results.set(meta.key, { status: classify(meta.errors) });
      continue;
    }
    const svg = extractSvg(readFileSync(join(rawDir, `${meta.key}.svg`), "utf8"));
    if (!svg || FORBIDDEN.some((pattern) => pattern.test(svg)) || !/xmlns\s*=\s*["']http:\/\/www\.w3\.org\/2000\/svg["']/.test(svg)) {
      results.set(meta.key, { status: "unsafe" });
      continue;
    }
    writeFileSync(join(outDir, `${meta.key}.svg`), svg);
    const broken = MALFORMED_COMMENT.test(svg);
    results.set(meta.key, { status: "ok", seconds: meta.seconds, tokens: meta.usage?.completion_tokens ?? meta.usage?.output_tokens ?? null, bytes: Buffer.byteLength(svg), moves: !broken && MOVES.test(svg), ...(broken ? { broken: true } : {}) });
  }
  return results;
}

function build() {
  const [still, animated] = ROUNDS.map(readRound);
  const releases = JSON.parse(readFileSync(resolve(import.meta.dirname, "release-dates.json"), "utf8"));
  const naturalKey = (key) => key.replace(/\d+/g, (digits) => digits.padStart(4, "0"));
  const entries = [...still.entries()]
    .map(([key, result]) => {
      const { moves, ...rest } = result;
      const entry = { key, family: family(key), ...rest };
      if (animated.has(key)) entry.animated = animated.get(key);
      if (releases[key]) {
        entry.released = releases[key].date;
        if (releases[key].label) entry.releasedLabel = releases[key].label;
      }
      return entry;
    })
    .sort((a, b) => naturalKey(a.key).localeCompare(naturalKey(b.key)));

  const date = process.env.PELICAN_DATE || new Date(Date.now() + 8 * 3600000).toISOString().slice(0, 10);
  const prompts = Object.fromEntries(ROUNDS.map((round) => [round.name, round.prompt]));
  writeFileSync(dataPath, `export const PELICAN_PROMPTS = ${JSON.stringify(prompts, null, 2)};\nexport const PELICAN_DATE = ${JSON.stringify(date)};\nexport const PELICANS = ${JSON.stringify(entries, null, 2)};\n`);
  const count = (list, status) => list.filter((item) => item?.status === status).length;
  const moving = entries.map((entry) => entry.animated);
  const undated = entries.filter((entry) => entry.status === "ok" && !entry.released).map((entry) => entry.key);
  if (undated.length) console.log(`no release date: ${undated.join(", ")}`);
  console.log(`still: total ${entries.length}, ok ${count(entries, "ok")}`);
  console.log(`broken: still ${entries.filter((entry) => entry.broken).length}, animated ${moving.filter((item) => item?.broken).length}`);
  console.log(`animated: ok ${count(moving, "ok")}, actually moving ${moving.filter((item) => item?.moves).length}, unsafe ${count(moving, "unsafe")}, nosvg ${count(moving, "nosvg")}`);
}

if (!buildOnly) {
  for (const round of ROUNDS) {
    if (!onlyRound || onlyRound === round.name) await collect(round);
  }
}
build();
