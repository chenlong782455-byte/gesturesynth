import { deflateSync } from "node:zlib";
import { writeFileSync, existsSync, mkdirSync } from "node:fs";

function crc32(buf) {
  let c = ~0;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  }
  return ~c >>> 0;
}
function chunk(type, data) {
  const t = Buffer.from(type);
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([t, data])));
  return Buffer.concat([len, t, data, crc]);
}
function png(w, h, paint) {
  const raw = Buffer.alloc((w * 4 + 1) * h);
  const px = (x, y, r, g, b, a = 255) => {
    if (x < 0 || y < 0 || x >= w || y >= h) return;
    const i = y * (w * 4 + 1) + 1 + x * 4;
    raw[i] = r; raw[i + 1] = g; raw[i + 2] = b; raw[i + 3] = a;
  };
  const fill = (x0, y0, x1, y1, r, g, b) => {
    for (let y = Math.max(0, y0); y < Math.min(h, y1); y++)
      for (let x = Math.max(0, x0); x < Math.min(w, x1); x++) px(x, y, r, g, b);
  };
  const disc = (cx, cy, rad, r, g, b) => {
    const r2 = rad * rad;
    for (let y = cy - rad; y <= cy + rad; y++)
      for (let x = cx - rad; x <= cx + rad; x++) {
        const dx = x - cx, dy = y - cy;
        if (dx * dx + dy * dy <= r2) px(x, y, r, g, b);
      }
  };
  paint({ w, h, px, fill, disc });
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; ihdr[9] = 6;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw, { level: 6 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}
function dusk(p) {
  for (let y = 0; y < p.h; y++) {
    const t = y / p.h;
    p.fill(0, y, p.w, y + 1, 18 + t * 8, 28 - t * 10, 30 - t * 12);
  }
}
function grain(p, n = 400) {
  for (let i = 0; i < n; i++) p.px((i * 97) % p.w, (i * 53) % p.h, 255, 255, 255, 18);
}
function lamp(p, x, y) {
  p.disc(x, y, 90, 232, 196, 140);
  p.disc(x, y, 28, 255, 230, 180);
}

const scenes = {
  "about-browser-instrument.png": (p) => {
    dusk(p);
    p.fill(0, 560, p.w, p.h, 42, 34, 28);
    lamp(p, 180, 90);
    p.fill(220, 280, 820, 560, 36, 44, 42);
    p.fill(250, 310, 790, 500, 18, 24, 22);
    p.fill(300, 500, 740, 540, 90, 70, 50);
    p.disc(900, 360, 70, 40, 36, 32);
    p.disc(780, 360, 40, 28, 26, 24);
    p.disc(1020, 360, 40, 28, 26, 24);
    grain(p);
  },
  "feedback-notebook.png": (p) => {
    dusk(p);
    p.fill(0, 520, p.w, p.h, 58, 46, 36);
    lamp(p, 900, 70);
    p.fill(260, 240, 860, 700, 236, 226, 208);
    p.fill(280, 260, 300, 680, 160, 70, 56);
    p.fill(340, 320, 760, 336, 90, 80, 70);
    p.fill(340, 380, 700, 396, 90, 80, 70);
    p.fill(340, 440, 640, 456, 90, 80, 70);
    p.fill(820, 180, 980, 220, 196, 140, 70);
    grain(p);
  },
  "contact-letter.png": (p) => {
    dusk(p);
    p.fill(0, 540, p.w, p.h, 50, 42, 34);
    lamp(p, 160, 80);
    p.fill(340, 260, 900, 620, 232, 220, 196);
    p.fill(340, 260, 620, 420, 210, 196, 170);
    p.fill(480, 500, 760, 530, 90, 60, 48);
    p.disc(760, 560, 18, 138, 64, 48);
    grain(p);
  },
  "privacy-on-device.png": (p) => {
    dusk(p);
    p.fill(0, 580, p.w, p.h, 40, 36, 32);
    p.fill(180, 220, 780, 560, 34, 42, 40);
    p.fill(210, 250, 750, 490, 16, 22, 20);
    p.disc(480, 360, 54, 20, 24, 22);
    p.fill(440, 348, 520, 372, 120, 48, 40);
    p.fill(820, 300, 1040, 540, 220, 210, 190);
    grain(p);
  },
  "terms-agreement.png": (p) => {
    p.fill(0, 0, p.w, p.h, 20, 26, 24);
    lamp(p, 200, 100);
    p.fill(280, 160, 860, 760, 230, 224, 210);
    p.fill(300, 180, 340, 740, 140, 56, 44);
    p.fill(400, 240, 780, 260, 80, 72, 64);
    p.fill(400, 300, 740, 318, 80, 72, 64);
    p.fill(400, 360, 700, 378, 80, 72, 64);
    grain(p);
  },
  "refund-receipt.png": (p) => {
    dusk(p);
    p.fill(0, 560, p.w, p.h, 46, 38, 30);
    lamp(p, 860, 80);
    p.fill(360, 180, 780, 700, 244, 236, 220);
    p.fill(400, 230, 740, 250, 90, 80, 70);
    p.fill(400, 290, 700, 306, 90, 80, 70);
    p.fill(400, 340, 620, 356, 90, 80, 70);
    p.fill(400, 480, 560, 520, 138, 64, 48);
    grain(p);
  },
  "wide-key-held.png": (p) => {
    dusk(p);
    p.fill(0, 620, p.w, p.h, 42, 34, 28);
    lamp(p, 180, 80);
    p.fill(280, 430, 700, 580, 216, 196, 164);
    p.fill(740, 450, 830, 580, 239, 230, 212);
    p.disc(470, 390, 90, 196, 160, 120);
    p.disc(790, 400, 36, 196, 160, 120);
    grain(p);
  },
  "camera-on-desk.png": (p) => {
    dusk(p);
    p.fill(0, 600, p.w, p.h, 28, 36, 34);
    lamp(p, 900, 90);
    p.fill(220, 240, 860, 620, 44, 56, 52);
    p.fill(260, 280, 820, 540, 17, 24, 22);
    p.disc(540, 400, 54, 17, 24, 22);
    p.fill(498, 384, 582, 406, 106, 48, 48);
    for (let i = 0; i < 6; i++) p.fill(260 + i * 90, 540, 330 + i * 90, 610, 216, 196, 164);
    grain(p);
  },
};

mkdirSync("public/images", { recursive: true });
for (const [name, paint] of Object.entries(scenes)) {
  const path = `public/images/${name}`;
  writeFileSync(path, png(1184, 768, paint));
  console.log("wrote", path);
}
