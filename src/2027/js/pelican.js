import { PELICANS, PELICAN_DATE } from "./pelican-data.js";
import { $, $$, copyText, reducedMotion } from "./util.js";

const MISSING_LABELS = [
  ["gone", "這個帳號已經叫不到"],
  ["quota", "額度用完，這次沒畫"],
  ["error", "呼叫時出錯"],
  ["nosvg", "有回答，但沒有交出 SVG"],
  ["unsafe", "SVG 裡有不該有的東西，沒有收錄"]
];

function pick(entry, mode) {
  if (mode === "animated" && entry.animated?.status === "ok") {
    return {
      src: `/assets/pelicans-animated/${entry.key}.svg`,
      result: entry.animated,
      note: entry.animated.moves || entry.animated.broken ? "" : "交了，但裡面沒有動畫"
    };
  }
  return {
    src: `/assets/pelicans/${entry.key}.svg`,
    result: entry,
    note: mode === "animated" ? "動畫版沒交出來，這張是靜止版" : ""
  };
}

function describe(entry, mode) {
  return `${entry.key} 畫的騎腳踏車的鵜鶘${mode === "animated" && entry.animated?.moves ? "（動畫）" : ""}`;
}

const FAMILY_ORDER = ["Claude", "GPT", "Gemini", "Grok", "其他"];
const naturalKey = (key) => key.replace(/\d+/g, (digits) => digits.padStart(4, "0"));

function releaseLabel(entry) {
  if (!entry.released) return "發布日不明";
  const [year, month, day] = entry.released.split("-").map(Number);
  return entry.releasedLabel ?? `${year}/${month}/${day}`;
}

function card(entry, open) {
  const item = document.createElement("li");
  item.dataset.family = entry.family;
  const button = document.createElement("button");
  button.type = "button";
  button.className = "pelican-card";
  const frame = document.createElement("div");
  const name = document.createElement("span");
  name.textContent = entry.key;
  const detail = document.createElement("small");
  const note = document.createElement("em");
  button.append(frame, name, detail, note);
  button.addEventListener("click", () => open(entry));
  item.append(button);

  const show = (mode) => {
    const { src, result, note: text } = pick(entry, mode);
    const image = document.createElement("img");
    image.loading = "lazy";
    image.decoding = "async";
    image.width = 400;
    image.height = 300;
    image.alt = describe(entry, mode);
    image.addEventListener("error", () => {
      const broken = document.createElement("p");
      broken.textContent = "交出來的 SVG 語法有錯，瀏覽器打不開。";
      image.replaceWith(broken);
      button.disabled = true;
    }, { once: true });
    button.disabled = false;
    frame.replaceChildren(image);
    if (result.broken) image.dispatchEvent(new Event("error"));
    else image.src = src;
    detail.textContent = `${releaseLabel(entry)}・畫了 ${result.seconds} 秒`;
    note.textContent = text;
    note.hidden = !text;
  };
  return { item, show };
}

export function initPelicans() {
  const gallery = $("#ai-gallery");
  const missing = $("#ai-missing");
  if (!gallery || !missing) return;
  const dialog = $("#ai-dialog");
  const dialogImage = $("#ai-dialog-image");
  const dialogName = $("#ai-dialog-name");
  const summary = $("#ai-summary");
  const drawn = PELICANS.filter((entry) => entry.status === "ok");
  const hasAnimated = drawn.some((entry) => entry.animated?.status === "ok");
  let mode = hasAnimated && !reducedMotion.matches ? "animated" : "still";

  const open = (entry) => {
    if (!dialog?.showModal) return;
    const { src, result } = pick(entry, mode);
    dialogImage.src = src;
    dialogImage.alt = describe(entry, mode);
    dialogName.textContent = `${entry.key}・發布：${releaseLabel(entry)}・畫了 ${result.seconds} 秒・${result.tokens ?? "?"} tokens・${(result.bytes / 1024).toFixed(1)} KB`;
    dialog.showModal();
  };

  const cards = drawn.map((entry) => ({ entry, ...card(entry, open) }));
  const sortButtons = $$("#ai-sort button");
  let family = "all";

  let ordered = cards;
  let timeline = true;

  const monthLabel = (entry) => {
    if (!entry.released) return "發布日不明";
    const [year, month] = entry.released.split("-").map(Number);
    return `${year} 年 ${month} 月`;
  };

  const applyFilter = () => {
    let current = "";
    ordered.forEach(({ entry, item }) => {
      item.hidden = family !== "all" && item.dataset.family !== family;
      const label = monthLabel(entry);
      const first = timeline && !item.hidden && label !== current;
      if (!item.hidden) current = label;
      if (first) item.dataset.month = label;
      else delete item.dataset.month;
    });
  };

  const arrange = (order) => {
    timeline = order === "time";
    sortButtons.forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.sort === order)));
    ordered = [...cards].sort((a, b) => (timeline
      ? (a.entry.released ?? "9999").localeCompare(b.entry.released ?? "9999")
      : FAMILY_ORDER.indexOf(a.entry.family) - FAMILY_ORDER.indexOf(b.entry.family)) || naturalKey(a.entry.key).localeCompare(naturalKey(b.entry.key)));
    gallery.classList.toggle("is-timeline", timeline);
    gallery.replaceChildren(...ordered.map(({ item }) => item));
    applyFilter();
  };
  sortButtons.forEach((button) => button.addEventListener("click", () => arrange(button.dataset.sort)));
  arrange("time");

  const featured = $$("[data-pelican]").map((button) => ({
    button,
    image: $("img", button),
    entry: PELICANS.find((item) => item.key === button.dataset.pelican)
  })).filter(({ entry, image }) => entry && image);
  featured.forEach(({ button, entry }) => button.addEventListener("click", () => open(entry)));

  const modeButtons = $$("#ai-modes button");
  const setMode = (next) => {
    mode = next;
    modeButtons.forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.mode === mode)));
    cards.forEach(({ show }) => show(mode));
    featured.forEach(({ image, entry }) => {
      image.src = pick(entry, mode).src;
      image.alt = describe(entry, mode);
    });
    if (!summary) return;
    const date = PELICAN_DATE.replaceAll("-", "/");
    if (mode === "animated") {
      const moving = drawn.filter((entry) => entry.animated?.moves).length;
      summary.textContent = `第二題要牠動起來：${drawn.length} 個模型裡，${moving} 個交出了會動的鵜鶘。測於 ${date}。點圖可以放大。`;
    } else {
      const opens = drawn.filter((entry) => !entry.broken).length;
      summary.textContent = `${PELICANS.length} 個模型收到同一句話，${drawn.length} 個交了 SVG，其中 ${opens} 張打得開。測於 ${date}。點圖可以放大。`;
    }
  };
  const modes = $("#ai-modes");
  if (modes) modes.hidden = !hasAnimated;
  modeButtons.forEach((button) => button.addEventListener("click", () => setMode(button.dataset.mode)));
  setMode(mode);

  missing.replaceChildren(...MISSING_LABELS.flatMap(([status, label]) => {
    const keys = PELICANS.filter((entry) => entry.status === status).map((entry) => entry.key);
    if (!keys.length) return [];
    const item = document.createElement("li");
    const title = document.createElement("b");
    title.textContent = `${label}（${keys.length}）`;
    const list = document.createElement("span");
    list.textContent = keys.join("、");
    item.append(title, list);
    return [item];
  }));

  const promptStatus = $("#prompt-status");
  $$("[data-copy-prompt]").forEach((button) => {
    button.addEventListener("click", async () => {
      const copied = await copyText(document.getElementById(button.dataset.copyPrompt).textContent);
      button.textContent = copied ? "已複製 ✓" : "複製";
      if (promptStatus) promptStatus.textContent = copied ? "已複製，貼給你的 AI 試試。" : "無法自動複製，請直接選取那句話。";
      if (copied) setTimeout(() => { button.textContent = "複製"; }, 2000);
    });
  });

  const filters = $$("#ai-filters button");
  filters.forEach((button) => {
    button.addEventListener("click", () => {
      family = button.dataset.family;
      filters.forEach((item) => item.setAttribute("aria-pressed", String(item === button)));
      applyFilter();
    });
  });

  dialog?.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });
  dialog?.addEventListener("close", () => dialogImage.removeAttribute("src"));
  $("#ai-dialog-close")?.addEventListener("click", () => dialog.close());
}
