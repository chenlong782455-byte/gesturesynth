import { writeFileSync } from "node:fs";
import sharp from "sharp";

const W = 1184;
const H = 864;

function svg(body) {
  return Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${body}</svg>`,
  );
}

async function save(name, body) {
  const path = `public/images/${name}`;
  const png = await sharp(svg(body)).png().toBuffer();
  writeFileSync(path, png);
  console.log("wrote", path, png.length);
}

const dusk = `
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#1a2428"/>
      <stop offset="0.45" stop-color="#2a3330"/>
      <stop offset="1" stop-color="#0c1012"/>
    </linearGradient>
    <radialGradient id="lamp" cx="50%" cy="40%" r="50%">
      <stop offset="0" stop-color="#e8c48c" stop-opacity="0.45"/>
      <stop offset="1" stop-color="#e8c48c" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#sky)"/>
`;

await save("wide-key-held.png", `
  ${dusk}
  <rect x="0" y="560" width="${W}" height="304" fill="#1c2422"/>
  <rect x="180" y="250" width="820" height="220" rx="8" fill="#d8c4a4"/>
  ${Array.from({ length: 12 }, (_, i) => `<rect x="${200 + i * 66}" y="270" width="48" height="180" fill="#f4efe6"/>`).join("")}
  <ellipse cx="640" cy="430" rx="90" ry="36" fill="#c4a48a"/>
  <circle cx="900" cy="180" r="180" fill="url(#lamp)"/>
`);

await save("phone-thumb-chord.png", `
  ${dusk}
  <rect x="420" y="80" width="340" height="700" rx="36" fill="#1a1e1c"/>
  <rect x="444" y="130" width="292" height="520" fill="#8aa0a6"/>
  ${Array.from({ length: 5 }, (_, i) => `<rect x="${470 + i * 50}" y="360" width="36" height="140" fill="#f4efe6"/>`).join("")}
  <ellipse cx="590" cy="520" rx="28" ry="18" fill="#c4a48a"/>
`);

await save("two-hands-jobs.png", `
  ${dusk}
  <rect x="0" y="520" width="${W}" height="344" fill="#242018"/>
  <rect x="160" y="300" width="860" height="160" rx="6" fill="#d8c4a4"/>
  ${Array.from({ length: 14 }, (_, i) => `<rect x="${180 + i * 58}" y="318" width="42" height="128" fill="${i % 2 ? "#2a2420" : "#f4efe6"}"/>`).join("")}
  <ellipse cx="420" cy="470" rx="70" ry="28" fill="#c4a48a"/>
  <ellipse cx="760" cy="470" rx="70" ry="28" fill="#b8957c"/>
`);

await save("camera-stays.png", `
  ${dusk}
  <rect x="80" y="90" width="420" height="280" fill="#1c2624"/>
  <rect x="100" y="110" width="380" height="200" fill="#8aa0a6"/>
  <rect x="360" y="388" width="460" height="280" fill="#161c1c"/>
  <rect x="390" y="410" width="400" height="230" fill="#0e1414"/>
  <circle cx="592" cy="398" r="6" fill="#e8c48c"/>
  <ellipse cx="470" cy="560" rx="46" ry="62" fill="#c4a48a"/>
  <ellipse cx="760" cy="590" rx="40" ry="50" fill="#b8957c"/>
  <circle cx="760" cy="300" r="160" fill="url(#lamp)"/>
`);

await save("camera-on-desk.png", `
  ${dusk}
  <rect x="0" y="600" width="${W}" height="264" fill="#1c2422"/>
  <rect x="220" y="240" width="640" height="380" rx="12" fill="#2c3834"/>
  <circle cx="540" cy="400" r="54" fill="#111816"/>
  <rect x="498" y="384" width="84" height="22" fill="#6a3030"/>
  ${Array.from({ length: 6 }, (_, i) => `<rect x="${260 + i * 90}" y="520" width="70" height="70" fill="#d8c4a4"/>`).join("")}
  <circle cx="900" cy="160" r="140" fill="url(#lamp)"/>
`);

await save("about-browser-instrument.png", `
  ${dusk}
  <rect x="140" y="140" width="900" height="560" rx="16" fill="#121816"/>
  <rect x="180" y="190" width="820" height="420" fill="#1e2826"/>
  ${Array.from({ length: 10 }, (_, i) => `<rect x="${210 + i * 76}" y="250" width="52" height="280" fill="#f4efe6"/>`).join("")}
  <rect x="180" y="640" width="200" height="28" rx="6" fill="#e8c48c"/>
`);

await save("contact-letter.png", `
  <rect width="${W}" height="${H}" fill="#d7ddd4"/>
  <rect x="280" y="140" width="620" height="560" fill="#f4efe6"/>
  <rect x="330" y="210" width="420" height="14" fill="#c4b8a4"/>
  <rect x="330" y="250" width="360" height="14" fill="#c4b8a4"/>
  <rect x="330" y="290" width="390" height="14" fill="#c4b8a4"/>
  <rect x="330" y="360" width="180" height="80" fill="#1c2422"/>
`);

await save("feedback-notebook.png", `
  <rect width="${W}" height="${H}" fill="#2a3330"/>
  <rect x="260" y="120" width="680" height="620" fill="#e8dcc8"/>
  <rect x="260" y="120" width="28" height="620" fill="#8a4030"/>
  ${Array.from({ length: 8 }, (_, i) => `<rect x="340" y="${180 + i * 60}" width="520" height="8" fill="#c4b49a"/>`).join("")}
`);

await save("pricing-listenback.png", `
  ${dusk}
  <rect x="0" y="560" width="${W}" height="304" fill="#1a1814"/>
  <ellipse cx="420" cy="420" rx="90" ry="110" fill="#2a2420"/>
  <circle cx="420" cy="300" r="48" fill="#c4a48a"/>
  <rect x="560" y="340" width="360" height="160" rx="8" fill="#161c1c"/>
  ${Array.from({ length: 6 }, (_, i) => `<rect x="${590 + i * 50}" y="370" width="32" height="100" fill="#f4efe6"/>`).join("")}
  <circle cx="320" cy="250" r="70" fill="#1c2422"/>
`);

await save("privacy-on-device.png", `
  ${dusk}
  <rect x="300" y="160" width="580" height="500" rx="18" fill="#121816"/>
  <rect x="340" y="220" width="500" height="300" fill="#1e2826"/>
  <circle cx="590" cy="370" r="46" fill="#e8c48c"/>
  <rect x="560" y="350" width="60" height="40" fill="#1a2428"/>
`);

await save("terms-agreement.png", `
  <rect width="${W}" height="${H}" fill="#1a2428"/>
  <rect x="250" y="100" width="680" height="660" fill="#f4efe6"/>
  ${Array.from({ length: 10 }, (_, i) => `<rect x="310" y="${160 + i * 52}" width="${420 - (i % 3) * 40}" height="12" fill="#c4b8a4"/>`).join("")}
  <rect x="310" y="680" width="160" height="36" rx="6" fill="#1c2422"/>
`);

await save("refund-receipt.png", `
  <rect width="${W}" height="${H}" fill="#d8c4a4"/>
  <rect x="360" y="80" width="460" height="700" fill="#f7f1e6"/>
  <rect x="400" y="140" width="380" height="18" fill="#1c2422"/>
  ${Array.from({ length: 7 }, (_, i) => `<rect x="400" y="${220 + i * 60}" width="300" height="10" fill="#c4b8a4"/>`).join("")}
  <rect x="400" y="680" width="180" height="40" fill="#6a3030"/>
`);

console.log("done");
