import { writeFileSync } from "node:fs";
import { createCanvas } from "@napi-rs/canvas";
import { spawnSync } from "node:child_process";
import { writeFileSync } from "node:fs";

function canvas(w, h) {
  const c = createCanvas(w, h);
  return { c, g: c.getContext("2d") };
}
function save(c, path) {
  writeFileSync(path, c.toBuffer("image/png"));
  console.log("wrote", path);
}
function duskSky(g, w, h) {
  const sky = g.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, "#1a2428");
  sky.addColorStop(0.45, "#2a3330");
  sky.addColorStop(1, "#0c1012");
  g.fillStyle = sky;
  g.fillRect(0, 0, w, h);
}
function grain(g, w, h, n = 700) {
  for (let i = 0; i < n; i++) {
    g.fillStyle = `rgba(255,255,255,${0.012 + (i % 5) * 0.003})`;
    g.fillRect((i * 97) % w, (i * 53) % h, 2, 1);
  }
}
function lamp(g, x, y) {
  const glow = g.createRadialGradient(x, y, 4, x, y, 220);
  glow.addColorStop(0, "rgba(232,196,140,0.5)");
  glow.addColorStop(1, "rgba(232,196,140,0)");
  g.fillStyle = glow;
  g.beginPath();
  g.arc(x, y, 220, 0, Math.PI * 2);
  g.fill();
}

{
  const { c, g } = canvas(1184, 864);
  duskSky(g, 1184, 864);
  g.fillStyle = "#1c2624";
  g.fillRect(80, 90, 420, 280);
  g.fillStyle = "#8aa0a6";
  g.fillRect(100, 110, 380, 200);
  g.fillStyle = "#161c1c";
  g.fillRect(360, 388, 460, 280);
  g.fillStyle = "#0e1414";
  g.fillRect(390, 410, 400, 230);
  g.fillStyle = "#e8c48c";
  g.beginPath();
  g.arc(592, 398, 5, 0, Math.PI * 2);
  g.fill();
  lamp(g, 760, 300);
  g.fillStyle = "#c4a48a";
  g.beginPath();
  g.ellipse(470, 560, 46, 62, -0.3, 0, Math.PI * 2);
  g.fill();
  for (let i = 0; i < 4; i++) {
    g.beginPath();
    g.roundRect(430 + i * 18, 470, 12, 70, 6);
    g.fill();
  }
  g.fillStyle = "#b8957c";
  g.beginPath();
  g.ellipse(760, 590, 40, 50, 0.4, 0, Math.PI * 2);
  g.fill();
  grain(g, 1184, 864);
  save(c, "public/images/camera-stays.png");
}

{
  const { c, g } = canvas(1184, 864);
  const bg = g.createLinearGradient(0, 0, 0, 864);
  bg.addColorStop(0, "#d7ddd4");
  bg.addColorStop(1, "#8f978c");
  g.fillStyle = bg;
  g.fillRect(0, 0, 1184, 864);
  g.fillStyle = "#1a1e1c";
  g.beginPath();
  g.roundRect(340, 70, 500, 720, 36);
  g.fill();
  g.fillStyle = "#101412";
  g.beginPath();
  g.roundRect(362, 100, 456, 660, 18);
  g.fill();
  ["#e8c48c", "#d8b48a", "#c9a07a", "#e0c4a0"].forEach((color, i) => {
    g.fillStyle = color;
    g.beginPath();
    g.roundRect(390, 150 + i * 150, 400, 120, 16);
    g.fill();
  });
  g.fillStyle = "#c9a88e";
  g.beginPath();
  g.ellipse(620, 430, 70, 48, 0.6, 0, Math.PI * 2);
  g.fill();
  grain(g, 1184, 864, 400);
  save(c, "public/images/wide-key-held.png");
}

{
  const { c, g } = canvas(1184, 864);
  const dusk = g.createLinearGradient(0, 0, 1184, 864);
  dusk.addColorStop(0, "#3a2a22");
  dusk.addColorStop(0.4, "#1a2420");
  dusk.addColorStop(1, "#0c1012");
  g.fillStyle = dusk;
  g.fillRect(0, 0, 1184, 864);
  g.fillStyle = "#2a221c";
  g.fillRect(0, 640, 1184, 224);
  lamp(g, 160, 70);
  g.fillStyle = "#d8c4a4";
  g.beginPath();
  g.roundRect(240, 460, 480, 160, 18);
  g.fill();
  g.fillStyle = "#efe6d4";
  g.beginPath();
  g.roundRect(780, 470, 80, 150, 10);
  g.fill();
  g.fillStyle = "#c4a078";
  g.beginPath();
  g.ellipse(430, 400, 180, 64, -0.15, 0, Math.PI * 2);
  g.fill();
  g.beginPath();
  g.ellipse(820, 410, 40, 24, 0.4, 0, Math.PI * 2);
  g.fill();
  grain(g, 1184, 864);
  save(c, "public/images/camera-stays.png");
}

{
  const { c, g } = canvas(1184, 864);
  duskSky(g, 1184, 864);
  g.fillStyle = "#1e2826";
  g.fillRect(0, 620, 1184, 244);
  lamp(g, 900, 180);
  g.fillStyle = "#2a3330";
  g.beginPath();
  g.roundRect(280, 160, 620, 400, 12);
  g.fill();
  g.fillStyle = "#0e1616";
  g.fillRect(300, 180, 580, 340);
  g.fillStyle = "#24302e";
  g.fillRect(300, 180, 580, 36);
  for (let i = 0; i < 7; i++) {
    g.fillStyle = i % 2 ? "#e8c48c" : "#d7ddd4";
    g.beginPath();
    g.roundRect(330 + i * 74, 280, 64, 180, 8);
    g.fill();
  }
  g.fillStyle = "#3a4440";
  g.fillRect(250, 560, 680, 16);
  grain(g, 1184, 864);
  save(c, "public/images/about-browser-instrument.png");
}

{
  const { c, g } = canvas(1184, 864);
  g.fillStyle = "#1a201e";
  g.fillRect(0, 0, 1184, 864);
  lamp(g, 280, 160);
  g.fillStyle = "#d7ddd4";
  g.beginPath();
  g.roundRect(180, 160, 420, 520, 8);
  g.fill();
  g.strokeStyle = "#6d806c";
  g.lineWidth = 2;
  for (let i = 0; i < 8; i++) {
    g.beginPath();
    g.moveTo(220, 230 + i * 48);
    g.bezierCurveTo(300, 220 + i * 48, 400, 250 + i * 48, 540, 228 + i * 48);
    g.stroke();
  }
  g.fillStyle = "#2a3330";
  g.fillRect(680, 420, 340, 140);
  for (let i = 0; i < 8; i++) {
    g.fillStyle = "#efe8dc";
    g.fillRect(696 + i * 38, 436, 30, 100);
  }
  grain(g, 1184, 864);
  save(c, "public/images/feedback-notebook.png");
}

{
  const { c, g } = canvas(1184, 864);
  duskSky(g, 1184, 864);
  g.fillStyle = "#24302c";
  g.fillRect(0, 520, 1184, 344);
  lamp(g, 860, 200);
  g.fillStyle = "#e8dcc8";
  g.beginPath();
  g.moveTo(300, 280);
  g.lineTo(860, 280);
  g.lineTo(860, 620);
  g.lineTo(300, 620);
  g.closePath();
  g.fill();
  g.strokeStyle = "#c4a88a";
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(300, 280);
  g.lineTo(580, 460);
  g.lineTo(860, 280);
  g.stroke();
  grain(g, 1184, 864);
  save(c, "public/images/contact-letter.png");
}

{
  const { c, g } = canvas(1184, 864);
  g.fillStyle = "#161c1a";
  g.fillRect(0, 0, 1184, 864);
  lamp(g, 700, 140);
  g.fillStyle = "#3a2e24";
  g.beginPath();
  g.roundRect(220, 240, 360, 420, 6);
  g.fill();
  g.fillStyle = "#efe6d4";
  g.beginPath();
  g.roundRect(640, 180, 280, 460, 4);
  g.fill();
  g.fillStyle = "#b7a88e";
  for (let i = 0; i < 9; i++) g.fillRect(670, 230 + i * 40, 200, 6);
  grain(g, 1184, 864);
  save(c, "public/images/refund-receipt.png");
}

{
  const { c, g } = canvas(1184, 864);
  duskSky(g, 1184, 864);
  g.fillStyle = "#1e2824";
  g.fillRect(0, 560, 1184, 304);
  g.fillStyle = "#2c3834";
  g.beginPath();
  g.roundRect(300, 200, 520, 360, 10);
  g.fill();
  g.fillStyle = "#111816";
  g.beginPath();
  g.arc(560, 360, 70, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = "#8a4030";
  g.fillRect(500, 330, 120, 28);
  grain(g, 1184, 864);
  save(c, "public/images/privacy-on-device.png");
}

{
  const { c, g } = canvas(1184, 864);
  g.fillStyle = "#141a18";
  g.fillRect(0, 0, 1184, 864);
  lamp(g, 240, 120);
  for (let i = 0; i < 5; i++) {
    g.save();
    g.translate(260 + i * 28, 180 + i * 8);
    g.rotate(-0.04 + i * 0.01);
    g.fillStyle = i === 4 ? "#efe8dc" : "#c9d0c4";
    g.fillRect(0, 0, 520, 640);
    g.restore();
  }
  g.fillStyle = "#8a4030";
  g.fillRect(300, 200, 18, 600);
  grain(g, 1184, 864);
  save(c, "public/images/terms-agreement.png");
}

{
  const { c, g } = canvas(1184, 864);
  duskSky(g, 1184, 864);
  g.fillStyle = "#2a221c";
  g.fillRect(0, 620, 1184, 244);
  lamp(g, 180, 80);
  // Wide key held by a palm, narrow key beside it.
  g.fillStyle = "#d8c4a4";
  g.beginPath();
  g.roundRect(280, 430, 420, 150, 16);
  g.fill();
  g.fillStyle = "#efe6d4";
  g.beginPath();
  g.roundRect(740, 450, 90, 130, 10);
  g.fill();
  g.fillStyle = "#c4a078";
  g.beginPath();
  g.ellipse(470, 390, 160, 70, -0.2, 0, Math.PI * 2);
  g.fill();
  g.beginPath();
  g.ellipse(790, 400, 46, 28, 0.3, 0, Math.PI * 2);
  g.fill();
  grain(g, 1184, 864);
  save(c, "public/images/wide-key-held.png");
}

{
  const { c, g } = canvas(1184, 864);
  duskSky(g, 1184, 864);
  g.fillStyle = "#1c2422";
  g.fillRect(0, 600, 1184, 264);
  lamp(g, 900, 90);
  g.fillStyle = "#2c3834";
  g.beginPath();
  g.roundRect(220, 240, 640, 380, 12);
  g.fill();
  g.fillStyle = "#111816";
  g.beginPath();
  g.arc(540, 400, 54, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = "#6a3030";
  g.fillRect(498, 384, 84, 22);
  g.fillStyle = "#d8c4a4";
  for (let i = 0; i < 6; i++) g.fillRect(260 + i * 90, 520, 70, 70);
  grain(g, 1184, 864);
  save(c, "public/images/camera-on-desk.png");
}
const fallback = spawnSync(process.execPath, ["scripts/write-missing-scenes.mjs"], { stdio: "inherit" });
if (fallback.status) process.exit(fallback.status);
console.log("done");
