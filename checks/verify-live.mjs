// Usage: node checks/verify-live.mjs https://your-preview.example [chromium|webkit]
// Run against a built, deployed site; no network or recorder mocks.
import { chromium, webkit } from 'playwright';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const base = new URL(process.argv[2]).origin;
for (const [name,engine] of Object.entries({chromium,webkit})) {
  if(process.argv[3] && process.argv[3]!==name)continue;
  const browser=await engine.launch();
  try {
    const page=await browser.newPage({acceptDownloads:true});
    await page.goto(base);
    const button=(name)=>page.getByRole('button',{name,exact:true});
    await button('Export take').click();
    await page.getByText(/No take yet\. Record a performance first/).first().waitFor();
    await button('Record').click();
    const stop=page.getByRole('button',{name:/^Stop recording\b/i}); await stop.waitFor();
    await page.keyboard.down('z'); await page.waitForTimeout(260);
    for(const key of ['e','g']){ await page.keyboard.down(key); await page.waitForTimeout(400); await page.keyboard.up(key); await page.waitForTimeout(100); }
    await page.keyboard.up('z'); await page.waitForTimeout(240); await stop.click();
    await page.locator('audio[src^="blob:"]').waitFor(); await button('Export take').click();
    const link=page.getByRole('link',{name:/Download audio/i}).first();
    const mime=await link.evaluate(async a=>(await(await fetch(a.href)).blob()).type);
    const [dl]=await Promise.all([page.waitForEvent('download'),link.click()]);
    const bytes=await readFile(await dl.path());
    const metrics=await page.evaluate(async b64=>{const ctx=new AudioContext();try{const audio=await ctx.decodeAudioData(Uint8Array.from(atob(b64),c=>c.charCodeAt(0)).buffer); const data=audio.getChannelData(0);let sum=0;for(const v of data)sum+=v*v;return {seconds:audio.duration,rms:Math.sqrt(sum/data.length),opus:MediaRecorder.isTypeSupported('audio/webm;codecs=opus')};}finally{await ctx.close();}},bytes.toString('base64'));
    assert(metrics.seconds>1 && metrics.rms>.001); if(metrics.opus){assert(bytes.includes(Buffer.from('OpusHead')));assert.equal(bytes.readUInt32BE(0),0x1a45dfa3);assert.match(dl.suggestedFilename(),/\.webm$/i);}else{assert.match(mime,/^audio\/(?:mp4|ogg|webm)/);assert.match(dl.suggestedFilename(),/\.(m4a|mp4|ogg|webm)$/i);}
    console.log(name,mime,dl.suggestedFilename(),bytes.length,metrics);
  }finally{await browser.close();}
}
