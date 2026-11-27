import { $, copyText, onVisible } from "./util.js";

const W = 360;
const H = 540;
const LANES = [60, 180, 300];
const PLAYER_Y = H - 84;
const DAYS = ["除夕", "初一", "初二", "初三", "初四", "初五"];
const DAY_SECONDS = 9;
const TOTAL = DAYS.length * DAY_SECONDS;
const QUESTIONS = ["薪水多少？", "何時結婚？", "有對象嗎？", "買房了沒？", "變胖了喔", "幫修電腦", "何時要生？", "考第幾名？", "年終幾個月", "做什麼的？", "何時換工作", "存多少了？"];
const SANS = '"PingFang TC", "Noto Sans TC", "Microsoft JhengHei", sans-serif';

function rank(score, won) {
  if (won && score >= 260) return "面議宗師";
  if (won) return "平安收假的人";
  if (score >= 150) return "家族公關";
  if (score >= 60) return "年夜飯倖存者";
  return "邊緣晚輩";
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawSheep(ctx, x, y, state) {
  const bob = Math.sin(state.clock * 14) * 2;
  ctx.save();
  ctx.translate(x, y + bob);
  if (state.invuln > 0 && Math.floor(state.clock * 14) % 2) ctx.globalAlpha = 0.35;
  ctx.strokeStyle = "#b5412f";
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  const step = Math.sin(state.clock * 16) * 4;
  [[-14, step], [-4, -step], [8, step], [17, -step]].forEach(([lx, swing]) => {
    ctx.beginPath();
    ctx.moveTo(lx, 14);
    ctx.lineTo(lx + swing * 0.4, 30);
    ctx.stroke();
  });
  ctx.fillStyle = "#f6eedd";
  [[-16, 2, 15], [0, -8, 17], [16, -2, 15], [-4, 10, 16], [12, 10, 14], [-18, 12, 11]].forEach(([cx, cy, r]) => {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.fillStyle = "#d4472f";
  ctx.beginPath();
  ctx.ellipse(0, -24, 11, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#f6eedd";
  ctx.beginPath();
  ctx.arc(-4, -36, 7, 0, Math.PI * 2);
  ctx.arc(5, -36, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#f2c36b";
  ctx.lineWidth = 3.5;
  [-1, 1].forEach((side) => {
    ctx.beginPath();
    ctx.arc(side * 13, -28, 5, side > 0 ? -Math.PI * 0.9 : -Math.PI * 0.1, side > 0 ? Math.PI * 0.7 : Math.PI * 0.3, side < 0);
    ctx.stroke();
  });
  ctx.fillStyle = "#2a1d1a";
  ctx.beginPath();
  ctx.arc(-4, -25, 1.8, 0, Math.PI * 2);
  ctx.arc(4, -25, 1.8, 0, Math.PI * 2);
  ctx.fill();
  if (state.shield) {
    ctx.globalAlpha = 0.9;
    ctx.strokeStyle = "#f2c36b";
    ctx.lineWidth = 3;
    ctx.setLineDash([6, 5]);
    ctx.lineDashOffset = -state.clock * 30;
    ctx.beginPath();
    ctx.arc(0, -2, 42, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawItem(ctx, item) {
  const x = LANES[item.lane];
  ctx.save();
  ctx.translate(x, item.y);
  if (item.type === "q") {
    ctx.rotate(item.tilt);
    ctx.fillStyle = "#fff6d8";
    roundRect(ctx, -52, -21, 104, 42, 14);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-10, 20);
    ctx.lineTo(0, 32);
    ctx.lineTo(10, 20);
    ctx.fill();
    ctx.fillStyle = "#2a1d1a";
    ctx.font = `700 16px ${SANS}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(item.text, 0, 1);
  } else if (item.type === "red") {
    ctx.rotate(Math.sin(item.y / 40) * 0.12);
    ctx.fillStyle = "#e2452f";
    roundRect(ctx, -17, -23, 34, 46, 5);
    ctx.fill();
    ctx.fillStyle = "#b5321f";
    ctx.fillRect(-17, -23, 34, 12);
    ctx.fillStyle = "#f2c36b";
    ctx.beginPath();
    ctx.arc(0, 2, 9, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = "#f2c36b";
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#b5321f";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, 17, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "#b5321f";
    ctx.font = `900 13px ${SANS}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("面議", 0, 1);
  }
  ctx.restore();
}

export function initGame() {
  const canvas = $("#game-canvas");
  const overlay = $("#game-overlay");
  const startButton = $("#game-start");
  if (!canvas || !overlay || !startButton) return;
  const title = $("#game-overlay-title");
  const text = $("#game-overlay-text");
  const copyButton = $("#game-copy");
  const status = $("#game-status");
  const ctx = canvas.getContext("2d");
  const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
  canvas.width = W * dpr;
  canvas.height = H * dpr;

  const state = { mode: "idle", clock: 0, t: 0, score: 0, lives: 3, shield: false, invuln: 0, lane: 1, x: LANES[1], items: [], pops: [], spawn: 0.6, shake: 0, best: 0 };
  let visible = false;
  let last = 0;
  let frame = 0;
  let summary = "";

  const pop = (label, x, y, color = "#f2c36b") => state.pops.push({ label, x, y, life: 0.9, color });

  const spawnWave = () => {
    const order = [0, 1, 2].sort(() => Math.random() - 0.5);
    const day = Math.min(DAYS.length - 1, Math.floor(state.t / DAY_SECONDS));
    const question = () => ({ type: "q", text: QUESTIONS[Math.floor(Math.random() * QUESTIONS.length)], tilt: (Math.random() - 0.5) * 0.12 });
    state.items.push({ ...question(), lane: order[0], y: -40 });
    let free = [order[1], order[2]];
    if (Math.random() < 0.3 + day * 0.07) {
      state.items.push({ ...question(), lane: order[1], y: -40 });
      free = [order[2]];
    }
    const roll = Math.random();
    if (roll < 0.26) state.items.push({ type: "red", lane: free[0], y: -40 });
    else if (roll < 0.33 && !state.shield) state.items.push({ type: "shield", lane: free[0], y: -40 });
  };

  const finish = (won) => {
    state.mode = won ? "win" : "over";
    state.best = Math.max(state.best, state.score);
    const day = DAYS[Math.min(DAYS.length - 1, Math.floor(state.t / DAY_SECONDS))];
    const name = rank(state.score, won);
    title.textContent = won ? "平安撐到初五！" : `在${day}被問倒了`;
    text.textContent = `紅包 ${state.score} 分・稱號「${name}」。${won ? "收假快樂，明年再來。" : "深呼吸，夾一塊肉，再來一次。"}`;
    summary = `我在「閃避年獸：親戚問答版」${won ? "平安撐到初五" : `撐到${day}`}，拿了 ${state.score} 分，稱號「${name}」。https://chinese-new-year.asia/#game`;
    startButton.textContent = "再玩一次";
    if (copyButton) copyButton.hidden = false;
    overlay.hidden = false;
    if (status) status.textContent = `${title.textContent} ${text.textContent}`;
    startButton.focus({ preventScroll: true });
  };

  const start = () => {
    Object.assign(state, { mode: "play", t: 0, score: 0, lives: 3, shield: false, invuln: 0, lane: 1, x: LANES[1], items: [], pops: [], spawn: 0.6, shake: 0 });
    overlay.hidden = true;
    if (status) status.textContent = "遊戲開始。左右移動閃避問題。";
    canvas.focus({ preventScroll: true });
    const rect = canvas.getBoundingClientRect();
    if (rect.top < 0 || rect.bottom > window.innerHeight) canvas.scrollIntoView({ block: "center", behavior: "smooth" });
  };

  const update = (dt) => {
    state.clock += dt;
    state.x += (LANES[state.lane] - state.x) * Math.min(1, dt * 18);
    state.pops.forEach((item) => { item.life -= dt; item.y -= dt * 40; });
    state.pops = state.pops.filter((item) => item.life > 0);
    state.shake = Math.max(0, state.shake - dt);
    if (state.mode !== "play") return;

    state.t += dt;
    state.invuln = Math.max(0, state.invuln - dt);
    const speed = 150 + state.t * 3.3;
    state.spawn -= dt;
    if (state.spawn <= 0) {
      spawnWave();
      state.spawn = Math.max(0.46, 0.98 - state.t * 0.0095);
    }

    for (const item of state.items) {
      item.y += speed * dt;
      if (item.hit || Math.abs(item.y - PLAYER_Y) > 34 || item.lane !== state.lane) continue;
      item.hit = true;
      if (item.type === "red") {
        state.score += 10;
        pop("+10", LANES[item.lane], PLAYER_Y - 50);
      } else if (item.type === "shield") {
        state.shield = true;
        pop("面議護體", LANES[item.lane], PLAYER_Y - 50);
      } else if (state.shield) {
        state.shield = false;
        state.score += 5;
        pop("面議！", LANES[item.lane], PLAYER_Y - 50, "#fff6d8");
      } else if (state.invuln <= 0) {
        state.lives -= 1;
        state.invuln = 1.3;
        state.shake = 0.3;
        navigator.vibrate?.(120);
        pop("被問倒了", LANES[item.lane], PLAYER_Y - 50, "#ff8a73");
        if (state.lives <= 0) {
          finish(false);
          return;
        }
      } else {
        item.hit = false;
      }
    }
    state.items = state.items.filter((item) => {
      if (item.y > H + 50) {
        if (item.type === "q" && !item.hit) state.score += 1;
        return false;
      }
      return !(item.hit && item.type !== "q") && !(item.hit && item.type === "q" && item.y > PLAYER_Y + 34);
    });
    if (state.t >= TOTAL) finish(true);
  };

  const render = () => {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.save();
    if (state.shake > 0) ctx.translate((Math.random() - 0.5) * 10 * state.shake / 0.3, (Math.random() - 0.5) * 6 * state.shake / 0.3);
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    const progress = Math.min(1, state.t / TOTAL);
    sky.addColorStop(0, progress > 0.85 ? "#3b2f72" : "#0d1129");
    sky.addColorStop(1, progress > 0.85 ? "#f08a5d" : "#232a63");
    ctx.fillStyle = sky;
    ctx.fillRect(-10, -10, W + 20, H + 20);

    ctx.strokeStyle = "rgba(255, 246, 216, .16)";
    ctx.lineWidth = 2;
    ctx.setLineDash([16, 18]);
    ctx.lineDashOffset = -(state.clock * (150 + state.t * 3.3)) % 34;
    [120, 240].forEach((x) => {
      ctx.beginPath();
      ctx.moveTo(x, 64);
      ctx.lineTo(x, H);
      ctx.stroke();
    });
    ctx.setLineDash([]);

    state.items.forEach((item) => drawItem(ctx, item));
    drawSheep(ctx, state.x, PLAYER_Y, state);

    state.pops.forEach((item) => {
      ctx.globalAlpha = Math.min(1, item.life * 2);
      ctx.fillStyle = item.color;
      ctx.font = `900 18px ${SANS}`;
      ctx.textAlign = "center";
      ctx.fillText(item.label, item.x, item.y);
    });
    ctx.globalAlpha = 1;
    ctx.restore();

    ctx.fillStyle = "rgba(13, 17, 41, .82)";
    ctx.fillRect(0, 0, W, 58);
    const day = Math.min(DAYS.length - 1, Math.floor(state.t / DAY_SECONDS));
    ctx.textBaseline = "alphabetic";
    ctx.textAlign = "left";
    ctx.fillStyle = "#f2c36b";
    ctx.font = `900 20px ${SANS}`;
    ctx.fillText(DAYS[day], 14, 30);
    ctx.textAlign = "right";
    ctx.fillStyle = "#fff6d8";
    ctx.font = `700 16px ${SANS}`;
    ctx.fillText(`紅包 ${state.score}`, W - 14, 30);
    ctx.textAlign = "center";
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = i < state.lives ? "#e2452f" : "rgba(255, 246, 216, .2)";
      ctx.beginPath();
      ctx.ellipse(W / 2 - 22 + i * 22, 24, 7, 9, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "rgba(255, 246, 216, .18)";
    roundRect(ctx, 14, 42, W - 28, 6, 3);
    ctx.fill();
    ctx.fillStyle = "#e2452f";
    roundRect(ctx, 14, 42, Math.max(6, (W - 28) * progress), 6, 3);
    ctx.fill();
  };

  const loop = (now) => {
    frame = 0;
    const dt = Math.min(0.05, (now - last) / 1000 || 0);
    last = now;
    if (visible && !document.hidden) {
      update(dt);
      render();
    }
    if (visible) frame = requestAnimationFrame(loop);
  };

  const laneFromPointer = (event) => {
    const rect = canvas.getBoundingClientRect();
    state.lane = Math.max(0, Math.min(2, Math.floor(((event.clientX - rect.left) / rect.width) * 3)));
  };

  canvas.addEventListener("pointerdown", (event) => {
    if (state.mode !== "play") return;
    canvas.setPointerCapture?.(event.pointerId);
    laneFromPointer(event);
  });
  canvas.addEventListener("pointermove", (event) => {
    if (state.mode !== "play" || (event.pointerType === "mouse" && event.buttons === 0)) return;
    laneFromPointer(event);
  });

  window.addEventListener("keydown", (event) => {
    if (state.mode !== "play" || !visible) return;
    if (event.key === "ArrowLeft" || event.key === "a" || event.key === "A") {
      state.lane = Math.max(0, state.lane - 1);
      event.preventDefault();
    } else if (event.key === "ArrowRight" || event.key === "d" || event.key === "D") {
      state.lane = Math.min(2, state.lane + 1);
      event.preventDefault();
    }
  });

  startButton.addEventListener("click", start);
  copyButton?.addEventListener("click", async () => {
    const copied = await copyText(summary);
    if (status) status.textContent = copied ? "戰績已複製。" : "無法自動複製。";
    copyButton.textContent = copied ? "已複製 ✓" : "複製戰績";
  });

  onVisible(canvas, (isVisible) => {
    visible = isVisible;
    if (visible && !frame) {
      last = performance.now();
      frame = requestAnimationFrame(loop);
    }
  });
  render();
}
