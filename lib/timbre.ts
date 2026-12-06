export type VoiceKind = "chord" | "melody";

// A rounded, sustained chord bed leaves the upper register to the lead.
// Unlike a doubled detuned saw, these voices retain a steady, clear pitch.
export const VOICE = { sampleRate: 48000, attack: 0.025, release: 0.09 } as const;
export function createVoiceWave(context: BaseAudioContext, kind: VoiceKind): PeriodicWave {
  const partials = kind === "chord" ? [0,1,.12,.055,.018] : [0,1,.36,.19,.095,.044,.026,.012];
  return context.createPeriodicWave(new Float32Array(partials.length), Float32Array.from(partials));
}
export type PcmTake = { samples: Float32Array; sampleRate: number };

/** Encode the actual captured live output as 48 kHz, signed 16-bit mono PCM. */
export function encodePcmWav(take: PcmTake): Blob {
  const length = Math.max(1, Math.ceil(take.samples.length * VOICE.sampleRate / take.sampleRate));
  const dataSize = length * 2;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);
  const text = (offset: number, value: string) => {
    for (let i = 0; i < value.length; i += 1) view.setUint8(offset + i, value.charCodeAt(i));
  };
  text(0, "RIFF");
  view.setUint32(4, 36 + dataSize, true);
  text(8, "WAVE");
  text(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, VOICE.sampleRate, true);
  view.setUint32(28, VOICE.sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  text(36, "data");
  view.setUint32(40, dataSize, true);
  for (let i = 0; i < length; i += 1) {
    const position = i * take.sampleRate / VOICE.sampleRate;
    const left = Math.min(take.samples.length - 1, Math.floor(position));
    const right = Math.min(take.samples.length - 1, left + 1);
    const mix = position - Math.floor(position);
    const sample = take.samples[left] * (1 - mix) + take.samples[right] * mix;
    const clamped = Math.max(-1, Math.min(1, sample));
    view.setInt16(44 + i * 2, clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff, true);
  }
  return new Blob([buffer], { type: "audio/wav" });
}

export type PlayedNote = { voice: VoiceKind; midi: number; on: number; off: number };

/** Render played notes offline with the same partial series and envelope as
 * the on-page voices. Pure JS, no AudioContext: a take whose live capture
 * produced no bytes (a device whose audio graph never runs) can still be
 * exported from the notes the visitor actually played, inside the Export
 * click's own gesture. */
export function renderNotesPcm(notes: PlayedNote[], sampleRate: number): Float32Array {
  const played = notes.filter(n => n.off > n.on);
  const end = played.reduce((m, n) => Math.max(m, n.off), 0);
  const seconds = Math.max(end + VOICE.release + 0.25, 1.25);
  const out = new Float32Array(Math.ceil(seconds * sampleRate));
  for (const note of played) {
    const partials = note.voice === "chord" ? [0, 1, .12, .055, .018] : [0, 1, .36, .19, .095, .044, .026, .012];
    const detunes = note.voice === "chord" ? [-3, 3] : [0];
    const peak = note.voice === "chord" ? 0.115 : 0.24;
    const start = Math.max(0, Math.floor(note.on * sampleRate));
    const stop = Math.min(out.length, Math.ceil(Math.max(note.off, note.on + 0.06) * sampleRate));
    const attack = Math.max(1, Math.floor((note.voice === "chord" ? VOICE.attack : 0.009) * sampleRate));
    const tau = 0.16 * sampleRate;
    const release = Math.max(1, Math.ceil(VOICE.release * sampleRate));
    const tail = Math.min(out.length, stop + release);
    for (const cents of detunes) {
      const base = 440 * Math.pow(2, (note.midi - 69) / 12) * Math.pow(2, cents / 1200);
      for (let h = 1; h < partials.length; h += 1) {
        const amp = partials[h] * peak / detunes.length;
        const step = 2 * Math.PI * base * h / sampleRate;
        let phase = h * 1.7;
        for (let i = start; i < tail; i += 1) {
          const t = i - start;
          const env = i >= stop
            ? Math.max(0, 1 - (i - stop) / release)
            : t < attack ? t / attack : 0.65 + 0.35 * Math.exp(-(t - attack) / tau);
          out[i] += Math.sin(phase) * amp * env;
          phase += step;
        }
      }
    }
  }
  for (let i = 0; i < out.length; i += 1) out[i] = Math.max(-0.95, Math.min(0.95, out[i]));
  return out;
}
