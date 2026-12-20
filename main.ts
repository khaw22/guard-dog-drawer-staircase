// World's Worst Guard Dog: The Snack Heist — wordless sight gag.
// Device: "drawer staircase" — the guard dog has proudly pulled the kitchen
// drawers out into a staircase so the raccoon can climb to the cookie jar.
// Pure Node (no dependencies): rasterizes a flat cartoon at 2x and encodes PNG.
import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";

const OUT = process.env.MAKEFUN_OUTPUT_DIR || "/output";
const SS = 2; // supersample factor for smooth edges
const W = 1024, H = 1024;
const IW = W * SS, IH = H * SS;
const buf = new Uint8Array(IW * IH * 4);

type C = [number, number, number, number];
const rgb = (r: number, g: number, b: number, a = 255): C => [r, g, b, a];
const INK = rgb(43, 32, 28);

function setPx(x: number, y: number, c: C) {
  if (x < 0 || y < 0 || x >= IW || y >= IH) return;
  const i = (y * IW + x) * 4;
  const a = c[3] / 255;
  buf[i] = Math.round(c[0] * a + buf[i] * (1 - a));
  buf[i + 1] = Math.round(c[1] * a + buf[i + 1] * (1 - a));
  buf[i + 2] = Math.round(c[2] * a + buf[i + 2] * (1 - a));
  buf[i + 3] = 255;
}
const S = (v: number) => Math.round(v * SS);

function fillRect(x: number, y: number, w: number, h: number, c: C) {
  for (let j = S(y); j < S(y + h); j++) for (let i = S(x); i < S(x + w); i++) setPx(i, j, c);
}
function ellipse(cx: number, cy: number, rx: number, ry: number, c: C) {
  for (let j = S(cy - ry); j <= S(cy + ry); j++)
    for (let i = S(cx - rx); i <= S(cx + rx); i++) {
      const dx = (i / SS - cx) / rx, dy = (j / SS - cy) / ry;
      if (dx * dx + dy * dy <= 1) setPx(i, j, c);
    }
}
function oEllipse(cx: number, cy: number, rx: number, ry: number, c: C, o = 5) {
  ellipse(cx, cy, rx + o, ry + o, INK); ellipse(cx, cy, rx, ry, c);
}
const circle = (cx: number, cy: number, r: number, c: C) => ellipse(cx, cy, r, r, c);
const oCircle = (cx: number, cy: number, r: number, c: C, o = 5) => oEllipse(cx, cy, r, r, c, o);

function polygon(pts: [number, number][], c: C) {
  const ys = pts.map((p) => p[1]);
  const y0 = Math.min(...ys), y1 = Math.max(...ys);
  for (let j = S(y0); j <= S(y1); j++) {
    const y = j / SS; const xs: number[] = [];
    for (let k = 0; k < pts.length; k++) {
      const [x1, yy1] = pts[k], [x2, yy2] = pts[(k + 1) % pts.length];
      if ((yy1 <= y && yy2 > y) || (yy2 <= y && yy1 > y)) xs.push(x1 + ((y - yy1) / (yy2 - yy1)) * (x2 - x1));
    }
    xs.sort((a, b) => a - b);
    for (let k = 0; k + 1 < xs.length; k += 2) for (let i = S(xs[k]); i <= S(xs[k + 1]); i++) setPx(i, j, c);
  }
}
function line(x1: number, y1: number, x2: number, y2: number, w: number, c: C) {
  const steps = Math.max(2, Math.ceil(Math.hypot(x2 - x1, y2 - y1) * SS));
  for (let s = 0; s <= steps; s++) circle(x1 + ((x2 - x1) * s) / steps, y1 + ((y2 - y1) * s) / steps, w / 2, c);
}
function arc(cx: number, cy: number, r: number, a0: number, a1: number, w: number, c: C) {
  const steps = Math.max(8, Math.ceil(Math.abs(a1 - a0) * r * SS * 0.6));
  let px = cx + r * Math.cos(a0), py = cy + r * Math.sin(a0);
  for (let s = 1; s <= steps; s++) {
    const a = a0 + ((a1 - a0) * s) / steps;
    const x = cx + r * Math.cos(a), y = cy + r * Math.sin(a);
    line(px, py, x, y, w, c); px = x; py = y;
  }
}
function quad(x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, w: number, c: C) {
  let px = x0, py = y0;
  for (let s = 1; s <= 40; s++) {
    const t = s / 40, u = 1 - t;
    const x = u * u * x0 + 2 * u * t * x1 + t * t * x2;
    const y = u * u * y0 + 2 * u * t * y1 + t * t * y2;
    line(px, py, x, y, w, c); px = x; py = y;
  }
}
function roundRect(x: number, y: number, w: number, h: number, r: number, c: C) {
  fillRect(x + r, y, w - 2 * r, h, c); fillRect(x, y + r, w, h - 2 * r, c);
  circle(x + r, y + r, r, c); circle(x + w - r, y + r, r, c);
  circle(x + r, y + h - r, r, c); circle(x + w - r, y + h - r, r, c);
}
function oRoundRect(x: number, y: number, w: number, h: number, r: number, c: C, o = 5) {
  roundRect(x - o, y - o, w + 2 * o, h + 2 * o, r + o, INK); roundRect(x, y, w, h, r, c);
}
function star(cx: number, cy: number, r: number, c: C) {
  const pts: [number, number][] = [];
  for (let k = 0; k < 10; k++) {
    const a = -Math.PI / 2 + (k * Math.PI) / 5, rr = k % 2 === 0 ? r : r * 0.45;
    pts.push([cx + rr * Math.cos(a), cy + rr * Math.sin(a)]);
  }
  polygon(pts, c);
}
function sparkle(cx: number, cy: number, r: number, c: C) {
  polygon([[cx, cy - r], [cx + r * 0.22, cy - r * 0.22], [cx + r, cy], [cx + r * 0.22, cy + r * 0.22], [cx, cy + r], [cx - r * 0.22, cy + r * 0.22], [cx - r, cy], [cx - r * 0.22, cy - r * 0.22]], c);
}
function cookie(cx: number, cy: number, r: number) {
  oCircle(cx, cy, r, rgb(201, 138, 75), 4);
  const chips: [number, number][] = [[-0.4, -0.2], [0.3, -0.45], [0.1, 0.25], [-0.25, 0.45], [0.5, 0.15]];
  for (const [dx, dy] of chips) circle(cx + dx * r, cy + dy * r, r * 0.16, rgb(91, 58, 34));
}

// ---------- background: warm kitchen, kept uncluttered ----------
for (let j = 0; j < IH; j++) {
  const t = j / IH;
  const c = rgb(Math.round(255 - 18 * t), Math.round(233 - 40 * t), Math.round(201 - 60 * t));
  for (let i = 0; i < IW; i++) setPx(i, j, c);
}
fillRect(0, 800, 1024, 224, rgb(181, 118, 74)); // floor
for (let x = 60; x < 1024; x += 170) line(x, 802, x - 30, 1024, 4, rgb(150, 94, 58));
line(0, 800, 1024, 800, 6, INK);
for (let x = 500; x < 1024; x += 86) line(x, 120, x, 330, 3, rgb(240, 205, 160)); // backsplash
line(470, 205, 1024, 205, 3, rgb(240, 205, 160));

// ---------- counter + cabinets (right) ----------
fillRect(500, 365, 524, 435, rgb(79, 127, 122));
fillRect(500, 365, 524, 435, rgb(79, 127, 122, 0));
line(500, 365, 500, 800, 6, INK); line(1024, 365, 1024, 800, 6, INK); line(500, 800, 1024, 800, 6, INK);
oRoundRect(455, 325, 569, 42, 10, rgb(138, 90, 59)); // countertop
for (const ry of [425, 545]) { // cabinet drawer outlines, right side
  line(855, ry, 995, ry, 5, rgb(56, 94, 90)); line(855, ry + 95, 995, ry + 95, 5, rgb(56, 94, 90));
  line(855, ry, 855, ry + 95, 5, rgb(56, 94, 90)); line(995, ry, 995, ry + 95, 5, rgb(56, 94, 90));
  circle(925, ry + 48, 8, rgb(255, 201, 60));
}

// ---------- the drawer staircase: three drawers pulled out as steps ----------
function drawerStep(xFront: number, yTop: number) {
  // side panel from the front face back into the cabinet
  polygon([[xFront + 44, yTop], [640, yTop], [640, yTop + 58], [xFront + 44, yTop + 58]], rgb(104, 154, 147));
  line(xFront + 44, yTop, 640, yTop, 6, INK);
  line(xFront + 44, yTop + 58, 640, yTop + 58, 6, INK);
  oRoundRect(xFront, yTop - 6, 48, 76, 8, rgb(126, 178, 169)); // drawer front
  line(xFront + 12, yTop + 32, xFront + 36, yTop + 32, 9, rgb(255, 201, 60)); // handle
  line(xFront + 12, yTop + 32, xFront + 36, yTop + 32, 3, INK);
}
drawerStep(355, 680); // bottom step
drawerStep(400, 540); // middle step
drawerStep(470, 400); // top step

// crumbs trailing up the steps
const crumbs: [number, number, number][] = [[330, 672, 6], [420, 532, 5], [500, 392, 6], [585, 392, 5], [380, 532, 4], [640, 318, 5]];
for (const [x, y, r] of crumbs) circle(x, y, r, rgb(150, 100, 55));

// ---------- snacks on the counter ----------
oRoundRect(655, 215, 120, 118, 14, rgb(190, 225, 240, 200)); // cookie jar (glass)
cookie(690, 300, 24); cookie(735, 285, 26); cookie(712, 250, 22);
oRoundRect(650, 200, 130, 24, 10, rgb(214, 69, 65)); // jar rim, lid off
ellipse(810, 330, 34, 12, rgb(214, 69, 65)); // lid flipped on counter
line(776, 330, 844, 330, 5, INK); circle(810, 324, 7, rgb(160, 40, 40)); // lid knob
oCircle(875, 300, 30, rgb(244, 164, 196)); circle(875, 300, 11, rgb(255, 233, 201)); // donut
oCircle(875, 268, 26, rgb(150, 95, 55)); circle(875, 268, 9, rgb(255, 233, 201)); // donut 2
polygon([[925, 332], [985, 332], [985, 300]], rgb(255, 201, 60)); // cheese wedge
line(925, 332, 985, 332, 5, INK); line(985, 332, 985, 300, 5, INK); line(985, 300, 925, 332, 5, INK);
circle(962, 320, 6, rgb(230, 170, 40));

// ---------- loot sack on the middle step, beside the raccoon ----------
polygon([[565, 542], [575, 488], [628, 488], [640, 542]], rgb(160, 110, 70));
line(565, 542, 575, 488, 5, INK); line(640, 542, 628, 488, 5, INK); line(565, 542, 640, 542, 5, INK);
line(572, 495, 630, 495, 7, rgb(120, 80, 45));
cookie(592, 480, 16); cookie(615, 476, 14);

// ---------- the guard dog (left, beaming with pride) ----------
ellipse(215, 845, 175, 26, rgb(90, 55, 35, 90)); // ground shadow
quad(95, 790, 25, 715, 50, 635, 40, rgb(185, 106, 46)); // tail
arc(54, 602, 30, 3.4, 5.6, 7, INK); arc(46, 574, 40, 3.6, 5.4, 6, INK); // wag motion
oEllipse(215, 715, 165, 145, rgb(232, 160, 76)); // body
ellipse(215, 745, 95, 95, rgb(255, 241, 214)); // belly
ellipse(120, 660, 34, 24, rgb(185, 106, 46)); // body spot
ellipse(200, 470, 148, 148, rgb(43, 32, 28)); // head outline base
ellipse(105, 445, 46, 98, rgb(185, 106, 46)); // left ear
ellipse(322, 435, 42, 88, rgb(185, 106, 46)); // right ear
circle(200, 470, 143, rgb(232, 160, 76)); // head
ellipse(272, 425, 56, 46, rgb(185, 106, 46)); // eye patch (original marking)
// proud raised brows
arc(158, 402, 30, 3.5, 5.9, 8, INK); arc(255, 402, 30, 3.5, 5.9, 8, INK);
// eyes glancing up-right at his staircase
oEllipse(162, 448, 27, 34, rgb(255, 255, 255), 4); oEllipse(258, 448, 27, 34, rgb(255, 255, 255), 4);
circle(181, 431, 12, INK); circle(277, 431, 12, INK);
circle(185, 426, 4, rgb(255, 255, 255)); circle(281, 426, 4, rgb(255, 255, 255));
// muzzle, nose, huge grin, tongue
oEllipse(205, 545, 88, 62, rgb(255, 241, 214), 4);
oEllipse(205, 508, 31, 21, INK, 3);
circle(194, 501, 7, rgb(255, 255, 255, 160));
arc(205, 528, 62, 0.25, Math.PI - 0.25, 9, INK); // grin
fillRect(188, 562, 34, 16, rgb(255, 255, 255)); line(188, 578, 222, 578, 4, INK); // tooth
oEllipse(205, 592, 27, 20, rgb(244, 130, 160), 4); // tongue
circle(128, 528, 5, rgb(185, 106, 46)); circle(282, 528, 5, rgb(185, 106, 46)); // freckles
// guard collar at the neck + star badge
quad(105, 592, 205, 648, 305, 592, 24, rgb(214, 69, 65));
star(205, 638, 25, rgb(255, 201, 60));
circle(205, 638, 7, rgb(230, 170, 40));
// presenting paw (ta-da!) on the left
line(110, 640, 62, 560, 44, rgb(232, 160, 76));
oCircle(58, 548, 30, rgb(232, 160, 76), 5);
line(42, 532, 42, 552, 5, INK); line(60, 528, 60, 550, 5, INK); line(76, 534, 74, 552, 5, INK);
// bottom drawer front redrawn beside the dog so the held handle reads
oRoundRect(355, 674, 48, 76, 8, rgb(126, 178, 169));
line(365, 712, 393, 712, 9, rgb(255, 201, 60)); // handle
line(365, 712, 393, 712, 3, INK);
// helping paw gripping the bottom drawer handle, holding the step open
line(330, 655, 372, 702, 46, rgb(232, 160, 76));
oCircle(379, 712, 28, rgb(232, 160, 76), 5);
line(365, 712, 393, 712, 7, rgb(255, 201, 60)); // handle through the paw
line(371, 700, 371, 722, 4, INK); line(385, 700, 385, 722, 4, INK); // gripping toes
// pride sparkles
sparkle(355, 330, 22, rgb(255, 201, 60)); sparkle(70, 320, 16, rgb(255, 201, 60)); sparkle(320, 250, 13, rgb(255, 201, 60));

// ---------- the raccoon thief, mid-climb on the middle step ----------
ellipse(525, 545, 70, 12, rgb(90, 55, 35, 80)); // step shadow
// striped tail curling behind, bands alternating grey/dark
quad(480, 505, 410, 545, 420, 465, 32, rgb(141, 153, 166));
quad(452, 525, 425, 505, 422, 482, 32, rgb(55, 65, 77));
quad(428, 492, 420, 478, 424, 460, 30, rgb(141, 153, 166));
quad(424, 468, 424, 458, 428, 448, 26, rgb(55, 65, 77));
// legs: one planted on the middle step, one stepping up to the top step
line(505, 505, 495, 540, 24, rgb(141, 153, 166));
line(560, 505, 600, 412, 24, rgb(141, 153, 166));
oEllipse(605, 405, 17, 10, rgb(55, 65, 77), 3); // foot planted on the top step
oEllipse(525, 468, 56, 64, rgb(141, 153, 166), 5); // body
ellipse(525, 485, 34, 40, rgb(232, 237, 242)); // belly
// reaching arm toward the cookie jar
line(570, 440, 638, 388, 22, rgb(141, 153, 166));
oCircle(645, 382, 15, rgb(55, 65, 77), 4);
cookie(655, 362, 16); // grabbed cookie
// other arm clutching a cookie out to the side
line(482, 455, 455, 500, 22, rgb(141, 153, 166));
cookie(450, 510, 17);
// head with bandit mask and stuffed cheeks
polygon([[490, 360], [478, 322], [512, 340]], rgb(141, 153, 166));
polygon([[562, 360], [574, 322], [542, 340]], rgb(141, 153, 166));
polygon([[494, 352], [488, 334], [506, 344]], rgb(244, 164, 196));
polygon([[558, 352], [564, 334], [548, 344]], rgb(244, 164, 196));
oCircle(526, 392, 54, rgb(160, 172, 184), 5);
ellipse(526, 390, 52, 21, rgb(55, 65, 77)); // mask band
oCircle(506, 388, 10, rgb(255, 255, 255), 3); oCircle(546, 388, 10, rgb(255, 255, 255), 3);
circle(510, 386, 5, INK); circle(550, 386, 5, INK); // eyes on the jar
oCircle(482, 422, 19, rgb(201, 138, 75), 4); oCircle(570, 422, 19, rgb(201, 138, 75), 4); // stuffed cheeks
oEllipse(526, 420, 24, 17, rgb(232, 237, 242), 3); // muzzle
oEllipse(526, 410, 10, 7, INK, 2);
arc(526, 418, 16, 0.3, Math.PI - 0.3, 5, INK); // smug grin
circle(490, 412, 3, rgb(91, 58, 34)); circle(562, 410, 3, rgb(91, 58, 34)); // crumbs on cheeks

// ---------- downsample 2x -> 1024 ----------
const out = new Uint8Array(W * H * 4);
for (let j = 0; j < H; j++)
  for (let i = 0; i < W; i++) {
    let r = 0, g = 0, b = 0;
    for (let dj = 0; dj < SS; dj++)
      for (let di = 0; di < SS; di++) {
        const k = ((j * SS + dj) * IW + i * SS + di) * 4;
        r += buf[k]; g += buf[k + 1]; b += buf[k + 2];
      }
    const o = (j * W + i) * 4, n = SS * SS;
    out[o] = Math.round(r / n); out[o + 1] = Math.round(g / n); out[o + 2] = Math.round(b / n); out[o + 3] = 255;
  }

// ---------- PNG encode (filter 0 rows, zlib deflate) ----------
const crcTable = new Int32Array(256);
for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; crcTable[n] = c; }
function crc32(b: Uint8Array) {
  let c = 0xffffffff;
  for (let i = 0; i < b.length; i++) c = crcTable[(c ^ b[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Uint8Array) {
  const len = new Uint8Array(4); new DataView(len.buffer).setUint32(0, data.length);
  const td = new Uint8Array(4 + data.length);
  td.set(new TextEncoder().encode(type)); td.set(data, 4);
  const crc = new Uint8Array(4); new DataView(crc.buffer).setUint32(0, crc32(td));
  return Buffer.concat([Buffer.from(len), Buffer.from(td), Buffer.from(crc)]);
}
const raw = Buffer.alloc(H * (1 + W * 4));
for (let j = 0; j < H; j++) raw.set(out.subarray(j * W * 4, (j + 1) * W * 4), j * (1 + W * 4) + 1);
const ihdr = new Uint8Array(13);
const dv = new DataView(ihdr.buffer);
dv.setUint32(0, W); dv.setUint32(4, H); ihdr[8] = 8; ihdr[9] = 6;
const png = Buffer.concat([
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  chunk("IHDR", ihdr),
  chunk("IDAT", deflateSync(raw, { level: 9 })),
  chunk("IEND", new Uint8Array(0)),
]);
// Gate self-validation (sealed brief): whole PNG, 1024x1024, at most 1 MiB,
// wordless by construction (this program draws shapes only, never lettering).
const DEVICE = "drawer staircase"; // the gag in 2 words: drawers pulled out as steps
const DRAWER_STEPS = 3;
function assertGate(p: Buffer) {
  const magic = [137, 80, 78, 71, 13, 10, 26, 10];
  if (!magic.every((b, i) => p[i] === b)) throw new Error("gate: not a PNG");
  const w = p.readUInt32BE(16), h = p.readUInt32BE(20);
  if (w !== 1024 || h !== 1024) throw new Error("gate: dimensions " + w + "x" + h);
  if (p.length > 1048576) throw new Error("gate: over 1 MiB");
  if (DEVICE.split(" ").length > 4) throw new Error("gate: device over 4 words");
  if (DRAWER_STEPS !== 3) throw new Error("gate: staircase must have 3 steps");
  return true;
}
assertGate(png);
mkdirSync(OUT, { recursive: true });
writeFileSync(OUT + "/entry.png", png);
console.log("entry.png", png.length, "bytes", W + "x" + H, "gate ok");
