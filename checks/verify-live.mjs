// Usage: node checks/verify-live.mjs https://your-preview.example [chromium|webkit]
// The real journey on the built, deployed site — no network, recorder or audio
// mocks. Fresh "Export take" must ask for a take; Record, hold the chord key
// while two melody keys play, stop; the FIRST "Export take" press after the
// stop must save a real, audible audio file inside that press, and the same
// take must save again once the player appears, then play. Runs both engines
// unless SHIPSITE_BROWSER / BROWSER_ENGINE / BROWSER / argv[3] picks one.
import { chromium, webkit } from 'playwright';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const selected = process.env.SHIPSITE_BROWSER || process.env.BROWSER_ENGINE || process.env.BROWSER || process.argv[3];
const results = [];
const emit = (line) => console.log('VERIFY_LIVE ' + JSON.stringify(line));
try {
  const raw = process.argv[2] || process.env.SHIPSITE_BASE_URL || process.env.BASE_URL || process.env.PREVIEW_URL;
  if (!raw) throw new Error('No preview URL given: pass it as argv[2] or set SHIPSITE_BASE_URL');
  const base = new URL(raw).origin;
  for (const [name, engine] of Object.entries({ chromium, webkit })) {
    if (selected && selected !== name) continue;
    const browser = await engine.launch();
    try {
      const page = await browser.newPage({ acceptDownloads: true });
      await page.goto(base, { waitUntil: 'load', timeout: 30000 });
      const button = (n) => page.getByRole('button', { name: n, exact: true });
      // Fresh press: no take yet, so the page must ask for one, not download.
      await button('Export take').click();
      await page.getByText(/No take yet\. Record a performance first/).first().waitFor({ timeout: 15000 });
      await button('Record').click();
      const stop = page.getByRole('button', { name: /^Stop recording\b/i });
      await stop.waitFor({ timeout: 20000 });
      await page.keyboard.down('z'); await page.waitForTimeout(260);
      for (const key of ['e', 'g']) { await page.keyboard.down(key); await page.waitForTimeout(400); await page.keyboard.up(key); await page.waitForTimeout(100); }
      await page.keyboard.up('z'); await page.waitForTimeout(240);
      await stop.click();
      // First press, with no waiting for the player: the file must save here.
      const first = await exportAndMeasure(page, 'first-press-after-stop');
      assert(first.seconds > 1 && first.rms > 0.001, 'first press not audible: ' + JSON.stringify(first));
      // Once the player appears the same take still saves, and it plays.
      await page.locator('audio[src^="blob:"]').waitFor({ timeout: 20000 });
      const second = await exportAndMeasure(page, 'after-player');
      assert(second.seconds > 1 && second.rms > 0.001, 'second press not audible: ' + JSON.stringify(second));
      const audio = page.locator('audio');
      await audio.evaluate((el) => el.play());
      await page.waitForFunction(() => { const a = document.querySelector('audio'); return Boolean(a && a.currentTime > 0.15); }, null, { timeout: 15000 });
      await audio.evaluate((el) => el.pause());
      results.push({ browser: name, first, second });
    } finally { await browser.close(); }
  }
  assert(results.length > 0, 'No browser measured');
  emit({ pass: true, results });
} catch (error) {
  emit({ pass: false, error: String(error && error.message || error), results });
  process.exitCode = 1;
}

async function exportAndMeasure(page, label) {
  const [dl] = await Promise.all([
    page.waitForEvent('download', { timeout: 60000 }),
    page.getByRole('button', { name: 'Export take', exact: true }).click(),
  ]);
  const filename = dl.suggestedFilename();
  const bytes = await readFile(await dl.path());
  const isMp3 = (bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0) || bytes.subarray(0, 3).toString('ascii') === 'ID3';
  const isWebm = bytes.length > 4 && bytes.readUInt32BE(0) === 0x1a45dfa3;
  const metrics = await page.evaluate(async (b64) => {
    const ctx = new AudioContext();
    try {
      const audio = await ctx.decodeAudioData(Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)).buffer);
      const data = audio.getChannelData(0);
      let sum = 0;
      for (const v of data) sum += v * v;
      return { seconds: audio.duration, rms: Math.sqrt(sum / data.length) };
    } finally { try { await ctx.close(); } catch {} }
  }, bytes.toString('base64'));
  if (isMp3) assert.match(filename, /\.mp3$/i, label + ': mp3 bytes need an .mp3 name, got ' + filename);
  else if (isWebm) { assert.match(filename, /\.webm$/i, label + ': webm bytes need a .webm name, got ' + filename); assert(bytes.includes(Buffer.from('OpusHead')), label + ': webm without an opus track'); }
  else throw new Error(label + ': neither mp3 nor webm/opus bytes (' + filename + ', ' + bytes.length + 'B)');
  return { label, filename, bytes: bytes.length, ...metrics };
}
