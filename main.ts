// "The World Today" — a one-image newspaper front page summing up the world news
// of Saturday 28 November 2026. Node 22, standard library only. The program draws
// every pixel itself (no downloaded or pasted image) and writes /output/entry.png.
// Run: mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { mkdirSync, writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { join } from 'node:path';

const W = 1024;
const H = 1024;

// ---- palette ----
const PAPER: RGB = [246, 241, 227];
const INK: RGB = [26, 26, 26];
const RED: RGB = [179, 38, 30];
const BLUE: RGB = [31, 78, 121];
const GOLD: RGB = [176, 132, 32];
const LIGHT: RGB = [232, 226, 205];
const SKY: RGB = [198, 216, 232];
const ORANGE: RGB = [224, 122, 32];
const GREY: RGB = [110, 110, 105];
const GREEN: RGB = [46, 110, 62];
const WHITE: RGB = [255, 255, 255];

type RGB = [number, number, number];

const px = new Uint8Array(W * H * 3);
for (let i = 0; i < W * H; i++) {
  px[i * 3] = PAPER[0];
  px[i * 3 + 1] = PAPER[1];
  px[i * 3 + 2] = PAPER[2];
}

function set(x: number, y: number, c: RGB): void {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3;
  px[i] = c[0];
  px[i + 1] = c[1];
  px[i + 2] = c[2];
}

function rect(x: number, y: number, w: number, h: number, c: RGB): void {
  for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) set(i, j, c);
}

function outline(x: number, y: number, w: number, h: number, c: RGB, t = 1): void {
  rect(x, y, w, t, c);
  rect(x, y + h - t, w, t, c);
  rect(x, y, t, h, c);
  rect(x + w - t, y, t, h, c);
}

function hline(x: number, y: number, w: number, c: RGB, t = 1): void {
  rect(x, y, w, t, c);
}

function line(x0: number, y0: number, x1: number, y1: number, c: RGB, t = 1): void {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const steps = Math.max(Math.abs(dx), Math.abs(dy));
  for (let s = 0; s <= steps; s++) {
    const x = Math.round(x0 + (dx * s) / steps);
    const y = Math.round(y0 + (dy * s) / steps);
    for (let a = 0; a < t; a++) for (let b = 0; b < t; b++) set(x + a, y + b, c);
  }
}

function circle(cx: number, cy: number, r: number, c: RGB): void {
  for (let y = -r; y <= r; y++) {
    const half = Math.floor(Math.sqrt(r * r - y * y));
    for (let x = -half; x <= half; x++) set(cx + x, cy + y, c);
  }
}

function ring(cx: number, cy: number, r: number, c: RGB, t = 3): void {
  for (let a = 0; a < 360; a++) {
    const rad = (a * Math.PI) / 180;
    for (let k = 0; k < t; k++) {
      set(Math.round(cx + (r - k) * Math.cos(rad)), Math.round(cy + (r - k) * Math.sin(rad)), c);
    }
  }
}

function triangle(x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, c: RGB): void {
  const minX = Math.min(x0, x1, x2);
  const maxX = Math.max(x0, x1, x2);
  const minY = Math.min(y0, y1, y2);
  const maxY = Math.max(y0, y1, y2);
  const d = (ax: number, ay: number, bx: number, by: number, cx: number, cy: number): number =>
    (cx - bx) * (ay - by) - (ax - bx) * (cy - by);
  const d0 = d(x0, y0, x1, y1, x2, y2);
  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      const w0 = d(x1, y1, x2, y2, x, y);
      const w1 = d(x2, y2, x0, y0, x, y);
      const w2 = d(x0, y0, x1, y1, x, y);
      if ((d0 >= 0 && w0 >= 0 && w1 >= 0 && w2 >= 0) || (d0 <= 0 && w0 <= 0 && w1 <= 0 && w2 <= 0)) set(x, y, c);
    }
  }
}

// ---- 5x7 bitmap font (uppercase + digits + punctuation), each row a 5-bit number ----
const FONT: Record<string, number[]> = {
  A: [14, 17, 17, 31, 17, 17, 17], B: [30, 17, 17, 30, 17, 17, 30],
  C: [14, 17, 16, 16, 16, 17, 14], D: [30, 17, 17, 17, 17, 17, 30],
  E: [31, 16, 16, 30, 16, 16, 31], F: [31, 16, 16, 30, 16, 16, 16],
  G: [14, 17, 16, 23, 17, 17, 15], H: [17, 17, 17, 31, 17, 17, 17],
  I: [14, 4, 4, 4, 4, 4, 14], J: [7, 2, 2, 2, 2, 18, 12],
  K: [17, 18, 20, 24, 20, 18, 17], L: [16, 16, 16, 16, 16, 16, 31],
  M: [17, 27, 21, 21, 17, 17, 17], N: [17, 25, 21, 19, 17, 17, 17],
  O: [14, 17, 17, 17, 17, 17, 14], P: [30, 17, 17, 30, 16, 16, 16],
  Q: [14, 17, 17, 17, 21, 18, 13], R: [30, 17, 17, 30, 20, 18, 17],
  S: [15, 16, 16, 14, 1, 1, 30], T: [31, 4, 4, 4, 4, 4, 4],
  U: [17, 17, 17, 17, 17, 17, 14], V: [17, 17, 17, 17, 17, 10, 4],
  W: [17, 17, 17, 21, 21, 27, 17], X: [17, 17, 10, 4, 10, 17, 17],
  Y: [17, 17, 10, 4, 4, 4, 4], Z: [31, 1, 2, 4, 8, 16, 31],
  '0': [14, 17, 19, 21, 25, 17, 14], '1': [4, 12, 4, 4, 4, 4, 14],
  '2': [14, 17, 1, 6, 8, 16, 31], '3': [31, 2, 4, 2, 1, 17, 14],
  '4': [2, 6, 10, 18, 31, 2, 2], '5': [31, 16, 30, 1, 1, 17, 14],
  '6': [6, 8, 16, 30, 17, 17, 14], '7': [31, 1, 2, 4, 8, 8, 8],
  '8': [14, 17, 17, 14, 17, 17, 14], '9': [14, 17, 17, 15, 1, 2, 12],
  ' ': [0, 0, 0, 0, 0, 0, 0], '.': [0, 0, 0, 0, 0, 12, 12],
  ',': [0, 0, 0, 0, 12, 4, 8], ':': [0, 12, 12, 0, 12, 12, 0],
  ';': [0, 12, 12, 0, 12, 4, 8], "'": [4, 4, 8, 0, 0, 0, 0],
  '-': [0, 0, 0, 14, 0, 0, 0], '(': [2, 4, 8, 8, 8, 4, 2],
  ')': [8, 4, 2, 2, 2, 4, 8], '/': [1, 2, 2, 4, 8, 8, 16],
  '&': [12, 18, 20, 8, 21, 18, 13], '%': [25, 26, 2, 4, 8, 22, 19],
  '!': [4, 4, 4, 4, 4, 0, 4], '?': [14, 17, 1, 6, 4, 0, 4],
  '+': [0, 4, 4, 14, 4, 4, 0], '=': [0, 0, 31, 0, 31, 0, 0],
  '"': [10, 10, 0, 0, 0, 0, 0], '*': [0, 21, 14, 21, 0, 0, 0],
  '[': [14, 8, 8, 8, 8, 8, 14], ']': [14, 2, 2, 2, 2, 2, 14],
  _: [0, 0, 0, 0, 0, 0, 31], $: [4, 15, 20, 14, 5, 30, 4],
};

const CHAR_W = 6; // 5 px glyph + 1 px gap, in font units

function textWidth(text: string, scale: number): number {
  return text.length * CHAR_W * scale - scale;
}

function drawChar(x: number, y: number, ch: string, scale: number, c: RGB): void {
  const glyph = FONT[ch] ?? FONT['?']!;
  for (let r = 0; r < 7; r++) {
    const row = glyph[r]!;
    for (let col = 0; col < 5; col++) {
      if (row & (16 >> col)) rect(x + col * scale, y + r * scale, scale, scale, c);
    }
  }
}

function drawText(x: number, y: number, text: string, scale: number, c: RGB): void {
  let cx = x;
  for (const ch of text.toUpperCase()) {
    drawChar(cx, y, ch, scale, c);
    cx += CHAR_W * scale;
  }
}

function drawTextCentred(cx: number, y: number, text: string, scale: number, c: RGB): void {
  drawText(cx - Math.floor(textWidth(text, scale) / 2), y, text, scale, c);
}

/** Greedy word wrap; returns lines that fit maxWidth px at the given scale. */
function wrap(text: string, maxWidth: number, scale: number): string[] {
  const words = text.toUpperCase().split(' ');
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    const next = cur === '' ? w : `${cur} ${w}`;
    if (textWidth(next, scale) <= maxWidth) cur = next;
    else {
      if (cur !== '') lines.push(cur);
      cur = w;
    }
  }
  if (cur !== '') lines.push(cur);
  return lines;
}

function drawPara(x: number, y: number, text: string, maxWidth: number, scale: number, c: RGB, gap = 3): number {
  const lines = wrap(text, maxWidth, scale);
  lines.forEach((ln, i) => drawText(x, y + i * (7 * scale + gap), ln, scale, c));
  return y + lines.length * (7 * scale + gap);
}

// ---- PNG encoder (stdlib zlib; deterministic) ----
const CRC_TABLE: number[] = (() => {
  const t: number[] = [];
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t.push(c >>> 0);
  }
  return t;
})();

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff]! ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Buffer): Buffer {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, 'ascii');
  data.copy(out, 8);
  out.writeUInt32BE(crc32(Buffer.concat([Buffer.from(type, 'ascii'), data])), 8 + data.length);
  return out;
}

function encodePNG(): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type: truecolour RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0; // filter: none
    raw.set(px.subarray(y * W * 3, (y + 1) * W * 3), y * (1 + W * 3) + 1);
  }
  const idat = deflateSync(raw, { level: 9 });
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', ihdr), chunk('IDAT', idat), chunk('IEND', Buffer.alloc(0))]);
}

// ---- pictograms: small scenes drawn with the primitives above ----
function picBlast(x: number, y: number, w: number, h: number): void {
  rect(x, y, w, h, SKY);
  // school building
  rect(x + 14, y + h - 58, 120, 58, WHITE);
  outline(x + 14, y + h - 58, 120, 58, INK, 2);
  triangle(x + 8, y + h - 58, x + 74, y + h - 86, x + 140, y + h - 58, RED);
  rect(x + 64, y + h - 30, 20, 30, INK);
  rect(x + 26, y + h - 46, 16, 14, BLUE);
  rect(x + 106, y + h - 46, 16, 14, BLUE);
  // explosion starburst above the roof
  const cx = x + w - 80;
  const cy = y + 52;
  circle(cx, cy, 26, ORANGE);
  circle(cx, cy, 16, [245, 196, 66]);
  for (let a = 0; a < 12; a++) {
    const rad = (a * Math.PI) / 6;
    line(cx, cy, Math.round(cx + 46 * Math.cos(rad)), Math.round(cy + 46 * Math.sin(rad)), RED, 4);
  }
  circle(cx, cy, 10, WHITE);
  // smoke puffs
  circle(x + w - 150, y + 26, 12, GREY);
  circle(x + w - 128, y + 18, 9, GREY);
  circle(x + 40, y + 24, 10, GREY);
}

function picDrone(x: number, y: number, w: number, h: number): void {
  rect(x, y, w, h, SKY);
  rect(x, y + h - 26, w, 26, GREEN); // ground
  const cx = x + Math.floor(w / 2);
  const cy = y + Math.floor(h / 2) - 8;
  // rotors
  for (const [rx, ry] of [[-52, -26], [52, -26], [-52, 26], [52, 26]] as const) {
    ring(cx + rx, cy + ry, 16, INK, 3);
    line(cx + rx - 16, cy + ry, cx + rx + 16, cy + ry, INK, 2);
  }
  // arms + body
  line(cx - 52, cy - 26, cx + 52, cy + 26, INK, 4);
  line(cx + 52, cy - 26, cx - 52, cy + 26, INK, 4);
  rect(cx - 26, cy - 12, 52, 24, INK);
  circle(cx, cy, 6, RED);
  // dashed flight path
  for (let i = 0; i < 5; i++) circle(x + 16 + i * 18, y + 16, 2, RED);
}

function picBallot(x: number, y: number, w: number, h: number): void {
  rect(x, y, w, h, LIGHT);
  const cx = x + Math.floor(w / 2);
  // ballot paper going into the box
  rect(cx - 26, y + 8, 52, 36, WHITE);
  outline(cx - 26, y + 8, 52, 36, INK, 2);
  line(cx - 16, y + 24, cx - 6, y + 36, RED, 4);
  line(cx - 6, y + 36, cx + 16, y + 16, RED, 4);
  // box
  rect(cx - 56, y + 48, 112, h - 56, BLUE);
  outline(cx - 56, y + 48, 112, h - 56, INK, 2);
  rect(cx - 30, y + 53, 60, 5, INK);
  drawText(cx - 24, y + 64, 'VOTE', 2, WHITE);
}

function picParliament(x: number, y: number, w: number, h: number): void {
  rect(x, y, w, h, SKY);
  const cx = x + Math.floor(w / 2);
  // pediment + columns
  triangle(cx - 84, y + 46, cx, y + 14, cx + 84, y + 46, RED);
  rect(cx - 84, y + 46, 168, 10, INK);
  for (const off of [-64, -32, 0, 32, 64]) rect(cx + off - 7, y + 56, 14, h - 76, WHITE);
  rect(cx - 92, y + h - 22, 184, 12, INK);
  // flag
  line(cx, y + 14, cx, y - 0 + 2, INK, 2);
  rect(cx + 2, y + 2, 26, 14, BLUE);
}

function picMedic(x: number, y: number, w: number, h: number): void {
  rect(x, y, w, h, LIGHT);
  const cx = x + Math.floor(w / 2);
  const cy = y + Math.floor(h / 2);
  circle(cx, cy, 46, WHITE);
  ring(cx, cy, 46, RED, 3);
  rect(cx - 10, cy - 30, 20, 60, RED);
  rect(cx - 30, cy - 10, 60, 20, RED);
}

function picCourt(x: number, y: number, w: number, h: number): void {
  rect(x, y, w, h, LIGHT);
  const cx = x + Math.floor(w / 2);
  // gavel: head + handle + sounding block
  rect(cx - 62, y + 20, 60, 18, INK);
  line(cx - 8, y + 29, cx + 34, y + 74, INK, 8);
  rect(cx + 10, y + 76, 58, 10, GOLD);
  outline(cx + 10, y + 76, 58, 10, INK, 1);
}

function picRings(x: number, y: number, w: number, h: number): void {
  rect(x, y, w, h, SKY);
  const cy = y + Math.floor(h / 2) + 6;
  ring(x + Math.floor(w / 2) - 30, cy, 34, GOLD, 6);
  ring(x + Math.floor(w / 2) + 30, cy, 34, [212, 175, 55], 6);
}

// ---- page composition: a newspaper front page ----
function storyPanel(
  x: number, y: number, w: number, h: number,
  kicker: string, headline: string, body: string, pic: (x: number, y: number, w: number, hh: number) => void,
): void {
  outline(x, y, w, h, INK, 2);
  rect(x + 2, y + 2, w - 4, 26, INK);
  drawText(x + 10, y + 8, kicker, 2, WHITE);
  const picH = 92;
  pic(x + 10, y + 36, w - 20, picH);
  outline(x + 10, y + 36, w - 20, picH, INK, 1);
  let ty = y + 36 + picH + 12;
  const headLines = wrap(headline, w - 20, 3);
  headLines.forEach((ln, i) => drawText(x + 10, ty + i * (21 + 3), ln, 3, INK));
  ty += headLines.length * 24 + 6;
  drawPara(x + 10, ty, body, w - 20, 2, INK);
}

// Masthead
outline(8, 8, 1008, 1008, INK, 4);
drawTextCentred(512, 28, 'THE WORLD TODAY', 7, INK);
hline(24, 96, 976, INK, 3);
drawTextCentred(512, 108, 'SATURDAY 28 NOVEMBER 2026', 3, RED);
hline(24, 140, 976, INK, 3);

// Lead story: Afghanistan school blast
{
  const x = 24;
  const y = 152;
  const w = 976;
  const h = 230;
  outline(x, y, w, h, INK, 3);
  rect(x + 3, y + 3, w - 6, 30, RED);
  drawText(x + 12, y + 10, 'AFGHANISTAN - DISASTER', 2, WHITE);
  drawText(x + 12, y + 46, 'BLAST BESIDE SCHOOL', 4, INK);
  drawText(x + 12, y + 78, 'KILLS 10, WOUNDS 110', 4, INK);
  drawPara(
    x + 12, y + 122,
    'An explosion at an explosives depot beside a school in Asadabad, Kunar, killed 10 people, most of them students, and wounded about 110 on Saturday morning. Officials blame negligence at the depot.',
    560, 2, INK,
  );
  picBlast(x + 600, y + 46, w - 612, h - 58);
  outline(x + 600, y + 46, w - 612, h - 58, INK, 2);
}

// Middle row: Ukraine, Taiwan, Australia
storyPanel(24, 394, 320, 270, 'UKRAINE - WAR',
  'RUSSIA DOWNS 1,246 DRONES',
  'Record drone haul claimed; nine killed. Kyiv offers Black Sea ceasefire.',
  picDrone);
storyPanel(352, 394, 320, 270, 'TAIWAN - ELECTION',
  'TAIWAN VOTES, CHINA SENDS JETS',
  'KMT holds Taipei and New Taipei; voters also decide on nuclear power.',
  picBallot);
storyPanel(680, 394, 320, 270, 'AUSTRALIA - ELECTION',
  'VICTORIA ENDS 12 YEARS OF LABOR',
  'Coalition wins landslide; Jess Wilson to become premier.',
  picParliament);

// Bottom row: Gaza, Kenya, Myanmar
storyPanel(24, 676, 320, 270, 'GAZA - AID UNDER FIRE',
  'STRIKE KILLS TWO MSF STAFF',
  'Medical charity says 17 of its staff now killed in Gaza.',
  picMedic);
storyPanel(352, 676, 320, 270, 'KENYA - JUSTICE',
  'MACKENZIE GUILTY OVER 123 DEATHS',
  'Followers fasted to death in Shakahola forest, court rules.',
  picCourt);
storyPanel(680, 676, 320, 270, 'MYANMAR - CONFLICT',
  'AIRSTRIKE HITS WEDDING, 20 DEAD',
  'Witnesses say children among the dead at a venue in a conflict zone.',
  picRings);

// Ticker: the rest of the day
hline(24, 958, 976, INK, 3);
drawText(24, 970, 'ALSO TODAY: FALKLANDS OIL BID REJECTED - GERMANY PASSES EUR556BN BUDGET', 2, INK);
drawText(24, 990, 'SPAIN VOTES SUNDAY - EU BUDGET TALKS FAIL - US DISABLES SHIP IN GULF OF OMAN', 2, INK);

// ---- write the file ----
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
mkdirSync(outDir, { recursive: true });
const png = encodePNG();
writeFileSync(join(outDir, 'entry.png'), png);
console.error(`wrote entry.png: ${png.length} bytes, ${W}x${H}`);
