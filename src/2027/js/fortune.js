import { $, copyText, onVisible, reducedMotion } from "./util.js";

const FORTUNES = [
  {
    level: "上上籤",
    title: "把春天牽回家",
    poem: ["一條紅線牽回家", "燈火可親飯菜香", "去年辛苦都放下", "今年慢慢走也行"],
    reading: "今年不用贏過誰，走得穩就是大吉。",
    good: "回家吃飯",
    bad: "跟去年的自己計較"
  },
  {
    level: "上上籤",
    title: "華仔解凍",
    poem: ["賣場歌聲已響起", "冰封一年今解凍", "財神未到歌先到", "恭喜發財跟著唱"],
    reading: "氣氛都幫你鋪好了，財運剩下靠自己。",
    good: "逛賣場、辦年貨",
    bad: "在賣場跟著唱太大聲"
  },
  {
    level: "上上籤",
    title: "南下順風",
    poem: ["清晨四點就出門", "國道全線都順暢", "別人還塞在路上", "你已到家吃早餐"],
    reading: "早起的羊有草吃。出門時間決定一切。",
    good: "提早出發",
    bad: "相信「等一下就不塞了」"
  },
  {
    level: "上籤",
    title: "一刮回本",
    poem: ["巷口買張刮刮樂", "銀漆底下見真章", "不求頭獎兩千萬", "回本就是好兆頭"],
    reading: "偏財有，但不多。見好就收。",
    good: "小試手氣",
    bad: "回本之後再買十張"
  },
  {
    level: "上籤",
    title: "面議護身",
    poem: ["親戚圍坐問薪水", "微笑不語心自安", "一句面議擋千軍", "轉頭再夾一塊肉"],
    reading: "口舌是非不沾身。答得少，吃得多。",
    good: "微笑、夾菜、轉移話題",
    bad: "認真回答"
  },
  {
    level: "上籤",
    title: "牌運亨通",
    poem: ["飯後牌桌已擺好", "阿嬤坐鎮在東風", "今夜手氣特別順", "贏的記得請宵夜"],
    reading: "手氣旺，人緣更旺。贏了要分享。",
    good: "陪長輩摸兩圈",
    bad: "贏阿嬤太多"
  },
  {
    level: "中籤",
    title: "媽媽銀行",
    poem: ["紅包到手三秒鐘", "媽媽說要幫你存", "此去經年無利息", "長大換你包給她"],
    reading: "錢財左手進右手出，但都留在家裡。",
    good: "包紅包給爸媽",
    bad: "追問當年那筆的下落"
  },
  {
    level: "中籤",
    title: "重播有情",
    poem: ["轉到電影台一看", "又是那部老港片", "台詞句句都會背", "還是看到最後面"],
    reading: "舊的不去也很好。熟悉的東西最安心。",
    good: "全家一起看電視",
    bad: "搶遙控器"
  },
  {
    level: "中籤",
    title: "幸福的重量",
    poem: ["年菜一桌接一桌", "佛跳牆配蘿蔔糕", "體重悄悄加三斤", "那是幸福的重量"],
    reading: "身體健康，胃口尤佳。年後再說。",
    good: "多吃一碗",
    bad: "初一就站上體重計"
  },
  {
    level: "中籤",
    title: "秒殺無緣",
    poem: ["整點守候訂票頁", "轉圈之後全售完", "莫怨手慢與網慢", "加班車次再等等"],
    reading: "第一時間不順，第二次機會才是你的。",
    good: "留意加開班次",
    bad: "一氣之下決定不回家"
  },
  {
    level: "下籤（但沒關係）",
    title: "修電腦劫",
    poem: ["你讀資訊這件事", "親戚個個都知道", "印表機與無線網", "通通等你回來修"],
    reading: "能者多勞。重開機可解八成。",
    good: "先重開機再說",
    bad: "解釋你其實不是修電腦的"
  },
  {
    level: "下下籤（大家都一樣）",
    title: "收假前夕",
    poem: ["連假最後這一夜", "鬧鐘設了又取消", "明知明天要上班", "還是滑到兩點鐘"],
    reading: "此籤人人有份，不必驚慌。早點睡可化解。",
    good: "十二點前關燈",
    bad: "再看一集就好"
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
