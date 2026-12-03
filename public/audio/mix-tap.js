// Tap the instrument bus, keeping the monitoring path unchanged.
class MixTap extends AudioWorkletProcessor {
  constructor(){ super(); this.block=new Float32Array(4096); this.used=0; this.done=false; this.port.onmessage=()=>{ this.flush(); this.done=true; this.port.postMessage(null); }; }
  flush(){ if(this.used){const out=this.block.slice(0,this.used);this.port.postMessage(out,[out.buffer]);this.used=0;} }
  process(inputs){if(this.done)return false;const ch=inputs[0][0];if(ch){for(const x of ch){this.block[this.used++]=x;if(this.used===this.block.length)this.flush();}}return true;}
}
registerProcessor('instrument-mix',MixTap);
