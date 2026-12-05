// Capture the master bus, never a microphone. PCM is bounded by the transport's
// time limit. Keep it alongside native capture so a late encoder failure does
// not discard the beginning of a performance. Browsers with neither
// AudioWorklet nor MediaRecorder (Playwright/Safari WebKit) fall back to a
// ScriptProcessorNode tap with the same contract, so a take can still be
// recorded there and encoded by /audio/encode.js.
export async function startCapture(ctx: AudioContext, master: GainNode, studio: boolean) {
  const blocks: Float32Array<ArrayBuffer>[] = [];
  let tap: AudioWorkletNode | undefined;
  let sp: ScriptProcessorNode | undefined;
  let capturing = true;
  let drained!: () => void;
  const flushed = new Promise<void>(resolve => { drained = resolve; });
  try {
    await ctx.audioWorklet.addModule('/audio/mix-tap.js');
    tap = new AudioWorkletNode(ctx, 'instrument-mix', {channelCount:1, channelCountMode:'explicit', outputChannelCount:[1]});
    tap.port.onmessage = ({data}) => data === null ? drained() : blocks.push(data);
    master.connect(tap); tap.connect(ctx.destination); // processor outputs zero
  } catch {
    try {
      sp = ctx.createScriptProcessor(4096, 1, 1);
      sp.onaudioprocess = ({inputBuffer}) => {
        if (!capturing) return;
        blocks.push(new Float32Array(inputBuffer.getChannelData(0)));
      };
      master.connect(sp); sp.connect(ctx.destination); // output buffer stays silent
    } catch (err) { if (studio) throw err; }
  }
  const parts: Blob[] = [];
  let dest: MediaStreamAudioDestinationNode | undefined;
  let native: MediaRecorder | undefined;
  let nativeDone!: () => void, nativeError = false;
  const closed = new Promise<void>(resolve => { nativeDone = resolve; });
  try {
    dest = ctx.createMediaStreamDestination(); master.connect(dest);
    const mimeType = typeof MediaRecorder === 'undefined' ? undefined : ['audio/webm;codecs=opus','audio/mp4;codecs=mp4a.40.2','audio/mp4'].find(t => MediaRecorder.isTypeSupported(t));
    native = new MediaRecorder(dest.stream, mimeType ? {mimeType} : undefined);
    native.ondataavailable = e => { if(e.data.size) parts.push(e.data); };
    native.onerror = () => { nativeError = true; nativeDone(); };
    native.onstop = nativeDone;
    native.start(250);
  } catch(err) { native = undefined; nativeDone(); if(!tap && !sp){if(dest){master.disconnect(dest);dest.stream.getTracks().forEach(t=>t.stop());}throw err;} }
  return {
    // Chunks the native recorder has already written: a valid, growing webm
    // the Export button can save inside its own click gesture before finish()
    // assembles the full take. A header-only stub stays null so the PCM path
    // below decides.
    snapshot: () => {
      if (!parts.length) return null;
      const total = parts.reduce((n, b) => n + b.size, 0);
      return total > 2048 ? new Blob(parts, {type: parts[0].type || native?.mimeType || 'audio/webm'}) : null;
    },
    // PCM the tap holds, for engines with no MediaRecorder (Playwright WebKit):
    // Export encodes it synchronously on the main thread to save in-gesture.
    samples: () => blocks,
    rate: ctx.sampleRate,
    finish: async () => {
    capturing = false;
    if (sp) drained();
    try {
      if (tap) tap.port.postMessage('finish');
      if (native && native.state !== 'inactive') native.stop();
      await Promise.all([closed, tap || sp ? flushed : Promise.resolve()]);
    } finally {
      if(tap){master.disconnect(tap);tap.disconnect();tap.port.close();}
      if(sp){master.disconnect(sp);sp.disconnect();sp.onaudioprocess=null;}
      if(dest){master.disconnect(dest);dest.stream.getTracks().forEach(t=>t.stop());}
    }
    const samples = studio ? joinBlocks(blocks) : null;
    const recorded = parts.length ? new Blob(parts,{type:parts[0].type || native?.mimeType}) : null;
    // A recorder that captured no frames still emits a header-only stub of a
    // few hundred bytes. The PCM tap holds the real performance, so hand that
    // to the encoder instead of saving an unplayable take.
    if (!nativeError && recorded && recorded.size > 2048) return {blob:recorded,samples};
    if (!blocks.length) throw new Error('No recorded frames');
    const worker = new Worker('/audio/encode.js');
    try {
      const blob = await new Promise<Blob>((resolve,reject)=>{
        worker.onmessage = e=>resolve(e.data); worker.onerror = reject;
        // Structured clone, never a transfer: the Export press reads these same
        // blocks synchronously to save inside its own gesture.
        worker.postMessage({blocks,rate:ctx.sampleRate});
      });
      return {blob,samples};
    } finally {worker.terminate();}
    },
  };
}
function joinBlocks(blocks: Float32Array[]) {
  const samples = new Float32Array(blocks.reduce((n,b)=>n+b.length,0)); let offset=0;
  for(const block of blocks){samples.set(block,offset);offset+=block.length;}
  return samples;
}
