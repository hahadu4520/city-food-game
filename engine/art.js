const $ = (s) => document.querySelector(s),
  street = $("#street"),
  plate = $("#plate"),
  red = "#c94226",
  teal = "#238064";
function imageOf(url) {
  let im = new Image();
  if (url) im.src = url;
  return im;
}
const shop = imageOf(assets.stall),
  food = imageOf(assets.foods),
  visitors = assets.people.map(imageOf);
const tiles = Object.fromEntries(Object.entries(assets.tiles).map(([key, url]) => [key, imageOf(url)]));
function animate(t) {
  let g = street.getContext("2d"),
    mobile = matchMedia("(max-width:720px) and (orientation:portrait)").matches;
  g.imageSmoothingQuality = "high";
  if (shop.naturalWidth) g.drawImage(shop, 0, 0, 1920, 632);
  else {
    let sky = g.createLinearGradient(0, 0, 0, 632);
    sky.addColorStop(0, "#283752");
    sky.addColorStop(1, "#ed8764");
    g.fillStyle = sky;
    g.fillRect(0, 0, 1920, 632);
    for (let i = 0; i < 17; i++) {
      g.fillStyle = "#492d42";
      let y = 240 + Math.sin(i * 4) * 70;
      g.fillRect(i * 120, y, 114, 400);
      g.fillStyle = "#ffbe6c";
      for (let j = 0; j < 3; j++) g.fillRect(i * 120 + 12 + j * 32, y + 25, 16, 29);
    }
    g.fillStyle = "#ad3224";
    g.fillRect(42, 60, 535, 112);
    g.fillStyle = "#ffeab5";
    g.font = "bold 68px sans-serif";
    g.fillText(theme.stall, 65, 141, 485);
    g.fillStyle = "#a95836";
    g.fillRect(0, 482, 1920, 150);
    g.fillStyle = "#eeab60";
    g.fillRect(0, 482, 1920, 14);
  }
  if (active) {
    let im = visitors[order.person],
      w = im.width / 2,
      h = im.height / 2,
      k = mood === 1 ? 1 : mood === 2 ? 3 : S.patience < 23 ? 2 : 0;
    const x = mobile ? 677 : 846,
      hh = [505, 512, 539][order.person],
      ww = (hh * w) / h;
    const top = [38, 33, 20][order.person] + Math.sin(t / 490) * 2;
    if (w) g.drawImage(im, w * (k % 2), h * (k >> 1), w, h, x - ww / 2, top, ww, hh);
    if (shop.naturalWidth)
      g.drawImage(shop, 0, shop.height * 0.764, shop.width, shop.height * 0.236, 0, 483, 1920, 149);
    if (locked && mood === 1) g.drawImage(plate, x - 180, 405, 360, 155);
  }
  requestAnimationFrame(animate);
}
function icon(g, i, x, y, s) {
  let u = food.width / 3,
    v = food.height / 3;
  if (u) g.drawImage(food, (i % 3) * u + 3, Math.floor(i / 3) * v + 2, u - 6, v - 4, x, y, s, s);
}
function drawOption(g, c, v, x, y, s) {
  const img = tiles[JSON.stringify([c, v])],
    i = menu[c].indexOf(v);
  if (img?.naturalWidth) {
    let scale = s / Math.max(img.width, img.height);
    g.drawImage(
      img,
      x + (s - img.width * scale) / 2,
      y + (s - img.height * scale) / 2,
      img.width * scale,
      img.height * scale,
    );
  } else if (food.naturalWidth && (c === base ? i < 3 : i <= 4)) icon(g, c === base ? i : i + 2, x, y, s);
  else {
    g.fillStyle = "#fff9df";
    g.beginPath();
    g.ellipse(x + s / 2, y + s * 0.56, s * 0.48, s * 0.32, 0, 0, 7);
    g.fill();
    g.fillStyle = "#92361d";
    g.font = "bold " + s * 0.18 + "px sans-serif";
    g.textAlign = "center";
    g.fillText(v, x + s * 0.5, y + s * 0.61, s * 0.82);
  }
}
function meal() {
  let g = plate.getContext("2d"),
    b = S.build;
  g.clearRect(0, 0, 672, 288);
  g.imageSmoothingQuality = "high";
  const hasSide = b[side] !== menu[side][0],
    d = menu[CATS[1]].indexOf(b[CATS[1]]) > 0 ? 292 : 244,
    x = (hasSide ? 240 : 336) - d / 2,
    y = 144 - d / 2;
  if (b[base]) drawOption(g, base, b[base], x, y, d);
  else if (food.naturalWidth) icon(g, 7, x, y, d);
  if (b[base] && food.naturalWidth && !tiles[JSON.stringify([base, b[base]])]) {
    const herb = menu[CATS[2]].indexOf(b[CATS[2]]),
      heat = menu[CATS[3]].indexOf(b[CATS[3]]);
    g.save();
    g.translate(x, y);
    g.scale(d / 250, d / 250);
    for (let [a, c] of [
      [90, 42],
      [37, 107],
      [151, 101],
    ]) {
      if (herb !== 2) {
        let size = herb ? 57 : 36;
        icon(g, 8, a + 30 - size / 2, c + 14 - size / 2, size);
      }
      for (let j = 0; j < heat * 4; j++) {
        g.fillStyle = j % 2 ? "#ec4211" : "#a42010";
        g.beginPath();
        g.ellipse(a + ((j * 17) % 60), c + ((j * 9) % 31), 5, 3, j, 0, 7);
        g.fill();
      }
    }
    g.restore();
  }
  if (hasSide) drawOption(g, side, b[side], 391, 43, 207);
}
async function loadArt() {
  await Promise.allSettled([food, ...Object.values(tiles)].filter((im) => im.src).map((im) => im.decode()));
  for (let btn of document.querySelectorAll("#opts button")) {
    let { c, v } = btn.dataset;
    if ((c !== base && c !== side) || (c === side && v === menu[c][0])) continue;
    if (!food.naturalWidth && !tiles[JSON.stringify([c, v])]) continue;
    let cv = document.createElement("canvas");
    cv.width = cv.height = 112;
    drawOption(cv.getContext("2d"), c, v, 0, 0, 112);
    btn.prepend(cv);
  }
  if (active) meal();
}
