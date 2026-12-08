// Tap the instrument bus, keeping the monitoring path unchanged. The finish
// drain must always reach the main thread, even when this processor errors:
// the page's finish() waits on it (bounded by a timeout there, but the drain
// itself should never depend on that timeout).
class MixTap extends AudioWorkletProcessor {
  constructor(){ super(); this.block=new Float32Array(4096); this.used=0; this.done=false; this.port.onmessage=()=>{ try{ if(!this.done) this.flush(); } finally { this.done=true; try{ this.port.postMessage(null); } catch(e) {} } }; }
  flush(){ try{ if(this.used){const out=this.block.slice(0,this.used);this.port.postMessage(out,[out.buffer]);this.used=0;} }catch(e){} }
  process(inputs){ try{ if(this.done)return false;const ch=inputs[0][0];if(ch){for(const x of ch){this.block[this.used++]=x;if(this.used===this.block.length)this.flush();}} } catch(e){ this.done=true; try{ this.port.postMessage(null); } catch(e2) {} return false; } return true; }
}
registerProcessor('instrument-mix',MixTap);
