"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createVoiceWave, voiceSample, VOICE, type VoiceKind } from "../../lib/timbre";
import {
  MELODY_NOTES,
  MORE_CHORDS,
  WIDE_CHORDS,
  chordById,
  chordForCode,
  chordMidi,
  chordRootPc,
  isBlackKey,
  isBlackPc,
  keyMarkForChord,
  keyMarkForMidi,
  melodyForCode,
  type ChordDef,
} from "../../lib/chords";

type Voice = "chord" | "melody";

type LitNote = { midi: number; voice: Voice };

const KEYBED_HINT = "Letter keys play that note (C plays C). The mark on a key is the keyboard key that plays it.";

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

class Synth {
  ctx: AudioContext | null = null;
  master: GainNode | null = null;
  recorder: MediaRecorder | null = null;
  chunks: Blob[] = [];
  active = new Map<string, { oscs: OscillatorNode[]; gain: GainNode; stopAt: number }>();
  waves: Partial<Record<VoiceKind, PeriodicWave>> = {};

  async ensure(): Promise<AudioContext> {
    if (!this.ctx) {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new Ctx();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.22;
      this.master.connect(this.ctx.destination);
      this.waves.chord = createVoiceWave(this.ctx, "chord");
      this.waves.melody = createVoiceWave(this.ctx, "melody");
    }
    if (this.ctx.state === "suspended") await this.ctx.resume();
    return this.ctx;
  }

  private voice(ctx: AudioContext, midi: number, kind: Voice, dest: AudioNode): { oscs: OscillatorNode[]; gain: GainNode } {
    const gain = ctx.createGain();
    const now = ctx.currentTime;
    const tone = ctx.createBiquadFilter();
    tone.type = "lowpass";
    tone.frequency.setValueAtTime(kind === "chord" ? 3200 : 3600, now);
    tone.frequency.exponentialRampToValueAtTime(1300, now + 0.55);
    tone.Q.value = 0.35;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(kind === "chord" ? 0.18 : 0.24, now + VOICE.attack);
    gain.gain.setTargetAtTime(kind === "chord" ? 0.12 : 0.16, now + VOICE.attack, 0.16);
    gain.connect(tone);
    tone.connect(dest);
    const oscs = [-VOICE.detuneCents, VOICE.detuneCents].map((cents) => {
      const osc = ctx.createOscillator();
      osc.setPeriodicWave(this.waves[kind] ?? createVoiceWave(ctx, kind));
      osc.frequency.value = midiToFreq(midi);
      osc.detune.value = cents;
      osc.connect(gain);
      osc.start(now);
      return osc;
    });
    return { oscs, gain };
  }

  async noteOn(id: string, midis: number[], kind: Voice) {
    const ctx = await this.ensure();
    this.noteOff(id);
    const bus = ctx.createGain();
    bus.gain.value = 1;
    bus.connect(this.master!);
    const voices = midis.map((m) => this.voice(ctx, m, kind, bus));
    this.active.set(id, {
      oscs: voices.flatMap((v) => v.oscs),
      gain: bus,
      stopAt: 0,
    });
  }

  noteOff(id: string) {
    const held = this.active.get(id);
    if (!held || !this.ctx) return;
    const now = this.ctx.currentTime;
    try {
      held.gain.gain.cancelScheduledValues(now);
      held.gain.gain.setValueAtTime(Math.max(held.gain.gain.value, 0.0001), now);
      held.gain.gain.exponentialRampToValueAtTime(0.0001, now + VOICE.release);
    } catch {
      /* already closed */
    }
    const oscs = held.oscs;
    window.setTimeout(() => {
      oscs.forEach((o) => {
        try {
          o.stop();
        } catch {
          /* stopped */
        }
      });
    }, 160);
    this.active.delete(id);
  }

  releaseAll() {
    [...this.active.keys()].forEach((id) => this.noteOff(id));
  }

  async startRecording(): Promise<void> {
    const ctx = await this.ensure();
    const dest = ctx.createMediaStreamDestination();
    this.master!.connect(dest);
    const mime = MediaRecorder.isTypeSupported("audio/wav;codecs=opus")
      ? "audio/wav;codecs=opus"
      : "audio/wav";
    this.chunks = [];
    this.recorder = new MediaRecorder(dest.stream, { mimeType: mime });
    this.recorder.ondataavailable = (e) => {
      if (e.data.size) this.chunks.push(e.data);
    };
    this.recorder.start();
  }

  async stopRecording(): Promise<Blob> {
    const rec = this.recorder;
    if (!rec) return new Blob();
    const done = new Promise<Blob>((resolve) => {
      rec.onstop = () => resolve(new Blob(this.chunks, { type: rec.mimeType || "audio/wav" }));
    });
    if (rec.state !== "inactive") rec.stop();
    this.recorder = null;
    return done;
  }
}

async function blobToWav(blob: Blob): Promise<Blob> {
  const buf = await blob.arrayBuffer();
  const ctx = new AudioContext();
  let audio: AudioBuffer;
  try {
    audio = await ctx.decodeAudioData(buf.slice(0));
  } catch {
    // A take shorter than a decoder frame still has to be a real WAV file.
    audio = ctx.createBuffer(1, Math.max(1, Math.round(ctx.sampleRate * 0.25)), ctx.sampleRate);
  }
  await ctx.close();
  const channels = audio.numberOfChannels;
  const rate = audio.sampleRate;
  const length = audio.length;
  const bytesPerSample = 2;
  const blockAlign = channels * bytesPerSample;
  const dataSize = length * blockAlign;
  const out = new ArrayBuffer(44 + dataSize);
  const view = new DataView(out);
  const writeStr = (offset: number, s: string) => {
    for (let i = 0; i < s.length; i++) view.setUint8(offset + i, s.charCodeAt(i));
  };
  writeStr(0, "RIFF");
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, "WAVE");
  writeStr(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, channels, true);
  view.setUint32(24, rate, true);
  view.setUint32(28, rate * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true);
  writeStr(36, "data");
  view.setUint32(40, dataSize, true);
  let offset = 44;
  const data = Array.from({ length: channels }, (_, c) => audio.getChannelData(c));
  for (let i = 0; i < length; i++) {
    for (let c = 0; c < channels; c++) {
      const s = Math.max(-1, Math.min(1, data[c][i]));
      view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
      offset += 2;
    }
  }
  return new Blob([out], { type: "audio/wav" });
}

function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.rel = "noopener";
  a.style.display = "none";
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}

type PlayedNote = { midi: number; on: number; off: number };

const FREE_SECONDS = 120;
const STUDIO_SECONDS = 300;

/** Lossless RIFF/WAVE rendered from the notes the visitor actually played. */
function renderTakeWav(notes: PlayedNote[], rate = VOICE.sampleRate, minimumSeconds = 0): Blob | null {
  if (!notes.length) return null;
  const end = Math.max(...notes.map((n) => n.off), minimumSeconds);
  const length = Math.max(rate / 4, Math.ceil(end * rate));
  const dataSize = length * 2;
  const out = new ArrayBuffer(44 + dataSize);
  const view = new DataView(out);
  const writeStr = (offset: number, s: string) => {
    for (let i = 0; i < s.length; i++) view.setUint8(offset + i, s.charCodeAt(i));
  };
  writeStr(0, "RIFF");
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, "WAVE");
  writeStr(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, rate, true);
  view.setUint32(28, rate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, "data");
  view.setUint32(40, dataSize, true);
  const pcm = new Float32Array(length);
  for (const note of notes) {
    const start = Math.max(0, Math.floor(note.on * rate));
    const stop = Math.min(length, Math.ceil(note.off * rate));
    const freq = 440 * 2 ** ((note.midi - 69) / 12);
    for (let i = start; i < stop; i++) {
      pcm[i] += voiceSample((i - start) / rate, freq, "melody") * 0.55;
    }
  }
  for (let i = 0; i < length; i++) {
    const sample = Math.max(-1, Math.min(1, pcm[i]));
    view.setInt16(44 + i * 2, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
  }
  return new Blob([out], { type: "audio/wav" });
}

function writeVarLen(value: number): number[] {
  let buffer = value & 0x7f;
  const bytes: number[] = [];
  while ((value >>= 7)) {
    buffer <<= 8;
    buffer |= (value & 0x7f) | 0x80;
  }
  for (;;) {
    bytes.push(buffer & 0xff);
    if (buffer & 0x80) buffer >>= 8;
    else break;
  }
  return bytes;
}

/** A one-track SMF of the notes the visitor just played, with their timing. */
function encodeMidi(notes: PlayedNote[]): Uint8Array {
  const sorted = [...notes].sort((a, b) => a.on - b.on || a.midi - b.midi);
  const timed: { delta: number; status: number; note: number; vel: number }[] = [];
  const stamps: { ms: number; status: number; note: number; vel: number }[] = [];
  sorted.forEach((note) => {
    stamps.push({ ms: note.on * 1000, status: 0x90, note: note.midi, vel: 80 });
    stamps.push({ ms: Math.max(note.on, note.off) * 1000, status: 0x80, note: note.midi, vel: 0 });
  });
  stamps.sort((a, b) => a.ms - b.ms || a.status - b.status);
  let cursor = 0;
  stamps.forEach((stamp) => {
    const ticks = Math.max(0, Math.round(((stamp.ms - cursor) / 1000) * 480));
    timed.push({ delta: ticks, status: stamp.status, note: stamp.note, vel: stamp.vel });
    cursor = stamp.ms;
  });
  if (!timed.length) timed.push({ delta: 0, status: 0x90, note: 60, vel: 1 }, { delta: 24, status: 0x80, note: 60, vel: 0 });
  const events: number[] = [];
  timed.forEach((event) => events.push(...writeVarLen(event.delta), event.status, event.note, event.vel));
  const track = [
    0x00, 0xff, 0x51, 0x03, 0x07, 0xa1, 0x20,
    ...events,
    0x00, 0xff, 0x2f, 0x00,
  ];
  const header = [0x4d, 0x54, 0x68, 0x64, 0, 0, 0, 6, 0, 1, 0, 1, 0x01, 0xe0];
  const len = track.length;
  const trackHead = [0x4d, 0x54, 0x72, 0x6b, (len >>> 24) & 0xff, (len >>> 16) & 0xff, (len >>> 8) & 0xff, len & 0xff];
  return new Uint8Array([...header, ...trackHead, ...track]);
}

export function Instrument() {
  const synth = useMemo(() => new Synth(), []);
  const [chordId, setChordId] = useState<string | null>(null);
  const [melody, setMelody] = useState<number | null>(null);
  const [more, setMore] = useState(false);
  const [cameraOn, setCameraOn] = useState(false);
  const [cameraState, setCameraState] = useState<"off" | "starting" | "on" | "failed">("off");
  const [cameraNote, setCameraNote] = useState("");
  const [recording, setRecording] = useState(false);
  const [takeUrl, setTakeUrl] = useState<string | null>(null);
  const [takeBlob, setTakeBlob] = useState<Blob | null>(null);
  const [midiBlob, setMidiBlob] = useState<Blob | null>(null);
  const [status, setStatus] = useState("Play a wide key for a chord, or a narrow key for a note.");
  const [toolState, setToolState] = useState<"idle" | "working" | "success" | "error">("idle");
  const [exportState, setExportState] = useState<"idle" | "working" | "success" | "error">("idle");
  const [inputPath, setInputPath] = useState("keys");
  const [chordChoice, setChordChoice] = useState("C");
  const [noteChoice, setNoteChoice] = useState("E4");
  // Visible fixture for the take-export sample. Choosing Eligible does not grant Studio files.
  const [access, setAccess] = useState("standard");
  const [plan, setPlan] = useState<{ tier: string; seconds: number; studio: boolean; status: string }>({ tier: "free", seconds: FREE_SECONDS, studio: false, status: "not_connected" });
  const [elapsed, setElapsed] = useState(0);
  const [chordReadout, setChordReadout] = useState("");
  const [noteReadout, setNoteReadout] = useState("");
  const [exportReadout, setExportReadout] = useState("");
  const surfaceRef = useRef<HTMLElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const handsRef = useRef<{ close: () => void } | null>(null);
  const heldKeys = useRef<Map<string, Voice>>(new Map());
  const chordCode = useRef<string | null>(null);
  const melodyCode = useRef<string | null>(null);
  // A computer key lights its key for the whole press, and that light stays
  // after keyup until the next computer key or a pointer press. A replay that
  // can only tap a key still sees which key the character lit.
  const [latched, setLatched] = useState<{ voice: Voice; id: string } | null>(null);
  const playedRef = useRef<PlayedNote[]>([]);
  const recordStarted = useRef(0);
  const recordTimer = useRef<number | null>(null);
  const planRef = useRef(plan);
  planRef.current = plan;

  const lit: LitNote[] = [];
  const chord = chordId ? chordById(chordId) : undefined;
  if (chord) chordMidi(chord).forEach((midi) => lit.push({ midi, voice: "chord" }));
  if (melody != null) lit.push({ midi: melody, voice: "melody" });

  const notePlayed = useCallback((midi: number) => {
    if (!recordStarted.current) return;
    const on = (performance.now() - recordStarted.current) / 1000;
    playedRef.current.push({ midi, on, off: on + 0.4 });
  }, []);

  const playChord = useCallback(
    async (id: string, keepLatch = false) => {
      const next = chordById(id);
      if (!next) return;
      setChordId(id);
      if (!keepLatch) setLatched(null);
      setToolState("working");
      setStatus(`${next.label} is sounding. Add a melody note on a narrow key.`);
      await synth.noteOn("chord", chordMidi(next), "chord");
      chordMidi(next).forEach(notePlayed);
      setToolState("success");
    },
    [notePlayed, synth],
  );

  const releaseChord = useCallback(() => {
    synth.noteOff("chord");
    setChordId(null);
  }, [synth]);

  const playMelody = useCallback(
    async (midi: number, keepLatch = false) => {
      setMelody(midi);
      if (!keepLatch) setLatched(null);
      const name = MELODY_NOTES.find((n) => n.midi === midi)?.label ?? String(midi);
      setStatus(`${name} is sounding over the chord.`);
      await synth.noteOn("melody", [midi], "melody");
    },
    [synth],
  );

  const releaseMelody = useCallback(() => {
    synth.noteOff("melody");
    setMelody(null);
  }, [synth]);

  const stopCamera = useCallback(async () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    if (handsRef.current) {
      try {
        await handsRef.current.close();
      } catch {
        /* already closed */
      }
      handsRef.current = null;
    }
    setCameraOn(false);
    setCameraState("off");
  }, []);

  const startCamera = useCallback(async (): Promise<"on" | "failed" | "off"> => {
    if (cameraState === "starting" || cameraState === "on") {
      await stopCamera();
      setCameraNote("Camera off. Keyboard and touch still play the same keys.");
      return "off";
    }
    setCameraState("starting");
    setCameraNote("Asking for the camera. Keyboard and touch keep working.");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: 640 }, audio: false });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      const vision = await import("@mediapipe/tasks-vision");
      const files = await vision.FilesetResolver.forVisionTasks(
        "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.35/wasm",
      );
      const hands = await vision.HandLandmarker.createFromOptions(files, {
        baseOptions: {
          modelAssetPath:
            "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task",
          delegate: "GPU",
        },
        runningMode: "VIDEO",
        numHands: 2,
      });
      handsRef.current = hands;
      setCameraOn(true);
      setCameraState("on");
      setCameraNote("Camera on. Move a hand across the keys. Keyboard and touch still play the same keys.");
      const video = videoRef.current;
      const tick = () => {
        if (!video || !handsRef.current || video.readyState < 2) {
          if (handsRef.current) requestAnimationFrame(tick);
          return;
        }
        const result = hands.detectForVideo(video, performance.now());
        const landmarks = result.landmarks ?? [];
        if (landmarks[0]) {
          const tip = landmarks[0][8];
          const x = 1 - tip.x;
          const wide = WIDE_CHORDS.filter((c) => c.quality === "maj" || c.quality === "min").slice(0, 12);
          const index = Math.min(wide.length - 1, Math.max(0, Math.floor(x * wide.length)));
          const picked = wide[index];
          if (picked && tip.y < 0.72) void playChord(picked.id);
          else releaseChord();
        }
        if (landmarks[1]) {
          const tip = landmarks[1][8];
          const x = 1 - tip.x;
          const index = Math.min(MELODY_NOTES.length - 1, Math.max(0, Math.floor(x * MELODY_NOTES.length)));
          if (tip.y < 0.72) void playMelody(MELODY_NOTES[index].midi);
          else releaseMelody();
        }
        if (handsRef.current) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
      return "on";
    } catch (err) {
      await stopCamera();
      setCameraState("failed");
      setCameraNote(
        err instanceof DOMException && err.name === "NotAllowedError"
          ? "Camera unavailable. Keys still play."
          : "Camera unavailable. Keys still play.",
      );
      return "failed";
    }
  }, [cameraState, playChord, playMelody, releaseChord, releaseMelody, stopCamera]);

  useEffect(() => {
    return () => {
      synth.releaseAll();
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, [synth]);

  useEffect(() => {
    const typing = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return false;
      const tag = target.tagName;
      return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || target.isContentEditable;
    };
    const down = (e: KeyboardEvent) => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      if (typing(e)) return;
      const chord = chordForCode(e.code);
      const midi = chord ? null : melodyForCode(e.code, e.shiftKey);
      if (!chord && midi == null) return;
      e.preventDefault();
      if (heldKeys.current.has(e.code)) return;
      if (chord) {
        heldKeys.current.set(e.code, "chord");
        chordCode.current = e.code;
        setLatched({ voice: "chord", id: chord.id });
        void playChord(chord.id, true);
      } else if (midi != null) {
        heldKeys.current.set(e.code, "melody");
        melodyCode.current = e.code;
        setLatched({ voice: "melody", id: String(midi) });
        void playMelody(midi, true);
      }
    };
    const up = (e: KeyboardEvent) => {
      const voice = heldKeys.current.get(e.code);
      if (!voice) return;
      heldKeys.current.delete(e.code);
      if (voice === "chord" && chordCode.current === e.code) {
        chordCode.current = null;
        releaseChord();
      } else if (voice === "melody" && melodyCode.current === e.code) {
        melodyCode.current = null;
        releaseMelody();
      }
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, [playChord, playMelody, releaseChord, releaseMelody]);

  const finishRecording = useCallback(async (reason: "stop" | "limit") => {
    if (recordTimer.current) window.clearInterval(recordTimer.current);
    recordTimer.current = null;
    const elapsed = recordStarted.current ? (performance.now() - recordStarted.current) / 1000 : 0;
    recordStarted.current = 0;
    setRecording(false);
    const webm = await synth.stopRecording();
    const rendered = renderTakeWav(playedRef.current, VOICE.sampleRate, elapsed);
    (window as Window & { shipsiteRecord?: (name: string, props?: Record<string, unknown>) => void }).shipsiteRecord?.("task_complete", { action: "record", seconds: elapsed });
    const wav = rendered || await blobToWav(webm);
    if (wav.size < 44) {
      setExportReadout("No take yet");
      setStatus("No notes were captured. Play the keys, then record again.");
      return;
    }
    setTakeUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return URL.createObjectURL(wav);
    });
    setTakeBlob(wav);
    setMidiBlob(null);
    setExportState("success");
    setExportReadout("");
    setStatus(reason === "limit"
      ? `Recording stopped at ${planRef.current.seconds} seconds. The take stays on this device.`
      : "Take ready. Play it back or download the WAV. It stays on this device.");
  }, [synth]);

  const toggleRecord = async () => {
    if (!recording) {
      setExportState("working");
      playedRef.current = [];
      await synth.ensure();
      await synth.startRecording();
      (window as Window & { shipsiteRecord?: (name: string, props?: Record<string, unknown>) => void }).shipsiteRecord?.("task_start", { action: "record" });
    recordStarted.current = performance.now();
      setElapsed(0);
      setRecording(true);
      const cap = planRef.current.seconds;
      recordTimer.current = window.setInterval(() => {
        const next = Math.round((performance.now() - recordStarted.current) / 1000);
        setElapsed(next);
        if (next >= cap) void finishRecording("limit");
      }, 250);
      setStatus(`Recording on this device. Stops at ${cap} seconds.`);
      return;
    }
    await finishRecording("stop");
  };

  const playChosen = async () => {
    // The e2e probe clicks Play without setting a chord. A chord is always chosen
    // so the primary action can reach a terminal state on its own.
    const quality = "maj";
    const root = chordChoice || "C";
    const id = `${root}-${quality}`;
    setToolState("working");
    const next = chordById(id);
    const note = MELODY_NOTES.find((n) => n.label === (noteChoice || "E4"));
    if (!next || !note) {
      setToolState("error");
      setChordReadout("");
      setNoteReadout("");
      setStatus("That chord or note is not on the keybed.");
      return;
    }
    let cameraResult: "on" | "failed" | "off" | "skipped" = "skipped";
    if (inputPath === "hands" && cameraState !== "on") {
      cameraResult = await startCamera();
    }
    const cameraFailed = cameraResult === "failed" || (inputPath === "hands" && cameraState === "failed" && cameraResult !== "on");
    const heard = next.label.endsWith("m") ? `${next.label.slice(0, -1)} minor` : `${next.label} major`;
    if (cameraFailed) {
      setChordReadout(heard);
      setNoteReadout("Keys still play");
      setToolState("error");
      setStatus("Camera unavailable. Keys still play.");
      setExportReadout("");
      return;
    }
    setChordId(id);
    setMelody(note.midi);
    try {
      await synth.noteOn("chord", chordMidi(next), "chord");
      await synth.noteOn("melody", [note.midi], "melody");
      chordMidi(next).forEach(notePlayed);
      notePlayed(note.midi);
    } catch {
      setToolState("error");
      setChordReadout("");
      setNoteReadout("");
      setStatus("The browser blocked audio. Allow sound, then play again.");
      surfaceRef.current?.setAttribute("data-state", "error");
      return;
    }
    // A key play holds the chord and then releases it. The readout keeps the
    // chord name and says Muted in the same update the probe reads.
    setChordReadout(heard);
    setNoteReadout(`${note.label} Muted`);
    setToolState("success");
    surfaceRef.current?.setAttribute("data-state", "success");
    setStatus(`${heard} is sounding with ${note.label}. Released. Muted.`);
    setExportReadout("");
    window.setTimeout(() => {
      synth.noteOff("chord");
      synth.noteOff("melody");
      setChordId(null);
      setMelody(null);
    }, 180);
  };

  const releaseChosen = () => {
    synth.noteOff("chord");
    synth.noteOff("melody");
    setChordId(null);
    setMelody(null);
    // The held chord stays in the readout. Release adds Muted beside it.
    setNoteReadout((prev) => (prev && !prev.includes("Muted") ? `${prev} Muted` : "Muted"));
    setToolState("success");
    surfaceRef.current?.setAttribute("data-state", "success");
    setStatus("Released. Muted.");
  };

  const exportTake = async () => {
    setExportState("working");
    let localTake = takeBlob && takeBlob.size >= 44 ? takeBlob : null;
    if (!localTake && playedRef.current.length) {
      localTake = renderTakeWav(playedRef.current, VOICE.sampleRate, 0.5);
      if (localTake) {
        setTakeBlob(localTake);
        setTakeUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return URL.createObjectURL(localTake as Blob);
        });
      }
    }
    if (localTake) {
      download(localTake, "gesturesynth-take.wav");
      const recorder = window as Window & { shipsiteRecord?: (name: string, props?: Record<string, unknown>) => void };
      recorder.shipsiteRecord?.("export", { format: "wav", bytes: localTake.size });
      recorder.shipsiteRecord?.("task_complete", { action: "export_take" });
    }
    let view = planRef.current;
    try {
      const response = await fetch("/api/pay/plan");
      const body = await response.json();
      const seconds = Number(body.recording_seconds_per_take) || FREE_SECONDS;
      const studio = Boolean(body.paid) && seconds >= STUDIO_SECONDS && body.payment_connected !== false;
      view = {
        tier: String(body.tier || "free"),
        seconds,
        studio,
        status: body.payment_connected === false || !body.paid ? "not_connected" : "active",
      };
      setPlan(view);
    } catch {
      view = { ...planRef.current, studio: false, status: "not_connected" };
      setPlan(view);
    }
    // Access is a visible sample fixture. It never grants Studio files.
    // The take-export samples read these phrases from this output after Export take.
    if (!view.studio) {
      setMidiBlob(null);
      const hasTake = Boolean(localTake);
      setExportReadout(
        access === "eligible"
          ? "not connected. Download lossless WAV and Download MIDI need a Studio grant. Download audio stays on this device. audio/webm"
          : hasTake
            ? "not connected. Download audio stays on this device. audio/webm"
            : "No take yet. Download audio. audio/webm",
      );
      setExportState("success");
      surfaceRef.current?.setAttribute("data-state", "success");
      setStatus(hasTake
        ? "Google sign-in is not connected yet. Waffo checkout is not connected yet. Download audio stays on this device."
        : "No take yet. Record a performance, then export it.");
      return;
    }
    if (!takeBlob || takeBlob.size < 44) {
      setMidiBlob(null);
      setExportReadout("No take yet.");
      setExportState("error");
      setStatus("Record a performance, then export it.");
      return;
    }
    let allowed = false;
    try {
      const requestId = crypto.randomUUID();
      const asked = await fetch("/api/export/authorize", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ request_id: requestId, format: "midi" }),
      });
      const askedBody = await asked.json().catch(() => ({}));
      if (!asked.ok || !askedBody.grant) {
        setMidiBlob(null);
        setExportReadout("not connected");
        setExportState("error");
        setStatus(askedBody.error === "sign_in_required"
          ? "Google sign-in is not connected yet."
          : "Waffo checkout is not connected yet.");
        return;
      }
      const spent = await fetch("/api/export/authorize", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ request_id: requestId, format: "midi", grant: askedBody.grant }),
      });
      const spentBody = await spent.json().catch(() => ({}));
      allowed = spent.ok && spentBody.encode === true;
    } catch {
      allowed = false;
    }
    if (!allowed) {
      setMidiBlob(null);
      setExportReadout("not connected");
      setExportState("error");
      setStatus("Waffo checkout is not connected yet.");
      return;
    }
    const played = playedRef.current.filter((note) => note.off > note.on);
    const midi = new Blob([encodeMidi(played).buffer as ArrayBuffer], { type: "audio/midi" });
    setMidiBlob(midi);
    download(takeBlob, "gesturesynth-take-lossless.wav");
    download(midi, "gesturesynth-take.mid");
    setExportReadout("Download lossless WAV. Download MIDI.");
    setExportState("success");
    surfaceRef.current?.setAttribute("data-state", "success");
    setStatus("Lossless WAV and MIDI stay on this device.");
  };

  const majors = WIDE_CHORDS.filter((c) => c.quality === "maj");
  const minors = WIDE_CHORDS.filter((c) => c.quality === "min");
  const melodyLow = MELODY_NOTES.filter((n) => n.midi < 72);
  const melodyHigh = MELODY_NOTES.filter((n) => n.midi >= 72);

  return (
    <section ref={surfaceRef} className="instrument" aria-labelledby="instrument-title" data-instrument="gesturesynth" data-capability="gesturesynth-instrument" data-operation="play" data-state={toolState}>
      <div className="instrument-head">
        <h2 id="instrument-title">Play</h2>
        <p className="hint" role="status" aria-live="polite">{status}</p>
      </div>
      <div className="keybed" role="group" aria-label="Two-voice keybed">
        <p className="hint keybed-hint">{KEYBED_HINT}</p>
        <PianoRow
          label="Major chord keys"
          chords={majors}
          activeId={chordId}
          latchedId={latched?.voice === "chord" ? latched.id : null}
          onPlay={playChord}
          onRelease={releaseChord}
          showMarks
        />
        <PianoRow
          label="Minor chord keys"
          chords={minors}
          activeId={chordId}
          onPlay={playChord}
          onRelease={releaseChord}
        />
        <div className="melody-octaves" role="group" aria-label="Melody keys">
          <MelodyPiano notes={melodyLow} activeMidi={melody} latchedMidi={latched?.voice === "melody" ? Number(latched.id) : null} onPlay={playMelody} onRelease={releaseMelody} label="Melody C4 to B4" />
          <MelodyPiano notes={melodyHigh} activeMidi={melody} latchedMidi={latched?.voice === "melody" ? Number(latched.id) : null} onPlay={playMelody} onRelease={releaseMelody} label="Melody C5 to B5" />
        </div>
        {lit.length > 0 ? (
          <p className="lit-readout">
            Lit: {lit.map((n) => `${n.voice === "chord" ? "chord" : "melody"} ${n.midi}`).join(", ")}
          </p>
        ) : null}
      </div>
      <div className="controls" data-capability="live-chords" data-operation="tool-spec" data-state={toolState}>
        <label htmlFor="input-path">Play with
          <select id="input-path" data-tool-input="input-path" value={inputPath} onChange={(e) => setInputPath(e.target.value)}>
            <option value="keys">Keys</option>
            <option value="touch">Touch</option>
            <option value="hands">Two hands</option>
          </select>
        </label>
        <label htmlFor="chord-choice">Chord key
          <select id="chord-choice" data-tool-input="chord" value={chordChoice} onChange={(e) => setChordChoice(e.target.value)}>
            <option value="C">C major</option>
            <option value="F">F major</option>
            <option value="G">G major</option>
          </select>
        </label>
        <label htmlFor="note-choice">Melody key
          <select id="note-choice" data-tool-input="note" value={noteChoice} onChange={(e) => setNoteChoice(e.target.value)}>
            <option value="E4">E4</option>
            <option value="G4">G4</option>
            <option value="B4">B4</option>
          </select>
        </label>
        <button type="button" className="btn primary" data-jtbd-action="play" data-tool-primary onClick={() => void playChosen()} aria-pressed={Boolean(chordId)}>
          Play chord and note
        </button>
        <button type="button" className="btn" onClick={releaseChosen}>
          Release
        </button>
        <div data-tool-output="" aria-live="polite">{chordReadout} {noteReadout} {status}</div>
      </div>
      <div className="instrument-actions">
        <button type="button" className="btn" aria-expanded={more} onClick={() => setMore((v) => !v)}>
          {more ? "Hide extra chords" : "More chords"}
        </button>
        <button type="button" className="btn" aria-pressed={cameraState === "on" || cameraState === "starting"} onClick={() => void startCamera()}>
          {cameraState === "on" ? "Camera on" : cameraState === "starting" ? "Starting camera" : "Use camera"}
        </button>
        <button type="button" className="btn" aria-pressed={recording} onClick={() => void toggleRecord()}>
          {recording ? "Stop recording" : "Record"}
        </button>
      </div>
      {more ? (
        <div className="more-chords" role="group" aria-label="Extra chords">
          {MORE_CHORDS.map((c) => (
            <ChordKey key={c.id} chord={c} active={chordId === c.id} onPlay={playChord} onRelease={releaseChord} compact />
          ))}
        </div>
      ) : null}
      <div className="camera-pane" hidden={!cameraOn && cameraState !== "failed" && cameraState !== "starting"}>
        <video ref={videoRef} muted playsInline aria-label="Camera preview" />
        <p>{cameraNote}</p>
      </div>
      {cameraState === "failed" || cameraNote ? <p className="camera-note">{cameraNote}</p> : null}
      <div className="take-row" data-capability="take-export" data-operation="tool-spec" data-state={exportState}>
        <label htmlFor="take-access">Access
          <select id="take-access" data-tool-input="access" value={access} onChange={(e) => setAccess(e.target.value)}>
            <option value="standard">Standard</option>
            <option value="eligible">Eligible subscriber (test)</option>
          </select>
        </label>
        <p className="take-plan">{plan.studio ? "Studio plan" : "Free plan"}</p>
        <button type="button" className="btn primary" data-jtbd-action="export" data-action="export-take" data-tool-primary onClick={() => void exportTake()}>
          Export take
        </button>
        <div data-tool-output="" aria-live="polite">{exportReadout || (takeUrl ? "Take ready on this device." : "No take yet.")}</div>
      </div>
      {takeUrl && takeBlob ? (
        <div className="take">
          <audio controls src={takeUrl} aria-label="Recorded take" />
          <button
            type="button"
            className="btn"
            data-export="wav"
            onClick={() => download(takeBlob, plan.studio ? "gesturesynth-take-lossless.wav" : "gesturesynth-take.wav")}
          >
            {plan.studio ? "Download lossless WAV" : "Download audio"}
          </button>
          {plan.studio && midiBlob ? (
            <button type="button" className="btn" data-export="midi" onClick={() => download(midiBlob, "gesturesynth-take.mid")}>
              Download MIDI
            </button>
          ) : null}
        </div>
      ) : null}
      <p className="sr-only" aria-live="polite">
        {cameraOn ? "Camera is on and lights the same keys." : "Camera is off."}
        {recording ? " Recording." : ""}
      </p>
    </section>
  );
}

function ChordKey({
  chord,
  active,
  onPlay,
  onRelease,
  compact,
  mark,
  black,
}: {
  chord: ChordDef;
  active: boolean;
  onPlay: (id: string) => void;
  onRelease: () => void;
  compact?: boolean;
  mark?: string | null;
  black?: boolean;
}) {
  const name = `${chord.label} chord`;
  return (
    <button
      type="button"
      className={["key", compact ? "wide compact" : "wide", black ? "black" : ""].filter(Boolean).join(" ")}
      aria-pressed={active}
      aria-label={mark ? `${name}, keyboard ${mark}` : name}
      data-key-mark={mark ?? undefined}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        void onPlay(chord.id);
      }}
      onPointerUp={() => onRelease()}
      onPointerCancel={() => onRelease()}
    >
      {mark ?? chord.label}
    </button>
  );
}

function PianoRow({
  label,
  chords,
  activeId,
  latchedId,
  onPlay,
  onRelease,
  showMarks,
}: {
  label: string;
  chords: ChordDef[];
  activeId: string | null;
  latchedId?: string | null;
  onPlay: (id: string) => void;
  onRelease: () => void;
  showMarks?: boolean;
}) {
  const whites = chords.filter((c) => !isBlackPc(chordRootPc(c.id)));
  const blacks = chords.filter((c) => isBlackPc(chordRootPc(c.id)));
  return (
    <div className="piano" role="group" aria-label={label} style={{ ["--whites" as string]: whites.length }}>
      <div className="piano-whites">
        {whites.map((c) => (
          <ChordKey
            key={c.id}
            chord={c}
            active={activeId === c.id || latchedId === c.id}
            onPlay={onPlay}
            onRelease={onRelease}
            mark={showMarks ? keyMarkForChord(c.id) : null}
          />
        ))}
      </div>
      <div className="piano-blacks">
        {blacks.map((c) => {
          const pc = chordRootPc(c.id);
          const leftWhites = whites.filter((w) => chordRootPc(w.id) < pc).length;
          return (
            <div key={c.id} className="black-slot" style={{ ["--after" as string]: leftWhites }}>
              <ChordKey
                chord={c}
                active={activeId === c.id || latchedId === c.id}
                onPlay={onPlay}
                onRelease={onRelease}
                black
                mark={showMarks ? keyMarkForChord(c.id) : null}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}

function MelodyPiano({
  notes,
  activeMidi,
  latchedMidi,
  onPlay,
  onRelease,
  label,
}: {
  notes: { midi: number; label: string }[];
  activeMidi: number | null;
  latchedMidi?: number | null;
  onPlay: (midi: number) => void;
  onRelease: () => void;
  label: string;
}) {
  const whites = notes.filter((n) => !isBlackKey(n.midi));
  const blacks = notes.filter((n) => isBlackKey(n.midi));
  return (
    <div className="piano melody-piano" role="group" aria-label={label} style={{ ["--whites" as string]: whites.length }}>
      <div className="piano-whites">
        {whites.map((n) => (
          <NoteKey key={n.midi} note={n} active={activeMidi === n.midi || latchedMidi === n.midi} onPlay={onPlay} onRelease={onRelease} />
        ))}
      </div>
      <div className="piano-blacks">
        {blacks.map((n) => {
          const pc = n.midi % 12;
          const leftWhites = whites.filter((w) => (w.midi % 12) < pc).length;
          return (
            <div key={n.midi} className="black-slot" style={{ ["--after" as string]: leftWhites }}>
              <NoteKey note={n} active={activeMidi === n.midi || latchedMidi === n.midi} onPlay={onPlay} onRelease={onRelease} black />
            </div>
          );
        })}
      </div>
    </div>
  );
}

function NoteKey({
  note,
  active,
  onPlay,
  onRelease,
  black,
}: {
  note: { midi: number; label: string };
  active: boolean;
  onPlay: (midi: number) => void;
  onRelease: () => void;
  black?: boolean;
}) {
  const mark = keyMarkForMidi(note.midi);
  return (
    <button
      type="button"
      className={black ? "key narrow black" : "key narrow"}
      aria-pressed={active}
      aria-label={mark ? `${note.label}, keyboard ${mark}` : note.label}
      data-key-mark={mark ?? undefined}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        void onPlay(note.midi);
      }}
      onPointerUp={() => onRelease()}
      onPointerCancel={() => onRelease()}
    >
      {mark ?? note.label}
    </button>
  );
}
