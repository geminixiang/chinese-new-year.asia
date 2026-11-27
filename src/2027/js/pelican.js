import { PELICANS, PELICAN_DATE } from "./pelican-data.js";
import { $, $$ } from "./util.js";

const MISSING_LABELS = [
  ["gone", "這個帳號已經叫不到"],
  ["quota", "額度用完，這次沒畫"],
  ["error", "呼叫時出錯"],
  ["nosvg", "有回答，但沒有交出 SVG"],
  ["unsafe", "SVG 裡有不該有的東西，沒有收錄"]
];

const source = (key) => `/assets/pelicans/${key}.svg`;

function card(entry, open) {
  const item = document.createElement("li");
  item.dataset.family = entry.family;
  const button = document.createElement("button");
  button.type = "button";
  button.className = "pelican-card";
  const image = document.createElement("img");
  image.loading = "lazy";
  image.decoding = "async";
  image.width = 400;
  image.height = 300;
  image.alt = `${entry.key} 畫的騎腳踏車的鵜鶘`;
  image.src = source(entry.key);
  const name = document.createElement("span");
  name.textContent = entry.key;
  const detail = document.createElement("small");
  detail.textContent = `${entry.seconds} 秒・${(entry.bytes / 1024).toFixed(1)} KB`;
  image.addEventListener("error", () => {
    const note = document.createElement("p");
    note.textContent = "交出來的 SVG 語法有錯，瀏覽器打不開。";
    image.replaceWith(note);
    button.disabled = true;
    item.classList.add("is-broken");
  }, { once: true });
  button.addEventListener("click", () => open(entry));
  button.append(image, name, detail);
  item.append(button);
  return item;
}

export function initPelicans() {
  const gallery = $("#ai-gallery");
  const missing = $("#ai-missing");
  if (!gallery || !missing) return;
  const dialog = $("#ai-dialog");
  const dialogImage = $("#ai-dialog-image");
  const dialogName = $("#ai-dialog-name");
  const drawn = PELICANS.filter((entry) => entry.status === "ok");

  const open = (entry) => {
    if (!dialog?.showModal) return;
    dialogImage.src = source(entry.key);
    dialogImage.alt = `${entry.key} 畫的騎腳踏車的鵜鶘`;
    dialogName.textContent = `${entry.key}・${entry.seconds} 秒・${entry.tokens ?? "?"} tokens`;
    dialog.showModal();
  };

  gallery.replaceChildren(...drawn.map((entry) => card(entry, open)));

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

  const summary = $("#ai-summary");
  if (summary) summary.textContent = `${PELICANS.length} 個模型收到同一句話，${drawn.length} 個交出了鵜鶘。測於 ${PELICAN_DATE.replaceAll("-", "/")}。點圖可以放大。`;

  const filters = $$("#ai-filters button");
  filters.forEach((button) => {
    button.addEventListener("click", () => {
      const family = button.dataset.family;
      filters.forEach((item) => item.setAttribute("aria-pressed", String(item === button)));
      $$("li", gallery).forEach((item) => { item.hidden = family !== "all" && item.dataset.family !== family; });
    });
  });

  $$("[data-pelican]").forEach((button) => {
    const entry = PELICANS.find((item) => item.key === button.dataset.pelican);
    if (entry) button.addEventListener("click", () => open(entry));
  });

  dialog?.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });
  $("#ai-dialog-close")?.addEventListener("click", () => dialog.close());
}
