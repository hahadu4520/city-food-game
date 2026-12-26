function validate(t) {
  const check = (ok, msg) => {
    if (!ok) throw Error(msg);
  };
  const text = (v) => typeof v === "string" && v.trim().length > 0;
  for (let k of ["city", "food", "stall"]) check(text(t[k]), "缺少 " + k);
  check(Array.isArray(t.people) && t.people.length === 3 && t.people.every(text), "请填写三位顾客名字");
  const keys = Object.keys(t.menu);
  check(keys.length === 5, "菜单应有五行");
  for (let k of keys) {
    let a = t.menu[k];
    check(
      text(k) &&
        Array.isArray(a) &&
        a.length >= 2 &&
        a.length <= 5 &&
        a.every(text) &&
        new Set(a).size === a.length,
      "检查菜单 " + k + "，每行需 2 到 5 个不重复的选项",
    );
  }
  check(Array.isArray(t.orders) && t.orders.length, "请填写订单");
  check(t.words && Object.values(t.words).every(text), "词典解释不能为空");
  t.orders.forEach((o, i) => {
    let id = "第 " + (i + 1) + " 单";
    check(
      [0, 1, 2].includes(o.person) && text(o.text) && Number.isSafeInteger(o.price) && o.price > 0,
      id + " 顾客编号、台词或价格有误",
    );
    check(!/[{}]/.test(o.text.replace(/\{[^{}]+\}/g, "")), id + " 大括号不成对");
    for (let m of o.text.matchAll(/\{([^{}]+)\}/g)) check(text(t.words[m[1]]), id + " 词典缺少 " + m[1]);
    for (let k of keys)
      check(t.menu[k].includes(o.recipe?.[k]), id + " " + k + " 应选 " + t.menu[k].join(" / "));
    check(Object.keys(o.recipe).length === keys.length, id + " 答案分类数量不符");
  });
}
function literal(data) {
  return JSON.stringify(data).replaceAll("<", "\\u003c");
}
function render(engine, theme, assets) {
  validate(theme);
  const code =
    "const {theme,assets,sounds}=JSON.parse(" +
    literal(JSON.stringify({ theme, assets, sounds: engine.sounds })) +
    ");\n" +
    engine.code;
  return engine.page.replace("/*CODE*/", () => code);
}
if (typeof module !== "undefined") module.exports = { validate, literal, render };
