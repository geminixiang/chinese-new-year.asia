import { $, $$, canShareFiles, downloadCanvas, ensureFont, shareCanvas } from "./util.js";

const PRESETS = [
  { top: "羊裝沒事", upper: "親戚問話一律面議", lower: "紅包金額一律隨緣", square: "躺" },
  { top: "先放假吧", upper: "羊羊得意班照上", lower: "喜氣洋洋錢照花", square: "福" },
  { top: "勿擾過年", upper: "三羊開泰我開溜", lower: "五福臨門我關門", square: "勿擾" },
  { top: "薪想事成", upper: "薪水不漲羊毛長", lower: "年終不多年假多", square: "發" },
  { top: "羊生勝利", upper: "不想上班想當羊", lower: "有草就吃有覺睡", square: "羊" },
  { top: "羊眉吐氣", upper: "揚眉吐氣靠年終", lower: "洋洋得意靠放假", square: "旺" },
  { top: "羊光普照", upper: "一年到頭都在忙", lower: "三羊開泰才能躺", square: "春" },
  { top: "喜氣羊羊", upper: "把春天牽回家", lower: "讓日子慢慢暖", square: "安" }
];

const INKS = {
  black: { paper: "#d63a25", edge: "#b02a19", text: "#1c1210", fleck: "rgba(246, 212, 136, .55)" },
  gold: { paper: "#c62d1c", edge: "#9f2113", text: "#f8d98e", fleck: "rgba(246, 212, 136, .35)" },
  plain: { paper: "#fbf7ec", edge: "#2a1d1a", text: "#1c1210", fleck: null }
};

const LIMITS = { upper: 9, lower: 9, top: 5, square: 4 };
const FONT = '"Noto Serif TC", "Songti TC", "PMingLiU", serif';

function chars(value, limit) {
  return Array.from(String(value).replace(/\s+/g, "")).slice(0, limit);
}

function seeded(text) {
  let seed = 7;
  for (const char of text) seed = (seed * 31 + char.codePointAt(0)) >>> 0;
  return () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
}

function glyph(ctx, char, x, y, size, rand) {
  ctx.save();
  ctx.translate(x + (rand() - 0.5) * size * 0.05, y + (rand() - 0.5) * size * 0.05);
  ctx.rotate((rand() - 0.5) * 0.09);
  ctx.font = `900 ${size}px ${FONT}`;
  ctx.fillText(char, 0, 0);
  ctx.restore();
}

function paper(ctx, ink, x, y, width, height, rand) {
  ctx.save();
  ctx.shadowColor = "rgba(42, 29, 26, .35)";
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 8;
  ctx.fillStyle = ink.paper;
  ctx.fillRect(x, y, width, height);
  ctx.restore();
  ctx.strokeStyle = ink.edge;
  ctx.lineWidth = 3;
  ctx.strokeRect(x + 7, y + 7, width - 14, height - 14);
  if (!ink.fleck) return;
  ctx.fillStyle = ink.fleck;
  const count = Math.round((width * height) / 2600);
  for (let i = 0; i < count; i++) {
    ctx.beginPath();
    ctx.arc(x + 12 + rand() * (width - 24), y + 12 + rand() * (height - 24), 0.8 + rand() * 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
}

function render(canvas, state) {
  const ctx = canvas.getContext("2d");
  const ink = INKS[state.ink] ?? INKS.black;
  const rand = seeded(state.upper.join("") + state.lower.join("") + state.top.join("") + state.square.join(""));
  const { width, height } = canvas;

  const wall = ctx.createLinearGradient(0, 0, 0, height);
  wall.addColorStop(0, "#f6eedd");
  wall.addColorStop(1, "#e9dabb");
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = "#cdb992";
  ctx.fillRect(0, 1262, width, 88);
  ctx.fillStyle = "#b9a37a";
  ctx.fillRect(0, 1262, width, 6);

  ctx.fillStyle = "#3d2217";
  ctx.fillRect(300, 300, 480, 962);
  [[316, 316], [546, 316]].forEach(([x, y]) => {
    const panel = ctx.createLinearGradient(x, 0, x + 218, 0);
    panel.addColorStop(0, "#6a3f2b");
    panel.addColorStop(1, "#573221");
    ctx.fillStyle = panel;
    ctx.fillRect(x, y, 218, 946);
    ctx.strokeStyle = "rgba(0, 0, 0, .28)";
    ctx.lineWidth = 4;
    ctx.strokeRect(x + 22, y + 22, 174, 902);
  });
  ctx.fillStyle = "#f2c36b";
  [[512, 790], [568, 790]].forEach(([x, y]) => {
    ctx.beginPath();
    ctx.arc(x, y, 13, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  paper(ctx, ink, 318, 140, 444, 124, rand);
  ctx.fillStyle = ink.text;
  if (state.top.length) {
    const size = Math.min(84, Math.floor(400 / state.top.length * 0.86));
    const step = Math.min(104, 400 / state.top.length);
    const startX = 540 - (step * (state.top.length - 1)) / 2;
    state.top.forEach((char, index) => glyph(ctx, char, startX + step * index, 204, size, rand));
  }

  [[state.upper, 812], [state.lower, 112]].forEach(([line, x]) => {
    paper(ctx, ink, x, 300, 156, 962, rand);
    if (!line.length) return;
    ctx.fillStyle = ink.text;
    const step = Math.min(132, 910 / line.length);
    const size = Math.min(112, Math.floor(step * 0.86));
    const startY = 781 - (step * (line.length - 1)) / 2;
    line.forEach((char, index) => glyph(ctx, char, x + 78, startY + step * index, size, rand));
  });

  if (state.square.length) {
    ctx.save();
    ctx.translate(540, 590);
    ctx.rotate(Math.PI / 4);
    paper(ctx, ink, -118, -118, 236, 236, rand);
    ctx.restore();
    ctx.fillStyle = ink.text;
    const count = state.square.length;
    if (count === 1) glyph(ctx, state.square[0], 540, 590, 150, rand);
    else if (count === 2) state.square.forEach((char, index) => glyph(ctx, char, 540, 546 + index * 88, 80, rand));
    else if (count === 3) state.square.forEach((char, index) => glyph(ctx, char, 540, 522 + index * 68, 60, rand));
    else state.square.forEach((char, index) => glyph(ctx, char, 502 + (index % 2) * 76, 552 + Math.floor(index / 2) * 76, 66, rand));
  }

  ctx.fillStyle = "#6b564c";
  ctx.font = '500 26px "Noto Serif TC", "Songti TC", serif';
  ctx.fillText("2027 丁未羊年・chinese-new-year.asia", 540, 1308);
}

export function initCouplet() {
  const canvas = $("#couplet-canvas");
  const presetBox = $("#couplet-presets");
  if (!canvas || !presetBox) return;
  const inputs = { upper: $("#couplet-upper"), lower: $("#couplet-lower"), top: $("#couplet-top"), square: $("#couplet-square") };
  const status = $("#couplet-status");
  const inkButtons = $$("#couplet-inks button");
  const shareButton = $("#couplet-share");
  let ink = "black";
  let presetIndex = 0;
  let token = 0;

  const read = () => ({
    upper: chars(inputs.upper.value, LIMITS.upper),
    lower: chars(inputs.lower.value, LIMITS.lower),
    top: chars(inputs.top.value, LIMITS.top),
    square: chars(inputs.square.value, LIMITS.square),
    ink
  });

  const draw = async () => {
    const current = ++token;
    const state = read();
    render(canvas, state);
    await ensureFont([...state.upper, ...state.lower, ...state.top, ...state.square].join("") + "2027丁未羊年");
    if (current === token) render(canvas, state);
    canvas.setAttribute("aria-label", `春聯預覽。橫批：${state.top.join("")}；上聯：${state.upper.join("")}；下聯：${state.lower.join("")}；斗方：${state.square.join("")}`);
  };

  const applyPreset = (index) => {
    presetIndex = index;
    const preset = PRESETS[index];
    Object.keys(inputs).forEach((key) => { inputs[key].value = preset[key]; });
    $$("button", presetBox).forEach((button, i) => button.setAttribute("aria-pressed", String(i === index)));
    draw();
  };

  PRESETS.forEach((preset, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = preset.top;
    button.setAttribute("aria-pressed", "false");
    button.addEventListener("click", () => {
      applyPreset(index);
      if (status) status.textContent = `換成「${preset.top}」。字都可以自己改。`;
    });
    presetBox.append(button);
  });

  Object.entries(inputs).forEach(([key, input]) => {
    input.addEventListener("input", () => {
      const limited = chars(input.value, LIMITS[key]).join("");
      if (!input.matches(":focus") || Array.from(input.value).length > LIMITS[key]) input.value = limited;
      $$("button", presetBox).forEach((button) => button.setAttribute("aria-pressed", "false"));
      draw();
    });
  });

  inkButtons.forEach((button) => {
    button.addEventListener("click", () => {
      ink = button.dataset.ink;
      inkButtons.forEach((item) => item.setAttribute("aria-pressed", String(item === button)));
      draw();
    });
  });

  $("#couplet-random")?.addEventListener("click", () => {
    let next = presetIndex;
    while (next === presetIndex) next = Math.floor(Math.random() * PRESETS.length);
    applyPreset(next);
    if (status) status.textContent = `幫你想了一副「${PRESETS[next].top}」。`;
  });

  $("#couplet-download")?.addEventListener("click", async () => {
    await draw();
    const saved = await downloadCanvas(canvas, "2027-羊年春聯.png");
    if (status) status.textContent = saved ? "已下載。印出來貼門上，或直接傳到家族群組。" : "下載失敗，請長按圖片另存。";
  });

  if (shareButton && canShareFiles()) {
    shareButton.hidden = false;
    shareButton.addEventListener("click", async () => {
      await draw();
      const shared = await shareCanvas(canvas, "2027-羊年春聯.png", "我的 2027 羊年春聯 https://chinese-new-year.asia/#couplet");
      if (status && shared) status.textContent = "分享出去了。";
    });
  }

  applyPreset(0);
}
