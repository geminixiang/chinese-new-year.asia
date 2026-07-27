(() => {
  "use strict";

  const TARGET_TIME = new Date("2027-02-05T00:00:00+08:00").getTime();
  const SECOND = 1000;
  const MINUTE = 60 * SECOND;
  const HOUR = 60 * MINUTE;
  const DAY = 24 * HOUR;

  const blessings = [
    {
      id: "peace",
      label: "平安",
      word: "安",
      text: "願你所到之處，皆有燈火可親；所行之路，皆有平安相隨。"
    },
    {
      id: "together",
      label: "團圓",
      word: "圓",
      text: "願散落天涯的想念，都在一桌熱飯與笑聲裡，重新團圓。"
    },
    {
      id: "courage",
      label: "勇氣",
      word: "勇",
      text: "願你保有羊毛般的柔軟，也有一步一步翻過山坡的勇氣。"
    },
    {
      id: "abundance",
      label: "豐盛",
      word: "豐",
      text: "願新歲風調雨順，心有餘裕，日子像春野一樣自在豐盛。"
    }
  ];

  function pad(value) {
    return String(value).padStart(2, "0");
  }

  function initCountdown() {
    const values = {
      days: document.querySelector('[data-unit="days"]'),
      hours: document.querySelector('[data-unit="hours"]'),
      minutes: document.querySelector('[data-unit="minutes"]'),
      seconds: document.querySelector('[data-unit="seconds"]')
    };
    const message = document.getElementById("countdown-message");
    if (Object.values(values).some((element) => !element)) return;

    let timer;
    const update = () => {
      const distance = TARGET_TIME - Date.now();
      if (distance <= 0) {
        values.days.textContent = "00";
        values.hours.textContent = "00";
        values.minutes.textContent = "00";
        values.seconds.textContent = "00";
        if (message) message.textContent = "除夕到了，回家吃飯！";
        if (timer) window.clearInterval(timer);
        return;
      }

      values.days.textContent = pad(Math.floor(distance / DAY));
      values.hours.textContent = pad(Math.floor((distance % DAY) / HOUR));
      values.minutes.textContent = pad(Math.floor((distance % HOUR) / MINUTE));
      values.seconds.textContent = pad(Math.floor((distance % MINUTE) / SECOND));
    };

    update();
    timer = window.setInterval(update, SECOND);
  }

  function initBlessings() {
    const buttons = [...document.querySelectorAll("[data-blessing]")];
    const randomButton = document.getElementById("random-blessing");
    const copyButton = document.getElementById("copy-blessing");
    const paperCut = document.getElementById("paper-cut");
    const word = document.getElementById("blessing-word");
    const text = document.getElementById("blessing-text");
    const status = document.getElementById("copy-status");
    if (!buttons.length || !paperCut || !word || !text) return;

    let selectedIndex = 0;

    const select = (index) => {
      const blessing = blessings[index];
      if (!blessing) return;
      selectedIndex = index;
      paperCut.classList.add("is-changing");
      window.setTimeout(() => paperCut.classList.remove("is-changing"), 180);
      paperCut.className = `paper-cut theme-${blessing.id} is-changing`;
      word.textContent = blessing.word;
      text.textContent = blessing.text;
      buttons.forEach((button) => {
        button.setAttribute("aria-pressed", String(button.dataset.blessing === blessing.id));
      });
      if (status) status.textContent = `已抽到「${blessing.label}」祝福`;
    };

    buttons.forEach((button) => {
      button.addEventListener("click", () => {
        const index = blessings.findIndex((item) => item.id === button.dataset.blessing);
        select(index);
      });
    });

    randomButton?.addEventListener("click", () => {
      let next = selectedIndex;
      while (next === selectedIndex && blessings.length > 1) {
        next = Math.floor(Math.random() * blessings.length);
      }
      select(next);
    });

    copyButton?.addEventListener("click", async () => {
      const copyText = `${text.textContent}——春野織福・2027 丁未羊年`;
      try {
        await navigator.clipboard.writeText(copyText);
        if (status) status.textContent = "祝福已複製，送給想念的人吧。";
      } catch {
        const area = document.createElement("textarea");
        area.value = copyText;
        area.setAttribute("readonly", "");
        area.style.position = "fixed";
        area.style.opacity = "0";
        document.body.append(area);
        area.select();
        const copied = document.execCommand("copy");
        area.remove();
        if (status) status.textContent = copied ? "祝福已複製，送給想念的人吧。" : "無法自動複製，請選取上方祝福文字。";
      }
    });
  }

  function initMotion() {
    const artwork = document.querySelector(".hero-art");
    const finePointer = window.matchMedia("(pointer: fine)");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!artwork || !finePointer.matches || reducedMotion.matches) return;

    window.addEventListener("pointermove", (event) => {
      const x = ((event.clientX / window.innerWidth) - 0.5) * 12;
      const y = ((event.clientY / window.innerHeight) - 0.5) * 8;
      artwork.style.setProperty("--shift-x", `${x}px`);
      artwork.style.setProperty("--shift-y", `${y}px`);
    }, { passive: true });
  }

  document.addEventListener("DOMContentLoaded", () => {
    initCountdown();
    initBlessings();
    initMotion();
  });
})();
