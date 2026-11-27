import { $, copyText, onVisible, reducedMotion } from "./util.js";

const FORTUNES = [
  {
    level: "上上籤",
    title: "把春天牽回家",
    poem: ["紅線一條牽到家", "燈火可親飯菜香", "去歲風塵今夜落", "來年慢走亦無妨"],
    reading: "今年不用趕進度，走得穩就是上上大吉。",
    good: "準時回家吃飯",
    bad: "跟去年的自己算舊帳"
  },
  {
    level: "上上籤",
    title: "華仔解凍",
    poem: ["賣場前奏忽響起", "冰封一載又開腔", "財神未到聲先到", "推車未滿福先裝"],
    reading: "年味和氣勢都替你鋪好了，今年財運記得自己跟上。",
    good: "逛量販店、採買年貨",
    bad: "結帳前在走道合唱副歌"
  },
  {
    level: "上上籤",
    title: "南下順風",
    poem: ["凌晨四點出門早", "沿途順暢心不慌", "眾人猶困湖口段", "你已回家喝熱湯"],
    reading: "早起的羊有草吃，出門時間直接決定整天心情。",
    good: "天未亮就上交流道",
    bad: "相信「再等一小時就不塞」"
  },
  {
    level: "上籤",
    title: "一刮回本",
    poem: ["巷口順手挑一張", "銀漆刮罷見真章", "不奢頭獎歸名下", "本金回來即吉昌"],
    reading: "偏財有，但見好就收最聰明。",
    good: "小額試手氣",
    bad: "回本之後原地加碼十張"
  },
  {
    level: "上籤",
    title: "面議護身",
    poem: ["親戚圍爐問薪水", "微笑點頭心不驚", "面議二字護身在", "埋頭吃肉最太平"],
    reading: "口舌不沾身。話說得越少，年夜飯吃得越香。",
    good: "微笑、夾菜、主動問候阿姨身體",
    bad: "認真報出月薪數字"
  },
  {
    level: "上籤",
    title: "牌運亨通",
    poem: ["飯後牌桌已擺開", "阿嬤坐鎮在東風", "今夜手氣特別順", "贏了宵夜別裝窮"],
    reading: "手氣旺，人緣跟著旺。桌上的錢流動起來才開心。",
    good: "陪長輩摸兩圈、主動請飲料",
    bad: "對阿嬤連莊還面不改色"
  },
  {
    level: "中籤",
    title: "媽媽銀行",
    poem: ["紅包入手未三秒", "阿母微笑幫你收", "此去經年無對帳", "長大回包不記仇"],
    reading: "錢財左手進右手出，繞了一圈還是留在家裡。",
    good: "包紅包給爸媽",
    bad: "當場追問小時候那筆的利息"
  },
  {
    level: "中籤",
    title: "重播有情",
    poem: ["電影台裡老港片", "台詞倒背也如流", "明知橋段看十遍", "邊嗑瓜子邊點頭"],
    reading: "舊的不去也很好。過年圖的就是這份熟悉感。",
    good: "窩沙發陪家人看電視",
    bad: "堅持轉台看新片"
  },
  {
    level: "中籤",
    title: "幸福的重量",
    poem: ["佛跳牆配蘿蔔糕", "一桌才撤一桌來", "褲頭微緊莫驚訝", "皆是家裡滿滿愛"],
    reading: "胃口極佳，福氣充盈。減肥的事留給年後處理。",
    good: "再添半碗、吃飽才有力氣",
    bad: "初一早上站上體重計"
  },
  {
    level: "中籤",
    title: "秒殺無緣",
    poem: ["整點死守訂票頁", "畫面轉圈已售空", "莫怪手慢網速卡", "清票時段再相逢"],
    reading: "第一波沒搶到不算輸，真正的機會在清票跟加班車。",
    good: "設鬧鐘等清票與加開班次",
    bad: "一氣之下關掉網頁不回家"
  },
  {
    level: "下籤（但沒關係）",
    title: "修電腦劫",
    poem: ["你念資訊這件事", "全族上下盡皆知", "無線網路印表機", "一屋電器等你治"],
    reading: "能者多勞。八成問題重開機就能解決，剩下兩成清快取。",
    good: "先重開機、假裝思考三秒",
    bad: "試圖解釋前端跟修印表機的差別"
  },
  {
    level: "下下籤（大家都一樣）",
    title: "收假前夕",
    poem: ["收假前夕夜未央", "鬧鐘改了又取消", "明知天亮得上班", "滑到兩點睡不著"],
    reading: "此籤全台灣人人有份，不必緊張。十二點前放下手機可解。",
    good: "提早關燈、把明天衣服先放好",
    bad: "告訴自己「再看一集就好」"
  }
];

const NUMERALS = ["一", "二", "三", "四", "五", "六", "七", "八", "九", "十", "十一", "十二"];

export function initFortune() {
  const section = $("#fortune");
  const tube = $("#fortune-tube");
  const slip = $("#fortune-slip");
  const drawButton = $("#fortune-draw");
  if (!section || !tube || !slip || !drawButton) return;
  const status = $("#fortune-status");
  const fields = {
    number: $("#fortune-number"),
    level: $("#fortune-level"),
    title: $("#fortune-name"),
    poem: $("#fortune-poem"),
    reading: $("#fortune-reading"),
    good: $("#fortune-good"),
    bad: $("#fortune-bad")
  };
  let current = -1;
  let busy = false;
  let visible = false;
  let motionAsked = false;
  let lastShake = 0;
  let previous = null;

  const show = (index) => {
    const fortune = FORTUNES[index];
    current = index;
    fields.number.textContent = `第${NUMERALS[index]}籤`;
    fields.level.textContent = fortune.level;
    fields.title.textContent = fortune.title;
    fields.poem.replaceChildren(...fortune.poem.map((line) => {
      const row = document.createElement("span");
      row.textContent = line;
      return row;
    }));
    fields.reading.textContent = fortune.reading;
    fields.good.textContent = fortune.good;
    fields.bad.textContent = fortune.bad;
    slip.hidden = false;
    slip.classList.remove("is-in");
    void slip.offsetWidth;
    slip.classList.add("is-in");
    drawButton.textContent = "再求一支";
    if (status) status.textContent = `抽到${fields.number.textContent}，${fortune.level}：${fortune.title}。`;
  };

  const draw = () => {
    if (busy) return;
    busy = true;
    let next = current;
    while (next === current) next = Math.floor(Math.random() * FORTUNES.length);
    navigator.vibrate?.(60);
    if (reducedMotion.matches) {
      show(next);
      busy = false;
      return;
    }
    tube.classList.remove("is-drawn");
    tube.classList.add("is-shaking");
    setTimeout(() => {
      tube.classList.remove("is-shaking");
      tube.classList.add("is-drawn");
      show(next);
      busy = false;
    }, 1100);
  };

  const onMotion = (event) => {
    const a = event.accelerationIncludingGravity;
    if (!a || !visible) return;
    if (previous) {
      const delta = Math.abs(a.x - previous.x) + Math.abs(a.y - previous.y) + Math.abs(a.z - previous.z);
      const now = Date.now();
      if (delta > 28 && now - lastShake > 1800) {
        lastShake = now;
        draw();
      }
    }
    previous = { x: a.x, y: a.y, z: a.z };
  };

  const listenMotion = async () => {
    if (motionAsked || !("DeviceMotionEvent" in window)) return;
    motionAsked = true;
    if (typeof DeviceMotionEvent.requestPermission === "function") {
      try {
        if ((await DeviceMotionEvent.requestPermission()) !== "granted") return;
      } catch {
        return;
      }
    }
    window.addEventListener("devicemotion", onMotion, { passive: true });
  };

  if ("DeviceMotionEvent" in window && typeof DeviceMotionEvent.requestPermission !== "function") listenMotion();

  drawButton.addEventListener("click", () => {
    listenMotion();
    draw();
  });
  tube.addEventListener("click", () => {
    listenMotion();
    draw();
  });

  $("#fortune-copy")?.addEventListener("click", async () => {
    if (current < 0) return;
    const fortune = FORTUNES[current];
    const text = `【2027 羊年靈籤・第${NUMERALS[current]}籤・${fortune.level}】${fortune.title}\n${fortune.poem.join("，")}。\n解曰：${fortune.reading}\n宜：${fortune.good}　忌：${fortune.bad}\nhttps://chinese-new-year.asia/#fortune`;
    const copied = await copyText(text);
    if (status) status.textContent = copied ? "籤詩已複製。" : "無法自動複製，請手動選取籤詩。";
  });

  onVisible(section, (state) => { visible = state; });
}
