import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const PROMPT = "Generate an SVG of a pelican riding a bicycle";
const root = resolve(import.meta.dirname, "..", "..");
const rawDir = process.env.PELICAN_RAW_DIR || join(tmpdir(), "cny-pelican-raw");
const svgDir = resolve(root, "src", "2027", "public", "assets", "pelicans");
const dataPath = resolve(root, "src", "2027", "js", "pelican-data.js");
const buildOnly = process.argv.includes("--build-only");

const NOT_TEXT_MODELS = /image|imagine|tts|video/i;
const VARIANT_SUFFIX = /-(high|xhigh|thinking|1m|tiered|medium)$/;
const FORBIDDEN = [/<script/i, /<foreignObject/i, /\son[a-z]+\s*=/i, /javascript:/i, /<(image|a|iframe|embed|object)\b/i, /(href|src)\s*=\s*["']\s*(https?:|\/\/|data:)/i, /@import/i, /url\(\s*["']?\s*(https?:|\/\/|data:)/i, /<!ENTITY/i, /<!DOCTYPE/i];
const FAMILIES = [["Claude", /^claude/], ["GPT", /^(gpt|codex)/], ["Gemini", /^gemini/], ["Grok", /^grok/]];

const canonical = (id) => id
  .replace(/^[a-z]+\//, "")
  .replace(/\./g, "-")
  .replace(VARIANT_SUFFIX, "")
  .replace(/^claude-5-fable$/, "claude-fable-5")
  .replace(/-\d{8}$/, "");

const family = (key) => FAMILIES.find(([, pattern]) => pattern.test(key))?.[0] ?? "其他";

function classify(errors) {
  const text = errors.join(" ");
  if (/no longer available|not_found|not-found|does not exist/i.test(text)) return "gone";
  if (/spending-limit|out of credits|\b402\b/i.test(text)) return "quota";
  if (/no svg/i.test(text)) return "nosvg";
  return "error";
}

async function collect() {
  const baseUrl = process.env.PELICAN_BASE_URL?.replace(/\/$/, "");
  const apiKey = process.env.PELICAN_API_KEY;
  if (!baseUrl || !apiKey) throw new Error("Set PELICAN_BASE_URL and PELICAN_API_KEY to an OpenAI-compatible endpoint.");
  const headers = { authorization: `Bearer ${apiKey}`, "content-type": "application/json" };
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
    const response = await fetch(`${baseUrl}${path}`, { method: "POST", headers, body: JSON.stringify(body), signal: AbortSignal.timeout(420000) });
    const text = await response.text();
    if (!response.ok) throw new Error(`${response.status}: ${text.slice(0, 240)}`);
    const json = JSON.parse(text);
    return { text: pick(json), tokens: json.usage?.completion_tokens ?? json.usage?.output_tokens ?? null };
  };
  const apis = [
    (id) => call("/v1/chat/completions", { model: id, messages: [{ role: "user", content: PROMPT }], max_tokens: 32000, stream: false }, (json) => {
      const content = json.choices?.[0]?.message?.content;
      return typeof content === "string" ? content : (content ?? []).map((part) => part.text ?? "").join("");
    }),
    (id) => call("/v1/responses", { model: id, input: PROMPT, max_output_tokens: 32000 }, (json) => json.output_text ?? (json.output ?? []).flatMap((item) => item.content ?? []).map((part) => part.text ?? "").join(""))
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
        const svg = result.text?.match(/<svg[\s\S]*<\/svg>/i)?.[0];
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
    console.log(`${meta.ok ? "ok  " : "FAIL"} ${key} ${meta.seconds}s`);
  };

  const queue = [...chosen.entries()];
  await Promise.all(Array.from({ length: 6 }, async () => {
    while (queue.length) await run(queue.shift());
  }));
}

function build() {
  rmSync(svgDir, { recursive: true, force: true });
  mkdirSync(svgDir, { recursive: true });
  const naturalKey = (key) => key.replace(/\d+/g, (digits) => digits.padStart(4, "0"));
  const entries = readdirSync(rawDir)
    .filter((file) => file.endsWith(".json"))
    .map((file) => JSON.parse(readFileSync(join(rawDir, file), "utf8")))
    .map((meta) => {
      const entry = { key: meta.key, family: family(meta.key), status: meta.ok ? "ok" : classify(meta.errors) };
      if (!meta.ok) return entry;
      const svg = readFileSync(join(rawDir, `${meta.key}.svg`), "utf8");
      if (FORBIDDEN.some((pattern) => pattern.test(svg)) || !/xmlns\s*=\s*["']http:\/\/www\.w3\.org\/2000\/svg["']/.test(svg)) return { ...entry, status: "unsafe" };
      writeFileSync(join(svgDir, `${meta.key}.svg`), svg);
      return { ...entry, seconds: meta.seconds, tokens: meta.usage?.completion_tokens ?? meta.usage?.output_tokens ?? null, bytes: Buffer.byteLength(svg) };
    })
    .sort((a, b) => naturalKey(a.key).localeCompare(naturalKey(b.key)));

  const date = process.env.PELICAN_DATE || new Date(Date.now() + 8 * 3600000).toISOString().slice(0, 10);
  writeFileSync(dataPath, `export const PELICAN_PROMPT = ${JSON.stringify(PROMPT)};\nexport const PELICAN_DATE = ${JSON.stringify(date)};\nexport const PELICANS = ${JSON.stringify(entries, null, 2)};\n`);
  const count = (status) => entries.filter((entry) => entry.status === status).length;
  console.log(`total ${entries.length}, ok ${count("ok")}, gone ${count("gone")}, quota ${count("quota")}, error ${count("error")}, nosvg ${count("nosvg")}, unsafe ${count("unsafe")}`);
}

if (!buildOnly) await collect();
build();
