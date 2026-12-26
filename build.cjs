// Node 18+，无需安装依赖。每个主题生成一个可双击的文件。
const fs = require("node:fs"),
  path = require("node:path");
const { render, literal } = require("./compose.js");
process.chdir(__dirname);
const read = (p) => fs.readFileSync(p, "utf8").replace(/^\uFEFF/, "");
const data = (p) =>
  "data:" +
  (p.endsWith("mp3") ? "audio/mpeg" : "image/png") +
  ";base64," +
  fs.readFileSync(p).toString("base64");
const engine = {
  page: read("engine/page.html"),
  code: read("engine/art.js") + "\n" + read("engine/play.js") + "\nloadArt()",
  sounds: Object.fromEntries(
    fs
      .readdirSync("shared")
      .filter((n) => n.endsWith(".mp3"))
      .map((n) => [n.slice(0, -4), data("shared/" + n)]),
  ),
};
const people = ["granny", "mia", "alex"].map((n) => data("shared/" + n + "_sheet.png"));
let packs = {};
fs.mkdirSync("dist", { recursive: true });
for (let dir of fs.readdirSync("themes")) {
  let folder = path.join("themes", dir),
    file = (n) => path.join(folder, n);
  if (!fs.existsSync(file("theme.json"))) continue;
  const t = JSON.parse(read(file("theme.json"))),
    assets = { tiles: {} };
  for (let k of ["stall", "foods"]) if (fs.existsSync(file(k + ".png"))) assets[k] = data(file(k + ".png"));
  for (let [i, [c, values]] of Object.entries(t.menu).entries())
    for (let [j, v] of values.entries()) {
      let f = file(i + "-" + j + ".png");
      if (fs.existsSync(f)) assets.tiles[JSON.stringify([c, v])] = data(f);
    }
  packs[dir] = { theme: t, assets };
  fs.writeFileSync("dist/" + dir + ".html", render(engine, t, { ...assets, people }));
  console.log(dir, t.orders.length, "orders OK");
}
fs.writeFileSync(
  "dist/editor.html",
  read("editor.html").replace(
    "/*DATA*/",
    () =>
      "const {engine,packs,people}=JSON.parse(" +
      literal(JSON.stringify({ engine, packs, people })) +
      ");\n" +
      read("compose.js"),
  ),
);
