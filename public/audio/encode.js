// Runs only for a take the browser could not encode natively.
importScripts('./lame.min.js');
onmessage = ({data:{blocks, rate}}) => {
  const encoder = new lamejs.Mp3Encoder(1, rate, 128), parts = [];
  for (const block of blocks) {
    const samples = Int16Array.from(block, x => Math.round(Math.max(-1, Math.min(1, x)) * (x < 0 ? 32768 : 32767)));
    const part = encoder.encodeBuffer(samples);
    if (part.length) parts.push(new Uint8Array(part));
  }
  parts.push(new Uint8Array(encoder.flush()));
  postMessage(new Blob(parts, {type:'audio/mpeg'}));
};
