const { orders, menu, words: dict, people } = theme;
const CATS = Object.keys(menu),
  base = CATS[0],
  side = CATS.at(-1);
document.title =
  $("h1").textContent =
  $("header strong").textContent =
    "我在" + theme.city + "卖" + theme.food;
$("#cover em").textContent = theme.stall;
$("#bill em").textContent = theme.stall + " · 今日账单";
$("#cover p").textContent =
  "今天有 " + orders.length + " 位街坊来点单，听懂" + theme.city + "话，配好" + theme.food + "！";
const bgm = new Audio(sounds.bgm);
bgm.volume = 0.16;
bgm.loop = true;
function fx(k) {
  let a = new Audio(sounds[k]);
  a.volume = 0.4;
  a.play().catch(() => {});
}
$("#music").onclick = async () => {
  if (bgm.paused) await bgm.play().catch(() => {});
  else bgm.pause();
  $("#music").textContent = "♫ 音乐" + (bgm.paused ? "关" : "开");
};
const S = { build: {}, dayStats: {} },
  C = { tipBase: 6, partialRate: 0.6, wrongServePenalty: 6, comboStep: 0.1, comboMax: 2.2 },
  clamp = (x, a, b) => Math.min(b, Math.max(a, x));
function catRequired(recipe, c) {
  return recipe[c] != null;
}
function judgeServe() {
  return CATS.filter((c) => catRequired(order.recipe, c) && S.build[c] !== order.recipe[c]);
}
let active = false,
  paused = false,
  locked = true,
  mood = 0,
  index = 0,
  order,
  words,
  seen,
  last,
  tid;
function hud() {
  $("#day").textContent = "街坊 " + (index + 1) + " / " + orders.length;
  $("#score").textContent = "连击 ×" + S.combo + "　¥ " + S.coins;
}
function say(s) {
  $("#notice").textContent = s;
}
function stop() {
  window.speechSynthesis?.cancel();
}
function speak(rate) {
  if (locked || paused) return;
  if (!window.speechSynthesis) {
    say("设备不支持朗读，请看对话框");
    return;
  }
  stop();
  let u = new SpeechSynthesisUtterance(order.text.replace(/[{}]/g, ""));
  u.lang = "zh-CN";
  u.rate = rate;
  u.pitch = [0.98, 1.15, 1][order.person];
  let vs = speechSynthesis.getVoices().filter((v) => /^zh[-_]CN/i.test(v.lang));
  if (vs.length)
    u.voice = vs.find((v) => v.name.includes(["Huihui", "Yaoyao", "Kangkang"][order.person])) || vs[0];
  u.onerror = (e) => {
    if (active && !locked && !paused && !["canceled", "interrupted"].includes(e.error))
      $("#hint").textContent = "未能朗读，请按文字配餐。";
  };
  speechSynthesis.speak(u);
}
$("#voice").onclick = () => speak(1);
$("#slow").onclick = () => speak(0.75);
function update() {
  for (let el of document.querySelectorAll("#opts button")) {
    let b = S.build[el.dataset.c] == el.dataset.v;
    el.classList.toggle("picked", b);
    el.setAttribute("aria-pressed", b);
  }
  $("#summary").textContent = S.build[base] ? Object.values(S.build).join(" · ") : "先选一种" + base;
  meal();
}
function reset() {
  S.build = Object.fromEntries(CATS.map((c, i) => [c, i ? menu[c][0] : ""]));
  update();
}
for (let c of CATS) {
  let row = document.createElement("div"),
    label = document.createElement("b");
  label.textContent = c;
  row.append(label);
  menu[c].forEach((n, i) => {
    let el = document.createElement("button"),
      v = n;
    el.textContent = n;
    el.dataset.c = c;
    el.dataset.v = v;
    el.onclick = () => {
      if (locked || paused) return;
      fx("click");
      S.build[c] = v;
      say("");
      mood = 0;
      update();
    };
    row.append(el);
  });
  $("#opts").append(row);
}
$("#reset").onclick = () => {
  if (!locked && !paused) {
    reset();
    say("");
    mood = 0;
  }
};
function patience() {
  $("#bar i").style.width = S.patience + "%";
  $("#bar i").style.background = S.patience < 25 ? red : teal;
  $("#time").textContent = "耐心 " + Math.ceil(S.patience);
}
function next() {
  if (index === orders.length) {
    finish();
    return;
  }
  order = S.current = orders[index];
  mood = 0;
  locked = false;
  paused = false;
  seen = new Set();
  S.patience = 100;
  last = performance.now();
  fx("door");
  say("");
  patience();
  reset();
  hud();
  $("#who").textContent = people[order.person] + "　·　¥" + order.price;
  $("#hint").textContent = "点红字看普通话解释";
  $("#line").replaceChildren();
  order.text.split(/[{}]/).forEach((s, i) => {
    if (i % 2 === 0) {
      $("#line").append(s);
      return;
    }
    let a = document.createElement("button");
    a.className = "word";
    a.textContent = s;
    a.onclick = () => {
      if (paused || locked) return;
      let fresh = !seen.has(s);
      seen.add(s);
      words.add(s);
      $("#hint").textContent = s + " = " + dict[s] + (fresh ? "　耐心 −4" : "");
      S.patience = Math.max(0, S.patience - (fresh ? 4 : 0));
      patience();
      if (!S.patience) leave(3, "等不及了，先走了！");
    };
    $("#line").append(a);
  });
  $("#serve").disabled = false;
  $("#pause").disabled = false;
}
function leave(state, msg) {
  locked = true;
  stop();
  mood = state === 1 ? 1 : 2;
  say(msg);
  $("#serve").disabled = true;
  $("#pause").disabled = true;
  if (state === 3) {
    S.combo = 0;
    S.dayStats.lost++;
    fx("error");
  }
  hud();
  tid = setTimeout(() => {
    index++;
    next();
  }, 1750);
}
function serve() {
  if (locked || paused) return;
  if (!S.build[base]) {
    say("还没选" + base + "！");
    return;
  }
  const diff = judgeServe(),
    price = order.price;
  if (diff.length >= 2) {
    S.combo = 0;
    S.patience = Math.max(1, S.patience - C.wrongServePenalty);
    patience();
    hud();
    fx("error");
    mood = 2;
    say("再看看" + diff.map((c) => c).join("、") + "，重做一下！耐心 −6");
    return;
  }
  if (diff.length) {
    S.combo = 0;
    let coins = Math.round(price * C.partialRate);
    S.coins += coins;
    S.dayStats.income += coins;
    S.dayStats.partial++;
    fx("coin");
    leave(2, "差一点！" + diff[0] + "没对上，收到 ¥" + coins);
    return;
  }
  S.combo++;
  S.bestCombo = Math.max(S.bestCombo, S.combo);
  const mult = clamp(1 + (S.combo - 1) * C.comboStep, 1, C.comboMax);
  const tip = Math.round(C.tipBase * clamp(S.patience / 100, 0.25, 1) * mult);
  S.coins += price + tip;
  S.dayStats.income += price;
  S.dayStats.tips += tip;
  S.dayStats.perfect++;
  fx("success");
  leave(1, ["真好吃！", "香得很！", "手脚真快！"][order.person] + "　¥" + price + " ＋ 小费 ¥" + tip);
}
$("#serve").onclick = serve;
function pause() {
  if (!active || locked) return;
  paused = !paused;
  stop();
  last = performance.now();
  $("#pause").textContent = paused ? "▶ 继续" : "Ⅱ 暂停";
  $("#serve").disabled = paused;
  say(paused ? "歇一会，点「继续」再开工" : "");
}
$("#pause").onclick = pause;
document.addEventListener("visibilitychange", () => {
  if (document.hidden && !paused) pause();
});
setInterval(() => {
  if (!active || locked || paused) return;
  let t = performance.now();
  S.patience = Math.max(0, S.patience - (t - last) * (0.00115 + 0.00012 * index));
  last = t;
  patience();
  if (!S.patience) leave(3, "等不及了，先走了！");
}, 100);
function start() {
  clearTimeout(tid);
  $("#cover").hidden = $("#bill").hidden = true;
  $("main").className = "";
  index = 0;
  active = true;
  words = new Set();
  Object.assign(S, {
    coins: 0,
    combo: 0,
    bestCombo: 0,
    dayStats: { perfect: 0, partial: 0, lost: 0, income: 0, tips: 0 },
  });
  next();
}
$("#go").onclick = $("#again").onclick = start;
function finish() {
  active = false;
  fx("close");
  $("main").className = "intro";
  $("#bill").hidden = false;
  $("#day").textContent = "今日已打烊";
  let d = S.dayStats;
  $("h2").textContent = d.perfect === orders.length ? "全部做对，摆摊高手！" : "收摊啦！共赚 ¥" + S.coins;
  $("#stats").innerHTML = [
    ["完美", d.perfect],
    ["差一点", d.partial],
    ["跑单", d.lost],
    ["餐费", "¥" + d.income],
    ["小费", "¥" + d.tips],
    ["最高连击", S.bestCombo],
  ]
    .map(([k, v]) => "<div>" + k + "<b>" + v + "</b></div>")
    .join("");
  $("#detail").textContent =
    "今日合计 ¥" + S.coins + "　·　查过 " + words.size + " 个" + theme.city + "话词语";
  $("#words").innerText = Array.from(words, (k) => k + "　" + dict[k]).join("\n") || "今天没查词，下次再来！";
}
animate(0);
