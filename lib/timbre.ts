export type VoiceKind = "chord" | "melody";

/**
 * One shared, mellow mallet voice for the live oscillators and the offline WAV.
 * The fundamental carries the note; small, rapidly decaying upper partials add
 * the strike without the hard edge of a full-strength square or saw wave.
 */
export const VOICE = {
  sampleRate: 44100,
  partials: [1, 0.3, 0.11, 0.045, 0.018, 0.009, 0.004, 0.002],
  attack: 0.012,
  release: 0.16,
  detuneCents: 3.5,
  partialDecay: 0.42,
} as const;

export function createVoiceWave(context: BaseAudioContext, kind: VoiceKind): PeriodicWave {
  const real = new Float32Array(VOICE.partials.length + 1);
  const imag = new Float32Array(VOICE.partials.length + 1);
  const colour = kind === "chord" ? 1 : 0.88;
  VOICE.partials.forEach((level, index) => { imag[index + 1] = level * colour; });
  return context.createPeriodicWave(real, imag, { disableNormalization: false });
}

/** A normalized sample of the same voice used by Synth.noteOn. */
export function voiceSample(midi: number, seconds: number, kind: VoiceKind): number {
  const frequency = 440 * 2 ** ((midi - 69) / 12);
  const attack = Math.min(1, Math.max(0, seconds / VOICE.attack));
  const body = kind === "chord" ? 0.72 : 0.78;
  const sustain = attack * (body + (1 - body) * Math.exp(-seconds * 2.4));
  const colour = kind === "chord" ? 1 : 0.88;
  let sample = 0;
  for (let h = 0; h < VOICE.partials.length; h++) {
    const level = VOICE.partials[h] * colour * Math.exp(-h * seconds / VOICE.partialDecay);
    sample += level * Math.sin(2 * Math.PI * frequency * (h + 1) * seconds);
  }
  // The live voice uses a pair of very slightly detuned oscillators.
  const companion = 0.16 * Math.sin(2 * Math.PI * frequency * 2 ** (VOICE.detuneCents / 1200) * seconds);
  return (sample + companion) * sustain;
}
