import { initCouplet } from "./couplet.js";
import { initFortune } from "./fortune.js";
import { initGame } from "./game.js";
import { initPelicans } from "./pelican.js";
import { $, $$, copyText, reducedMotion } from "./util.js";

const NEW_YEAR = Date.parse("2027-02-06T00:00:00+08:00");
const LANTERN_END = Date.parse("2027-02-21T00:00:00+08:00");
const DAY = 86400000;
const SYNODIC = 29.530588853;
const REF_NEW_MOON = Date.UTC(2000, 0, 6, 18, 14);
const TZ_OFFSET = 8 * 3600000;

const pad = (value) => String(value).padStart(2, "0");
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

function taiwanDate(time = Date.now()) {
  return new Date(time + TZ_OFFSET).toISOString().slice(0, 10);
}

function daysUntil(dateString, from = taiwanDate()) {
  return Math.round((Date.parse(dateString) - Date.parse(from)) / DAY);
}

function initReveal() {
  const items = $$(".reveal");
  if (!("IntersectionObserver" in window)) {
    items.forEach((item) => item.classList.add("is-in"));
    return;
  }
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-in");
      observer.unobserve(entry.target);
    });
  }, { rootMargin: "0px 0px -8% 0px" });
  items.forEach((item) => observer.observe(item));
}

function initStars() {
  const host = $("#stars");
  if (!host) return;
  const count = window.innerWidth < 640 ? 50 : 110;
  const fragment = document.createDocumentFragment();
  for (let i = 0; i < count; i += 1) {
    const star = document.createElement("span");
    star.style.left = `${Math.random() * 100}%`;
    star.style.top = `${Math.random() * 68}%`;
    star.style.setProperty("--s", `${1 + Math.random() * 2.2}px`);
    star.style.setProperty("--d", `${2.5 + Math.random() * 4}s`);
    star.style.setProperty("--delay", `${-Math.random() * 6}s`);
    fragment.append(star);
  }
  host.append(fragment);
}

function moonPhase(time = Date.now()) {
  const age = (((time - REF_NEW_MOON) / DAY) % SYNODIC + SYNODIC) % SYNODIC;
  return age / SYNODIC;
}

function phaseName(phase) {
  if (phase < 0.03 || phase > 0.97) return "新月";
  if (phase < 0.22) return "眉月";
  if (phase < 0.28) return "上弦月";
  if (phase < 0.47) return "盈凸月";
  if (phase < 0.53) return "滿月";
  if (phase < 0.72) return "虧凸月";
  if (phase < 0.78) return "下弦月";
  return "殘月";
}

function initMoon() {
  const lit = $("#moon-lit");
  const group = $("#moon-lit-group");
  const caption = $("#moon-caption");
  const title = $("#moon-title");
  if (lit && group) {
    const phase = moonPhase();
    const waxing = phase < 0.5;
    const half = waxing ? phase : 1 - phase;
    const rx = Math.abs(Math.cos(2 * Math.PI * half)) * 50;
    const sweep = half < 0.25 ? 0 : 1;
    lit.setAttribute("d", `M0 -50A50 50 0 0 1 0 50A${rx.toFixed(2)} 50 0 0 ${sweep} 0 -50Z`);
    if (!waxing) group.setAttribute("transform", "scale(-1 1)");
    const name = phaseName(phase);
    const lunarDay = Math.floor(phase * SYNODIC) + 1;
    if (caption) caption.textContent = `今晚・${name}`;
    if (title) title.textContent = `今晚的月相：${name}，約農曆${lunarDay}日`;
  }

  const row = $("#moons-row");
  if (!row) return;
  const newMoon = Date.parse("2027-02-06T23:56:00+08:00");
  const now = Date.now();
  const items = [];
  for (let step = 5; step >= 0; step -= 1) {
    const time = newMoon - step * (SYNODIC / 2) * DAY;
    const date = new Date(time + TZ_OFFSET);
    items.push({
      time,
      full: step % 2 === 1,
      label: `${date.getUTCMonth() + 1}/${date.getUTCDate()}`,
      target: step === 0
    });
  }
  row.replaceChildren(...items.map((item) => {
    const li = document.createElement("li");
    if (item.full) li.classList.add("is-full");
    if (item.target) li.classList.add("is-target");
    else if (item.time < now - DAY) li.classList.add("is-past");
    const dot = document.createElement("i");
    const date = document.createElement("b");
    date.textContent = item.label;
    const name = document.createElement("span");
    name.textContent = item.target ? "新月・初一" : item.full ? "滿月" : "新月";
    li.append(dot, date, name);
    return li;
  }));
}

function initCountdown() {
  const units = {
    days: $('[data-unit="days"]'),
    hours: $('[data-unit="hours"]'),
    minutes: $('[data-unit="minutes"]'),
    seconds: $('[data-unit="seconds"]')
  };
  const arrived = $("#arrived-message");
  if (Object.values(units).some((unit) => !unit)) return;

  let timer = 0;
  const update = () => {
    const distance = NEW_YEAR - Date.now();
    if (distance <= 0) {
      Object.values(units).forEach((unit) => { unit.textContent = "00"; });
      if (arrived) arrived.hidden = false;
      window.clearInterval(timer);
      return;
    }
    units.days.textContent = String(Math.floor(distance / DAY));
    units.hours.textContent = pad(Math.floor((distance % DAY) / 3600000));
    units.minutes.textContent = pad(Math.floor((distance % 3600000) / 60000));
    units.seconds.textContent = pad(Math.floor((distance % 60000) / 1000));
  };
  update();
  timer = window.setInterval(update, 1000);

  $$("[data-until]").forEach((item) => {
    const days = daysUntil(item.dataset.until);
    const label = $("em", item);
    if (!label) return;
    if (days > 0) label.textContent = `還有 ${days} 天`;
    else if (days === 0) label.textContent = "就是今天";
    else {
      label.textContent = "已經過了";
      item.classList.add("is-past");
    }
  });
}

function icsEscape(value) {
  return value.replace(/\\/g, "\\\\").replace(/([,;])/g, "\\$1").replace(/\n/g, "\\n");
}

function initTimeline() {
  const track = $("#timeline-track");
  if (!track) return;
  const days = $$(".day", track);
  const today = taiwanDate();
  let next = null;
  days.forEach((day) => {
    const date = day.dataset.date;
    if (date < today) day.classList.add("is-past");
    else if (date === today) {
      day.classList.add("is-today");
      $("h3", day).dataset.badge = "今天";
    } else if (!next) next = day;
  });
  const focus = $(".is-today", track) ?? next;
  if (next) {
    next.classList.add("is-next");
    $("h3", next).dataset.badge = "下一站";
  }
  if (focus) {
    track.scrollLeft = Math.max(0, focus.offsetLeft - track.clientWidth * 0.18);
  }

  const step = (direction) => {
    track.scrollBy({
      left: direction * track.clientWidth * 0.8,
      behavior: reducedMotion.matches ? "auto" : "smooth"
    });
  };
  $("#timeline-prev")?.addEventListener("click", () => step(-1));
  $("#timeline-next")?.addEventListener("click", () => step(1));

  $("#download-ics")?.addEventListener("click", () => {
    const stamp = `${new Date().toISOString().replace(/[-:]/g, "").slice(0, 15)}Z`;
    const events = days.map((day) => {
      const start = day.dataset.date.replace(/-/g, "");
      const end = taiwanDate(Date.parse(day.dataset.date) + DAY).replace(/-/g, "");
      const description = $("p", day)?.textContent ?? "";
      return [
        "BEGIN:VEVENT",
        `UID:${start}@chinese-new-year.asia`,
        `DTSTAMP:${stamp}`,
        `DTSTART;VALUE=DATE:${start}`,
        `DTEND;VALUE=DATE:${end}`,
        `SUMMARY:${icsEscape(day.dataset.title)}`,
        `DESCRIPTION:${icsEscape(description)}`,
        "TRANSP:TRANSPARENT",
        "END:VEVENT"
      ].join("\r\n");
    });
    const body = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//chinese-new-year.asia//2027//ZH",
      "CALSCALE:GREGORIAN",
      "X-WR-CALNAME:2027 農曆新年行事曆",
      ...events,
      "END:VCALENDAR"
    ].join("\r\n");
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([body], { type: "text/calendar;charset=utf-8" }));
    link.download = "2027-lunar-new-year.ics";
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  });

  $$(".cal-row [data-date]").forEach((cell) => {
    if (cell.dataset.date !== today) return;
    cell.classList.add("is-today");
    cell.dataset.badge = "今天";
  });
}

function initThread() {
  const svg = $("#thread");
  const path = $("#thread-path");
  const needle = $("#thread-needle");
  const main = $("#main");
  const start = $("#thread-start");
  const end = $("#thread-end");
  if (!svg || !path || !main || !start || !end) return;

  let samples = [];
  let total = 0;
  let frame = 0;

  const center = (element, origin) => {
    const rect = element.getBoundingClientRect();
    return { x: rect.left + rect.width / 2 - origin.left, y: rect.top + rect.height / 2 - origin.top };
  };

  const draw = () => {
    frame = 0;
    if (!total) return;
    const origin = main.getBoundingClientRect();
    const targetY = window.innerHeight * 0.62 - origin.top;
    let low = 0;
    let high = samples.length - 1;
    while (low < high) {
      const mid = (low + high + 1) >> 1;
      if (samples[mid].y <= targetY) low = mid;
      else high = mid - 1;
    }
    const sample = samples[low];
    const drawn = samples[0].y > targetY ? 0 : sample.length;
    path.style.strokeDashoffset = String(total - drawn);
    if (needle) {
      needle.setAttribute("cx", sample.x.toFixed(1));
      needle.setAttribute("cy", sample.y.toFixed(1));
      needle.style.opacity = drawn > 0 && drawn < total ? "1" : "0";
    }
  };

  const build = () => {
    const origin = main.getBoundingClientRect();
    const width = origin.width;
    const inset = (width - Math.min(width - 40, 1180)) / 2;
    const gutter = Math.max(8, inset / 2);
    const from = center(start, origin);
    const fmt = (value) => value.toFixed(1);
    let d = `M${fmt(from.x)} ${fmt(from.y)}`;
    let x = from.x;
    let y = from.y;
    const crossTo = (toX, fromY, toY) => {
      if (fromY > y) d += `L${fmt(x)} ${fmt(fromY)}`;
      const startY = Math.max(fromY, y);
      const mid = (startY + toY) / 2;
      d += `C${fmt(x)} ${fmt(mid)} ${fmt(toX)} ${fmt(mid)} ${fmt(toX)} ${fmt(toY)}`;
      x = toX;
      y = toY;
    };
    const sections = $$("[data-thread]", main);
    sections.forEach((section, index) => {
      const rect = section.getBoundingClientRect();
      const top = rect.top - origin.top;
      const padTop = parseFloat(getComputedStyle(section).paddingTop) || 0;
      const previous = sections[index - 1];
      const leave = previous
        ? previous.getBoundingClientRect().bottom - origin.top - (parseFloat(getComputedStyle(previous).paddingBottom) || 0) * 0.8
        : y;
      const previousBottom = previous ? previous.getBoundingClientRect().bottom - origin.top : top;
      const arrive = Math.min(previousBottom, top) + (previous && previousBottom < top ? 0 : padTop * 0.8);
      crossTo(index % 2 === 0 ? width - gutter : gutter, leave, Math.max(arrive, leave + 24));
    });
    const last = sections[sections.length - 1];
    const to = center(end, origin);
    if (last) {
      const bottom = last.getBoundingClientRect().bottom - origin.top;
      crossTo(to.x, bottom - (parseFloat(getComputedStyle(last).paddingBottom) || 0) * 0.8, Math.min(to.y, bottom + (to.y - bottom) * 0.8));
    }
    d += `L${fmt(to.x)} ${fmt(to.y)}`;
    path.setAttribute("d", d);
    total = path.getTotalLength();
    path.style.strokeDasharray = `${total} ${total}`;
    const count = 600;
    samples = [];
    for (let i = 0; i <= count; i += 1) {
      const length = (total * i) / count;
      const point = path.getPointAtLength(length);
      samples.push({ length, x: point.x, y: point.y });
    }
    draw();
  };

  const schedule = () => {
    if (!frame) frame = window.requestAnimationFrame(draw);
  };

  build();
  window.addEventListener("scroll", schedule, { passive: true });
  if ("ResizeObserver" in window) {
    let pending = 0;
    new ResizeObserver(() => {
      window.cancelAnimationFrame(pending);
      pending = window.requestAnimationFrame(build);
    }).observe(main);
  } else {
    window.addEventListener("resize", build);
  }
  document.fonts?.ready.then(build);
}

function initFireworks() {
  const canvas = $("#fireworks");
  const hero = $(".hero");
  if (!canvas || !hero) return;
  const context = canvas.getContext("2d");
  const palette = ["#f2c36b", "#e2452f", "#fff6d8", "#ff8f6b", "#ffd9a0"];
  let particles = [];
  let running = false;
  let ratio = 1;

  const resize = () => {
    ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = hero.clientWidth * ratio;
    canvas.height = hero.clientHeight * ratio;
  };

  const tick = () => {
    context.globalCompositeOperation = "destination-out";
    context.fillStyle = "rgba(0, 0, 0, .18)";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.globalCompositeOperation = "lighter";
    particles = particles.filter((particle) => particle.life > 0);
    particles.forEach((particle) => {
      particle.vx *= 0.985;
      particle.vy = particle.vy * 0.985 + 0.035 * ratio;
      particle.x += particle.vx;
      particle.y += particle.vy;
      particle.life -= particle.decay;
      context.globalAlpha = clamp(particle.life, 0, 1);
      context.fillStyle = particle.color;
      context.beginPath();
      context.arc(particle.x, particle.y, particle.size * ratio, 0, Math.PI * 2);
      context.fill();
    });
    context.globalAlpha = 1;
    if (particles.length) {
      window.requestAnimationFrame(tick);
    } else {
      running = false;
      context.clearRect(0, 0, canvas.width, canvas.height);
    }
  };

  const burst = (x, y) => {
    if (!canvas.width) resize();
    const color = palette[Math.floor(Math.random() * palette.length)];
    const accent = palette[Math.floor(Math.random() * palette.length)];
    const count = reducedMotion.matches ? 36 : 110;
    for (let i = 0; i < count; i += 1) {
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.08;
      const speed = (1.4 + Math.random() * 3.6) * ratio;
      particles.push({
        x: x * ratio,
        y: y * ratio,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 1,
        decay: 0.009 + Math.random() * 0.012,
        size: 1 + Math.random() * 1.4,
        color: i % 4 === 0 ? accent : color
      });
    }
    if (!running) {
      running = true;
      window.requestAnimationFrame(tick);
    }
  };

  const show = (count) => {
    for (let i = 0; i < count; i += 1) {
      window.setTimeout(() => {
        burst(
          hero.clientWidth * (0.15 + Math.random() * 0.7),
          hero.clientHeight * (0.12 + Math.random() * 0.38)
        );
      }, i * 260);
    }
  };

  resize();
  window.addEventListener("resize", resize);
  hero.addEventListener("click", (event) => {
    if (event.target.closest("a, button")) return;
    const rect = hero.getBoundingClientRect();
    burst(event.clientX - rect.left, event.clientY - rect.top);
  });
  $("#launch-fireworks")?.addEventListener("click", () => show(4));
  if (Date.now() >= NEW_YEAR && Date.now() < LANTERN_END && !reducedMotion.matches) show(5);
}

function initPapercut() {
  const canvas = $("#papercut");
  if (!canvas) return;
  const context = canvas.getContext("2d");
  const size = canvas.width;
  const half = size / 2;
  const status = $("#cut-status");
  const blessing = $("#cut-blessing");
  const blessings = {
    福: "福字貼好，今年好運都找得到門。",
    春: "窗上有了春，屋裡就先暖了三分。",
    羊: "丁未羊年，日子不趕路，順順走就好。",
    安: "出門順風，回家安心，今年這樣就夠好。",
    圓: "一桌人坐滿，就比滿月還圓。",
    旺: "爐火正熱，手氣也順，今年一路旺到底。"
  };
  const state = { char: "福", folds: 8, strokes: [] };
  let current = null;
  let autoTimer = 0;
  canvas.style.touchAction = "none";

  const paperPath = () => {
    const scallops = state.folds * 4;
    context.beginPath();
    for (let i = 0; i <= scallops * 8; i += 1) {
      const angle = (Math.PI * 2 * i) / (scallops * 8);
      const radius = 326 + Math.cos(angle * scallops) * 9;
      const x = Math.cos(angle) * radius;
      const y = Math.sin(angle) * radius;
      if (i === 0) context.moveTo(x, y);
      else context.lineTo(x, y);
    }
    context.closePath();
  };

  const traceStroke = (stroke) => {
    context.lineWidth = stroke.width;
    context.beginPath();
    const [first, ...rest] = stroke.points;
    context.moveTo(first.x, first.y);
    if (!rest.length) context.lineTo(first.x + 0.01, first.y);
    rest.forEach((point) => context.lineTo(point.x, point.y));
    context.stroke();
  };

  const render = (target = context) => {
    const ctx = context;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, size, size);
    ctx.translate(half, half);
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = "#d93a26";
    paperPath();
    ctx.fill();

    ctx.globalCompositeOperation = "destination-out";
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#000";
    const strokes = current ? [...state.strokes, current] : state.strokes;
    for (let fold = 0; fold < state.folds; fold += 1) {
      ctx.save();
      ctx.rotate((Math.PI * 2 * fold) / state.folds);
      strokes.forEach(traceStroke);
      ctx.scale(1, -1);
      strokes.forEach(traceStroke);
      ctx.restore();
    }

    ctx.globalCompositeOperation = "source-over";
    ctx.strokeStyle = "#d93a26";
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.arc(0, 0, 306, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "#d93a26";
    ctx.beginPath();
    ctx.arc(0, 0, 112, 0, Math.PI * 2);
    ctx.fill();

    ctx.globalCompositeOperation = "destination-out";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, 98, 0, Math.PI * 2);
    ctx.stroke();
    ctx.font = '900 132px "Noto Serif TC", "Songti TC", serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(state.char, 0, 8);
    ctx.globalCompositeOperation = "source-over";
    return target;
  };

  const actions = $("#cut-undo")?.parentElement;
  const syncActions = () => actions?.classList.toggle("has-cuts", state.strokes.length > 0);
  const say = (message) => {
    if (status) status.textContent = message;
  };

  const toPoint = (event) => {
    const rect = canvas.getBoundingClientRect();
    const scale = size / rect.width;
    return {
      x: (event.clientX - rect.left) * scale - half,
      y: (event.clientY - rect.top) * scale - half
    };
  };

  const stopAuto = () => {
    window.clearInterval(autoTimer);
    autoTimer = 0;
  };

  canvas.addEventListener("pointerdown", (event) => {
    stopAuto();
    canvas.setPointerCapture(event.pointerId);
    current = { width: 16, points: [toPoint(event)] };
    render();
  });
  canvas.addEventListener("pointermove", (event) => {
    if (!current) return;
    const point = toPoint(event);
    const last = current.points[current.points.length - 1];
    if (Math.hypot(point.x - last.x, point.y - last.y) < 3) return;
    current.points.push(point);
    render();
  });
  const finish = () => {
    if (!current) return;
    state.strokes.push(current);
    current = null;
    render();
    say(`第 ${state.strokes.length} 刀，展開 ${state.strokes.length * state.folds * 2} 處花紋。`);
  };
  canvas.addEventListener("pointerup", finish);
  canvas.addEventListener("pointercancel", finish);

  const randomStroke = () => {
    const wedge = Math.PI / state.folds;
    const angle = wedge * (0.08 + Math.random() * 0.84);
    const radius = 140 + Math.random() * 148;
    const kind = Math.random();
    if (kind < 0.3) {
      return {
        width: 12 + Math.random() * 20,
        points: [{ x: Math.cos(angle) * radius, y: Math.sin(angle) * radius }]
      };
    }
    const points = [];
    const steps = 8;
    if (kind < 0.65) {
      const span = 26 + Math.random() * 54;
      for (let i = 0; i <= steps; i += 1) {
        const r = radius - span / 2 + (span * i) / steps;
        const a = angle + Math.sin((Math.PI * i) / steps) * wedge * 0.28 * (Math.random() < 0.5 ? 1 : -1) * 0.5;
        points.push({ x: Math.cos(a) * clamp(r, 132, 292), y: Math.sin(a) * clamp(r, 132, 292) });
      }
    } else {
      const from = wedge * (0.05 + Math.random() * 0.3);
      const to = wedge * (0.6 + Math.random() * 0.35);
      const lift = (Math.random() - 0.5) * 30;
      for (let i = 0; i <= steps; i += 1) {
        const a = from + ((to - from) * i) / steps;
        const r = clamp(radius + Math.sin((Math.PI * i) / steps) * lift, 132, 292);
        points.push({ x: Math.cos(a) * r, y: Math.sin(a) * r });
      }
    }
    return { width: 7 + Math.random() * 9, points };
  };

  const auto = () => {
    stopAuto();
    state.strokes = [];
    const total = 6 + Math.floor(Math.random() * 3);
    if (reducedMotion.matches) {
      for (let i = 0; i < total; i += 1) state.strokes.push(randomStroke());
      render();
      say("剪好了，這張只此一份。");
      return;
    }
    render();
    say("喀嚓、喀嚓……");
    autoTimer = window.setInterval(() => {
      state.strokes.push(randomStroke());
      render();
      if (state.strokes.length >= total) {
        stopAuto();
        say("剪好了，這張只此一份。");
      }
    }, 140);
  };

  const bindChoices = (selector, apply) => {
    const buttons = $$(`${selector} button`);
    buttons.forEach((button) => {
      button.addEventListener("click", () => {
        buttons.forEach((item) => item.setAttribute("aria-pressed", String(item === button)));
        apply(button);
        render();
      });
    });
  };
  bindChoices("#char-choices", (button) => {
    state.char = button.dataset.char;
    if (blessing) blessing.textContent = blessings[state.char] ?? "";
  });
  bindChoices("#fold-choices", (button) => {
    state.folds = Number(button.dataset.folds);
  });

  $("#cut-auto")?.addEventListener("click", auto);
  $("#cut-undo")?.addEventListener("click", () => {
    stopAuto();
    if (!state.strokes.length) {
      say("紙還沒動刀。");
      return;
    }
    state.strokes.pop();
    render();
    say(`退回一刀，剩 ${state.strokes.length} 刀。`);
  });
  $("#cut-reset")?.addEventListener("click", () => {
    stopAuto();
    state.strokes = [];
    render();
    say("換好新紅紙。");
  });
  $("#cut-download")?.addEventListener("click", () => {
    const output = document.createElement("canvas");
    output.width = size;
    output.height = size + 110;
    const ctx = output.getContext("2d");
    ctx.fillStyle = "#f6eedd";
    ctx.fillRect(0, 0, output.width, output.height);
    ctx.drawImage(canvas, 0, 14);
    ctx.fillStyle = "#2a1d1a";
    ctx.textAlign = "center";
    ctx.font = '700 30px "Noto Serif TC", "Songti TC", serif';
    ctx.fillText(blessings[state.char] ?? "", half, size + 44);
    ctx.fillStyle = "#b5321f";
    ctx.font = '500 20px "Noto Serif TC", "Songti TC", serif';
    ctx.fillText("2027 丁未羊年・chinese-new-year.asia", half, size + 84);
    const link = document.createElement("a");
    link.href = output.toDataURL("image/png");
    link.download = `2027-窗花-${state.char}.png`;
    link.click();
    say("窗花存好了。");
  });

  render();
  syncActions();
  new MutationObserver(syncActions).observe($("#cut-status"), { childList: true, characterData: true, subtree: true });
  canvas.addEventListener("pointerup", syncActions);
  document.fonts?.ready.then(() => render());

  const stage = canvas.closest(".papercut-stage");
  if (stage && "IntersectionObserver" in window) {
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      observer.disconnect();
      if (!state.strokes.length && !current) auto();
    }, { threshold: 0.4 });
    observer.observe(stage);
  }
}

function initPhrases() {
  const status = $("#phrase-status");
  $$("#phrase-list button").forEach((button) => {
    const label = button.dataset.action;
    button.addEventListener("click", async () => {
      const copied = await copyText(button.dataset.copy);
      if (status) status.textContent = copied ? `已複製：「${button.dataset.copy}」` : "無法自動複製，請手動選取。";
      if (!copied) return;
      button.dataset.action = "已複製 ✓";
      button.classList.add("is-copied");
      window.setTimeout(() => {
        button.classList.remove("is-copied");
        button.dataset.action = label;
      }, 1800);
    });
  });
}

function initThaw() {
  const value = $("#thaw-value");
  const fill = $("#thaw-fill");
  const bar = $("#thaw-bar");
  if (!value || !fill || !bar) return;
  const now = Date.now();
  let percent = 0;
  let label = "還在冷凍庫深處";
  if (now >= LANTERN_END) {
    label = "已送回冷凍庫，明年見";
  } else if (now >= NEW_YEAR) {
    percent = 100;
    label = "100%・華仔全力上班中";
  } else {
    percent = Math.round(clamp(1 - (NEW_YEAR - now) / (120 * DAY), 0, 1) * 100);
    if (percent >= 90) label = `${percent}%・即將上工`;
    else if (percent >= 50) label = `${percent}%・退冰中，賣場開始試音`;
    else if (percent >= 10) label = `${percent}%・已從冷凍移到冷藏`;
    else if (percent > 0) label = `${percent}%・冷凍庫門開了一條縫`;
  }
  value.textContent = label;
  fill.style.width = `${percent}%`;
  bar.setAttribute("aria-valuenow", String(percent));
  bar.setAttribute("aria-valuetext", label);
}

function initBingo() {
  const grid = $("#bingo-grid");
  const status = $("#bingo-status");
  if (!grid) return;
  const lines = [
    [0, 1, 2, 3], [4, 5, 6, 7], [8, 9, 10, 11], [12, 13, 14, 15],
    [0, 4, 8, 12], [1, 5, 9, 13], [2, 6, 10, 14], [3, 7, 11, 15],
    [0, 5, 10, 15], [3, 6, 9, 12]
  ];
  let lastLines = 0;
  let summary = "";

  const evaluate = () => {
    const buttons = $$("button", grid);
    const pressed = buttons.map((button) => button.getAttribute("aria-pressed") === "true");
    const done = lines.filter((line) => line.every((index) => pressed[index]));
    const marked = new Set(done.flat());
    buttons.forEach((button, index) => button.classList.toggle("is-line", marked.has(index)));
    const count = pressed.filter(Boolean).length;
    if (count === 16) summary = "16 格全中。今年過年的標準流程，你一項都沒漏掉。";
    else if (done.length) summary = `賓果 ${done.length} 條線，中了 ${count} 格，今年過得非常標準。`;
    else if (count) summary = `已中 ${count} 格，離賓果還差一點。`;
    else summary = "還沒開張。";
    if (status) status.textContent = summary;
    const copy = $("#bingo-copy");
    if (copy) copy.hidden = count === 0;
    if (done.length > lastLines) {
      grid.classList.remove("is-bingo");
      void grid.offsetWidth;
      grid.classList.add("is-bingo");
    }
    lastLines = done.length;
  };

  grid.addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (!button) return;
    button.setAttribute("aria-pressed", String(button.getAttribute("aria-pressed") !== "true"));
    evaluate();
  });

  $("#bingo-shuffle")?.addEventListener("click", () => {
    const items = $$("li", grid);
    for (let i = items.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [items[i], items[j]] = [items[j], items[i]];
    }
    items.forEach((item) => {
      $("button", item).setAttribute("aria-pressed", "false");
      grid.append(item);
    });
    lastLines = 0;
    evaluate();
  });

  $("#bingo-copy")?.addEventListener("click", async () => {
    const buttons = $$("button", grid);
    const rows = [0, 1, 2, 3].map((row) => buttons
      .slice(row * 4, row * 4 + 4)
      .map((button) => (button.getAttribute("aria-pressed") === "true" ? "■" : "□"))
      .join(""));
    const copied = await copyText(`2027 過年生存賓果\n${rows.join("\n")}\n${summary}\nhttps://chinese-new-year.asia/#bingo`);
    if (status) status.textContent = copied ? "戰績已複製，去家族群組報平安吧。" : "無法自動複製。";
  });
}

function initRelative() {
  const question = $("#relative-q");
  const answer = $("#relative-a");
  const styles = $$("#relative-styles button");
  if (!question || !answer || !styles.length) return;
  const rounds = [
    {
      q: "現在一個月薪水多少啊？",
      safe: "還過得去，夠吃夠睡。阿姨妳最近身體好嗎？",
      meme: "面議。",
      counter: "阿姨是要幫我加薪，還是要介紹更好的缺？"
    },
    {
      q: "什麼時候要結婚？",
      safe: "有好消息一定第一個通知你。",
      meme: "這題也面議。",
      counter: "舅舅口袋有名單嗎？條件可以連紅包一起給我。"
    },
    {
      q: "有沒有交男女朋友？",
      safe: "有穩定對象一定帶回來給大家看。",
      meme: "目前徵才中，履歷直接丟家族群組。",
      counter: "正想問妳有沒有好對象可以介紹。"
    },
    {
      q: "你讀資訊的，幫我看一下電腦怎麼變很慢。",
      safe: "好，我吃完飯幫你看看。",
      meme: "先重開機。還是慢？那就是提醒你該換新機了。",
      counter: "叔叔你是做建築的，順便幫我蓋一間房可以嗎？"
    },
    {
      q: "什麼時候要買房子？",
      safe: "有在慢慢看，存到頭期款再說。",
      meme: "等初一那張刮刮樂中頭獎。",
      counter: "如果紅包湊得出頭期款，我年後馬上簽約。"
    },
    {
      q: "你是不是變胖了？",
      safe: "過年家裡菜煮太好，不小心多吃兩碗。",
      meme: "這是年終，直接發在身上。",
      counter: "都是阿嬤養得好。妳要不要也多夾一塊蘿蔔糕？"
    },
    {
      q: "什麼時候要生小孩？",
      safe: "順其自然，有消息再跟大家報喜。",
      meme: "等我先把我自己養活。",
      counter: "生了妳要幫忙帶嗎？一三五先幫妳排班。"
    },
    {
      q: "你那個工作到底是在做什麼的？",
      safe: "就在辦公室打電腦，跟大家差不多。",
      meme: "幫親戚修電腦的。",
      counter: "講完大概就初五收假了，我們先夾菜。"
    }
  ];
  let index = 0;
  let style = "safe";

  const show = () => {
    const round = rounds[index];
    question.textContent = `「${round.q}」`;
    answer.textContent = `「${round[style]}」`;
  };

  styles.forEach((button) => {
    button.addEventListener("click", () => {
      style = button.dataset.style;
      styles.forEach((item) => item.setAttribute("aria-pressed", String(item === button)));
      show();
    });
  });
  $("#relative-next")?.addEventListener("click", () => {
    index = (index + 1) % rounds.length;
    show();
  });
  show();
}

function init() {
  initReveal();
  initStars();
  initMoon();
  initCountdown();
  initTimeline();
  initFireworks();
  initPapercut();
  initPhrases();
  initThaw();
  initBingo();
  initRelative();
  initCouplet();
  initFortune();
  initGame();
  initPelicans();
  initThread();
}

if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
else init();
