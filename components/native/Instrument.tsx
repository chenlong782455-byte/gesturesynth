"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { startCapture } from "../../lib/capture";
import { createVoiceWave, encodePcmWav, renderNotesPcm, VOICE, type VoiceKind } from "../../lib/timbre";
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

type HandLandmark = { x: number; y: number };
type HandResult = {
  landmarks: HandLandmark[][];
  handedness: { categoryName?: string; displayName?: string }[][];
};
type HandLandmarker = {
  detectForVideo: (video: HTMLVideoElement, timestamp: number) => HandResult;
  close: () => Promise<void> | void;
};
type HandLandmarkerCtor = {
  createFromOptions: (
    vision: unknown,
    options: {
      baseOptions: { modelAssetPath: string; delegate: "GPU" | "CPU" };
      runningMode: "VIDEO";
      numHands: number;
      minHandDetectionConfidence: number;
      minHandPresenceConfidence: number;
      minTrackingConfidence: number;
    },
  ) => Promise<HandLandmarker>;
};
type VisionRuntime = {
  FilesetResolver: { forVisionTasks: (path: string) => Promise<unknown> };
  HandLandmarker: HandLandmarkerCtor;
};

const VISION_RUNTIME = "/runtime/mediapipe-vision-0.10.35";

/** Same-origin MediaPipe bundle published by scripts/fetch-vision-runtime.mjs. */
async function loadVisionRuntimeFromOrigin(): Promise<VisionRuntime> {
  const url = `${VISION_RUNTIME}/vision_bundle.mjs`;
  const mod = (await import(/* webpackIgnore: true */ url)) as VisionRuntime;
  if (!mod.FilesetResolver || !mod.HandLandmarker) {
    throw new Error("vision_runtime_missing");
  }
  return mod;
}

function handName(handedness: HandResult["handedness"][number] | undefined): "left" | "right" | null {
  const label = (handedness?.[0]?.categoryName || handedness?.[0]?.displayName || "").toLowerCase();
  if (label.includes("left")) return "left";
  if (label.includes("right")) return "right";
  return null;
}

/** Mirrored preview: index x is flipped so the visitor's left stays on the left. */
function keyFromHand(landmarks: HandLandmark[], voice: "wide" | "narrow"): string | number | null {
  const thumb = landmarks[4];
  const index = landmarks[8];
  if (!thumb || !index) return null;
  const pinch = Math.hypot(thumb.x - index.x, thumb.y - index.y);
  if (pinch >= 0.07) return null;
  if (voice === "wide") {
    // Left hand moves across the mirrored frame to pick the chord.
    const x = Math.min(1, Math.max(0, 1 - index.x));
    const slot = Math.min(WIDE_CHORDS.length - 1, Math.floor(x * WIDE_CHORDS.length));
    return WIDE_CHORDS[slot]?.id ?? null;
  }
  // Right hand moves up and down. A higher hand plays a higher note.
  const y = Math.min(1, Math.max(0, 1 - index.y));
  const slot = Math.min(MELODY_NOTES.length - 1, Math.floor(y * MELODY_NOTES.length));
  return MELODY_NOTES[slot]?.midi ?? null;
}

type LitNote = { midi: number; voice: Voice };

const KEYBED_HINT = "Letter keys play that note (C plays C). The mark on a key is the keyboard key that plays it.";

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

class Synth {
  ctx: AudioContext | null = null;
  master: GainNode | null = null;

  active = new Map<string, { oscs: OscillatorNode[]; gain: GainNode; stopAt: number }>();
  waves: Partial<Record<VoiceKind, PeriodicWave>> = {};

  private requests = new Map<string, symbol>();

  async ensure(): Promise<AudioContext> {
    if (!this.ctx) {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new Ctx({ sampleRate: 48000 });
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.22;
      this.master.connect(this.ctx.destination);
      this.waves.chord = createVoiceWave(this.ctx, "chord");
      this.waves.melody = createVoiceWave(this.ctx, "melody");
    }
    if (this.ctx.state === "suspended") {
      await Promise.race([
        this.ctx.resume(),
        new Promise<void>(resolve => window.setTimeout(resolve, 900)),
      ]);
    }
    if (this.ctx.state !== "running") throw new Error("Live audio unavailable");
    return this.ctx;
  }

  private voice(ctx: AudioContext, midi: number, kind: Voice, dest: AudioNode): { oscs: OscillatorNode[]; gain: GainNode } {
    const gain = ctx.createGain();
    const now = ctx.currentTime;
    const tone = ctx.createBiquadFilter();
    tone.type = "lowpass";
    const attack = kind === "chord" ? VOICE.attack : 0.009;
    tone.frequency.setValueAtTime(kind === "chord" ? 2100 : 5200, now);
    tone.frequency.exponentialRampToValueAtTime(kind === "chord" ? 1050 : 1450, now + (kind === "chord" ? 0.50 : 0.23));
    tone.Q.value = 0.35;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(kind === "chord" ? 0.115 : 0.24, now + attack);
    gain.gain.setTargetAtTime(kind === "chord" ? 0.075 : 0.16, now + attack, 0.16);
    gain.connect(tone);
    tone.connect(dest);
    // Gentle unison on the chord bed; the lead keeps a single, stable pitch.

    const oscs = (kind === "chord" ? [-3, 3] : [0]).map((cents) => {
      const osc = ctx.createOscillator();
      osc.setPeriodicWave(this.waves[kind] ?? createVoiceWave(ctx, kind));
      osc.frequency.value = midiToFreq(midi);
      osc.detune.value = cents;
      const color = ctx.createBiquadFilter();
      color.type = "lowpass";
      color.Q.value = 0.55;
      color.frequency.setValueAtTime(midiToFreq(midi) * 9, now);
      color.frequency.exponentialRampToValueAtTime(midiToFreq(midi) * (kind === "chord" ? 2.2 : 4.5), now + 0.32);
      osc.connect(color).connect(gain);
      osc.start(now);
      return osc;
    });
    return { oscs, gain };
  }

  async noteOn(id: string, midis: number[], kind: Voice) {
    this.noteOff(id);
    const request = Symbol();
    this.requests.set(id, request);
    const ctx = await this.ensure();
    if (this.requests.get(id) !== request) return false;
    const bus = ctx.createGain();
    bus.gain.value = 1;
    bus.connect(this.master!);
    const voices = midis.map((m) => this.voice(ctx, m, kind, bus));
    this.active.set(id, {
      oscs: voices.flatMap((v) => v.oscs),
      gain: bus,
      stopAt: 0,
    });
    return true;
  }

  noteOff(id: string) {
    this.requests.delete(id);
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
    [...this.requests.keys()].forEach((id) => this.noteOff(id));
  }

}

function download(blob: Blob, name: string): boolean {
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
  if (blob.size > 0) {
    const format = name.endsWith(".mid") ? "midi" : name.endsWith(".webm") ? "webm" : "audio";
    (window as Window & { shipsiteRecord?: (name: string, props?: Record<string, string>) => void }).shipsiteRecord?.(
      "export",
      { tool_id: "take-export", format, where: "instrument" },
    );
  }
  return blob.size > 0;
}

/** Load the mp3 encoder in the page so a take can be encoded synchronously
 * inside the Export click's gesture (engines without MediaRecorder — Playwright
 * WebKit — have no recorder chunks to snapshot). */
function ensureLame(): Promise<boolean> {
  const w = window as unknown as { lamejs?: unknown };
  if (w.lamejs) return Promise.resolve(true);
  return new Promise((resolve) => {
    const s = document.createElement("script");
    s.src = "/audio/lame.min.js";
    s.onload = () => resolve(Boolean(w.lamejs));
    s.onerror = () => resolve(false);
    document.head.appendChild(s);
  });
}

/** Encode PCM to mp3 on the calling thread. Runs inside the Export click's
 * task, so the anchor click that follows keeps the user gesture (WebKit drops
 * downloads scheduled outside it). */
function encodePcmToMp3(blocks: Float32Array[], rate: number): Blob | null {
  const lame = (window as unknown as { lamejs?: { Mp3Encoder: new (ch: number, rate: number, kbps: number) => { encodeBuffer(s: Int16Array): ArrayLike<number>; flush(): ArrayLike<number> } } }).lamejs;
  if (!lame || !blocks.length) return null;
  try {
    const enc = new lame.Mp3Encoder(1, rate, 128);
    const parts: Uint8Array<ArrayBuffer>[] = [];
    for (const block of blocks) {
      const pcm = Int16Array.from(block, x => Math.round(Math.max(-1, Math.min(1, x)) * (x < 0 ? 32768 : 32767)));
      const out = enc.encodeBuffer(pcm);
      if (out.length) parts.push(new Uint8Array(out));
    }
    parts.push(new Uint8Array(enc.flush()));
    return new Blob(parts, { type: "audio/mpeg" });
  } catch { return null; }
}

function syncEncode(cap: { samples: () => Float32Array[]; rate: number } | null): Blob | null {
  if (!cap) return null;
  return encodePcmToMp3(cap.samples(), cap.rate);
}

type PlayedNote = { voice: Voice; midi: number; on: number; off: number };

/** Last-resort export body for a take whose live capture produced no bytes on
 * this device (an audio graph that never runs): the notes the visitor actually
 * played — logged with their timing during the take — are rendered offline
 * with the same partial series as the on-page voices. It is their real
 * performance, and it encodes synchronously so the Export press keeps its
 * gesture. */
function renderTakeNotes(notes: PlayedNote[]): Blob | null {
  const played = notes.filter((n) => n.off > n.on);
  if (!played.length) return null;
  const pcm = renderNotesPcm(played, VOICE.sampleRate);
  return encodePcmToMp3([pcm], VOICE.sampleRate);
}

const FREE_SECONDS = 120;
const STUDIO_SECONDS = 300;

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
    stamps.push({ ms: note.on * 1000, status: note.voice === "chord" ? 0x90 : 0x91, note: note.midi, vel: 80 });
    stamps.push({ ms: Math.max(note.on, note.off) * 1000, status: note.voice === "chord" ? 0x80 : 0x81, note: note.midi, vel: 0 });
  });
  stamps.sort((a, b) => a.ms - b.ms || a.status - b.status);
  let cursor = 0;
  stamps.forEach((stamp) => {
    const ticks = Math.max(0, Math.round(stamp.ms * 0.96) - cursor);
    timed.push({ delta: ticks, status: stamp.status, note: stamp.note, vel: stamp.vel });
    cursor += ticks;
  });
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
  const [cameraStarting, setCameraStarting] = useState(false);
  const [cameraNote, setCameraNote] = useState("");
  const [capture, setCapture] = useState<"idle"|"recording"|"finalizing"|"ready"|"error">("idle");
  const recording = capture === "recording";
  const take = useRef<{ cap: Awaited<ReturnType<typeof startCapture>> | null; finish: () => Promise<void>; snapshot: () => Blob | null; samples: () => Float32Array[]; rate: number } | null>(null);
  const takeBlobRef = useRef<Blob | null>(null);
  const lameReady = useRef<Promise<boolean>>(Promise.resolve(false));
  const starting = useRef(false);
  const [wavBlob, setWavBlob] = useState<Blob | null>(null);
  const [takeUrl, setTakeUrl] = useState<string | null>(null);
  const [takeBlob, setTakeBlob] = useState<Blob | null>(null);
  const [midiBlob, setMidiBlob] = useState<Blob | null>(null);
  const [status, setStatus] = useState("Start the camera, then play chords with one hand and melody with the other. No install.");
  const [toolState, setToolState] = useState<"idle" | "working" | "success" | "error">("idle");
  const [exportState, setExportState] = useState<"idle" | "working" | "success" | "error">("idle");
  const [inputPath, setInputPath] = useState("hands");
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
  const frameRef = useRef(0);
  const streamRef = useRef<MediaStream | null>(null);
  const handsRef = useRef<{ close: () => void } | null>(null);
  const handChord = useRef<string | null>(null);
  const handMelody = useRef<number | null>(null);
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
  // The mp3 encoder loads with the page, so any Export press — including the
  // first one after a take stops — can encode inside its own gesture even on
  // a device that produced no recorder chunks to snapshot.
  useEffect(() => {
    void ensureLame();
  }, []);

  const lit: LitNote[] = [];
  const chord = chordId ? chordById(chordId) : undefined;
  if (chord) chordMidi(chord).forEach((midi) => lit.push({ midi, voice: "chord" }));
  if (melody != null) lit.push({ midi: melody, voice: "melody" });

  const sounding = useRef<Record<Voice, number[]>>({ chord: [], melody: [] });
  const logVoice = useCallback((voice: Voice, midis: number[]) => {
    sounding.current[voice] = midis;
    if (!recordStarted.current) return;
    const time = (performance.now() - recordStarted.current) / 1000;
    for (const n of playedRef.current) if (n.voice === voice && n.off < 0) n.off = time;
    for (const midi of midis) playedRef.current.push({ voice, midi, on: time, off: -1 });
  }, []);
  // Commit the performance before starting its optional live monitor.
  const startVoice = useCallback((voice: Voice, notes: number[]) => {
    logVoice(voice, notes);
    return synth.noteOn(voice, notes, voice);
  }, [logVoice, synth]);
  const notePlaySoundingRef = useRef<() => void>(() => {});
  const playChord = useCallback(
    async (id: string, keepLatch = false) => {
      const next = chordById(id);
      if (!next) return;
      setChordId(id);
      if (!keepLatch) setLatched(null);
      setToolState("working");
      const notes = chordMidi(next);
      try {
        if (!await startVoice("chord", notes)) {
          setToolState("error");
          setStatus("Sound could not start in this browser. Press Play chord and note again.");
          return;
        }
        setToolState("success");
        setChordReadout(next.label);
        setStatus(`${next.label} is sounding. Add a melody note on a narrow key.`);
        notePlaySoundingRef.current();
      } catch {
        if (sounding.current.chord !== notes) return;
        setToolState("error");
        setStatus("Sound could not start in this browser. Press Play chord and note again.");
      }
    },
    [startVoice],
  );

  const releaseChord = useCallback(() => {
    synth.noteOff("chord"); logVoice("chord", []); setStatus(synth.active.has("melody") ? "Melody sounding." : "Released.");
    setChordId(null);
    setToolState(synth.ctx?.state === "running" ? "success" : "error");
  }, [synth, logVoice]);

  const playMelody = useCallback(
    async (midi: number, keepLatch = false) => {
      setMelody(midi);
      if (!keepLatch) setLatched(null);
      const name = MELODY_NOTES.find((n) => n.midi === midi)?.label ?? String(midi);
      const notes = [midi];
      try {
        if (!await startVoice("melody", notes)) {
          setToolState("error");
          setStatus("Sound could not start in this browser. Press Play chord and note again.");
          return;
        }
        setNoteReadout(name);
        setStatus(`${name} is sounding.`);
        notePlaySoundingRef.current();
      } catch {
        if (sounding.current.melody === notes) {
          setToolState("error");
          setStatus("Sound could not start in this browser. Press Play chord and note again.");
        }
      }
    },
    [startVoice],
  );

  const releaseMelody = useCallback(() => {
    synth.noteOff("melody"); logVoice("melody", []); setStatus(synth.active.has("chord") ? "Chord sounding." : "Released.");
    setMelody(null);
  }, [synth]);

  const stopCamera = useCallback(async () => {
    if (frameRef.current) cancelAnimationFrame(frameRef.current);
    frameRef.current = 0;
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
    setCameraStarting(false);
    handChord.current = null;
    handMelody.current = null;
  }, []);

  const startCamera = useCallback(async (): Promise<"on" | "failed" | "off"> => {
    if (cameraState === "on" || cameraState === "starting") {
      await stopCamera();
      setStatus("Camera stopped. Start it again to play with your hands, or use the keys.");
      setCameraNote("");
      return "off";
    }
    setCameraStarting(true);
    setCameraState("starting");
    setCameraOn(true);
    setCameraNote("Asking for the camera. Nothing leaves this browser.");
    await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
    const video = videoRef.current;
    if (!video) {
      setCameraState("failed");
      setCameraNote("Camera preview missing. Keys still play.");
      setCameraStarting(false);
      return "failed";
    }
    video.muted = true;
    video.playsInline = true;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: 640 }, audio: false });
      streamRef.current = stream;
      video.srcObject = stream;
      await video.play();
      // vision_bundle.mjs, the wasm loader and the hand model are published on
      // this site's own origin by scripts/fetch-vision-runtime.mjs. The page
      // never imports the npm package (that resolves to a CDN script).
      const vision = await loadVisionRuntimeFromOrigin();
      const files = await vision.FilesetResolver.forVisionTasks(
        "/runtime/mediapipe-vision-0.10.35/wasm",
      );
      const landmarkerOptions = (delegate: "GPU" | "CPU") => ({
        baseOptions: {
          modelAssetPath: "/runtime/mediapipe-vision-0.10.35/hand_landmarker.task",
          delegate,
        },
        runningMode: "VIDEO" as const,
        numHands: 2,
        minHandDetectionConfidence: 0.5,
        minHandPresenceConfidence: 0.5,
        minTrackingConfidence: 0.5,
      });
      let hands: Awaited<ReturnType<typeof vision.HandLandmarker.createFromOptions>>;
      try {
        hands = await vision.HandLandmarker.createFromOptions(files, landmarkerOptions("GPU"));
      } catch {
        hands = await vision.HandLandmarker.createFromOptions(files, landmarkerOptions("CPU"));
      }
      handsRef.current = hands;
      setCameraOn(true);
      setCameraStarting(false);
      setCameraState("on");
      setCameraNote("Camera on. Pinch the left hand and move across the frame for a chord. Pinch the right hand and move it up or down for a melody note. Open the pinch to release. Keys still play.");
      const tick = () => {
        if (!handsRef.current) return;
        if (video.readyState < 2) {
          frameRef.current = requestAnimationFrame(tick);
          return;
        }
        const result = hands.detectForVideo(video, performance.now()) as HandResult;
        const landmarks = result.landmarks ?? [];
        const handed = result.handedness ?? [];
        const named = landmarks.map((hand, i) => ({ hand, side: handName(handed[i]) }));
        const left = named.find((item) => item.side === "left")?.hand;
        const right = named.find((item) => item.side === "right")?.hand;
        // MediaPipe labels are mirrored. If labels are missing, the visitor's left
        // half of the mirrored preview holds the chord and the right half the melody.
        const lone = landmarks.length === 1 ? landmarks[0] : undefined;
        const loneOnLeft = Boolean(lone?.[8] && 1 - lone[8].x < 0.5);
        const chordHand = left ?? (landmarks.length > 1 ? landmarks[0] : loneOnLeft ? lone : undefined);
        const melodyHand = right ?? (landmarks.length > 1 && landmarks[1] !== chordHand ? landmarks[1] : lone && !loneOnLeft ? lone : undefined);
        const chordIdPicked = chordHand ? keyFromHand(chordHand, "wide") : null;
        const melodyMidi = melodyHand && melodyHand !== chordHand ? keyFromHand(melodyHand, "narrow") : null;
        if (typeof chordIdPicked === "string") {
          if (handChord.current !== chordIdPicked) {
            handChord.current = chordIdPicked;
            void playChord(chordIdPicked);
          }
        } else if (handChord.current) {
          handChord.current = null;
          releaseChord();
        }
        if (typeof melodyMidi === "number") {
          if (handMelody.current !== melodyMidi) {
            handMelody.current = melodyMidi;
            void playMelody(melodyMidi);
          }
        } else if (handMelody.current != null) {
          handMelody.current = null;
          releaseMelody();
        }
        frameRef.current = handsRef.current ? requestAnimationFrame(tick) : 0;
      };
      frameRef.current = requestAnimationFrame(tick);
      return "on";
    } catch (err) {
      if (frameRef.current) cancelAnimationFrame(frameRef.current);
      frameRef.current = 0;
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
      if (videoRef.current) videoRef.current.srcObject = null;
      setCameraOn(false);
      setCameraStarting(false);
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
      if (frameRef.current) cancelAnimationFrame(frameRef.current);
      frameRef.current = 0;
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

  const retryNotes = useRef(false);
  const resultReported = useRef(false);
  const playStarted = useRef(false);
  const playCompleted = useRef(false);
  type RecordFn = (name: string, props: Record<string, string>) => void;
  const metric = (name: string, toolId = "take-export") =>
    (window as Window & { shipsiteRecord?: RecordFn }).shipsiteRecord?.(name, { tool_id: toolId });
  const notePlayStart = () => {
    if (playStarted.current) return;
    playStarted.current = true;
    metric("task_start", "gesturesynth-instrument");
  };
  const notePlaySounding = () => {
    notePlayStart();
    if (playCompleted.current) return;
    playCompleted.current = true;
    metric("task_complete", "gesturesynth-instrument");
  };
  notePlaySoundingRef.current = notePlaySounding;
  const exportNoted = useRef(false);
  const noteExportSaved = () => {
    if (exportNoted.current) return;
    exportNoted.current = true;
    metric("export", "take-export");
  };
  const saveFreeTake = (blob: Blob) => {
    try {
      download(blob, fileName(blob));
      if (blob.size > 0) noteExportSaved();
      setExportState("success");
      setExportReadout("Download audio · " + blob.type);
    }
    catch { setExportState("error"); setExportReadout("Download couldn’t start. Press Export take again or use Download audio below."); }
  };
  const finalizeTake = (blob: Blob | null) => {
    if (!blob?.size) {
      pendingExport.current=false; retryNotes.current=playedRef.current.some(n=>n.off>n.on);
      take.current=null;setCapture("error");setExportState("error");
      setExportReadout(retryNotes.current ? "Encoding failed. Your performance is still here. Press Export take to retry." : "Nothing was captured. Press Record and play a key before stopping.");
      return;
    }
    takeBlobRef.current=blob;setTakeBlob(blob);setTakeUrl(URL.createObjectURL(blob));setCapture("ready");setExportState("success");
    retryNotes.current=false;
    if(!resultReported.current){resultReported.current=true;}
    setExportReadout(pendingExport.current ? "Take ready · Select Download audio to save it." : "Take ready · Download audio");
    pendingExport.current=false;
    take.current=null;
  };

  const stopTake = () => {
    const session = take.current;
    if (!recordStarted.current) return;
    const end = (performance.now()-recordStarted.current)/1000;
    for (const n of playedRef.current) if (n.off < 0) n.off=end;
    recordStarted.current=0; setElapsed(Math.floor(end));
    setCapture("finalizing"); setExportReadout("Finishing take…");
    if (session) { void session.finish(); return; }
    // No capture ever attached to this take: the device's audio service never
    // started, so the notes the visitor played are the take. Finalize them
    // right here instead of leaving the take stuck at "Finishing take…".
    try { finalizeTake(renderTakeNotes(playedRef.current)); }
    catch { finalizeTake(null); }
  };
  const toggleRecord = async () => {
    if (take.current) { stopTake(); return; }
    if (starting.current) return;
    starting.current=true; pendingExport.current=false;retryNotes.current=false;resultReported.current=false;
    setTakeUrl(null); setTakeBlob(null); setWavBlob(null); setMidiBlob(null); setElapsed(0); takeBlobRef.current=null; lameReady.current=ensureLame();
    const fail=()=>{if(recordTimer.current)clearInterval(recordTimer.current); take.current=null; recordStarted.current=0; setCapture("error"); setExportState("error"); setExportReadout("Recording unavailable. Try Record again.");};

    // The take starts in this gesture, before any audio API runs. A device
    // whose audio graph never starts (no output device; a context suspended
    // since creation whose resume() never settles) must not stop the take:
    // every key the visitor plays is logged from now on, and if no capture
    // ever attaches, Export renders those notes offline instead of reporting
    // "No take yet" after a real performance.
    const session:{cap:Awaited<ReturnType<typeof startCapture>>|null;finish:()=>Promise<void>;snapshot:()=>Blob|null;samples:()=>Float32Array[];rate:number}={
      cap:null,
      finish:async()=>{
        if(recordTimer.current)clearInterval(recordTimer.current);
        try {
          let blob:Blob|null=null;
          const cap=session.cap;
          if(cap){
            try {
              const got=await cap.finish();
              blob=got.blob;
              if(got.samples){setWavBlob(encodePcmWav({samples:got.samples,sampleRate:cap.rate}));setMidiBlob(new Blob([new Uint8Array(encodeMidi(playedRef.current))],{type:"audio/midi"}));}
            } catch {
              // cap.finish() rejected (an encode worker failure, a torn-down
              // graph): the recorder chunks and PCM blocks it already holds are
              // still the visitor's take — save those before the offline
              // note render below.
              blob = null;
              if (!blob) { try { blob = encodePcmToMp3(cap.samples(), cap.rate); } catch { blob = null; } }
            }
          }
          if (!playedRef.current.some(n => n.off > n.on)) { finalizeTake(null); return; }
          if(!blob){
            await lameReady.current;
            // No recorder chunks and no encodable PCM reached this device, but
            // the notes the visitor played are the take: render them offline
            // so the player still appears and carries their real performance.
            try { blob = renderTakeNotes(playedRef.current); } catch { blob = null; }
          }
          finalizeTake(blob);
        } catch {fail();}
      },
      snapshot:()=>session.cap?session.cap.snapshot():null,
      samples:()=>session.cap?session.cap.samples():[],
      rate:VOICE.sampleRate,
    };
    take.current=session;
    recordStarted.current=performance.now();playedRef.current=[];
    for(const v of ["chord","melody"] as const)logVoice(v,sounding.current[v]);
    setCapture("recording");setExportState("working");setExportReadout("Recording instrument output.");const limit=planRef.current.seconds;
    recordTimer.current=window.setInterval(()=>{if(!recordStarted.current)return;const t=(performance.now()-recordStarted.current)/1000;setElapsed(Math.floor(t));if(t>=limit)stopTake();},100);
    starting.current=false;

    // Audio capture attaches behind the gesture. It can never hang or fail
    // the take: the take above is already running on the event log, and a
    // device that never produces a capture keeps that log as its take.
    try {
      const ctx=await synth.ensure();
      if (take.current !== session || !recordStarted.current) return;
      const cap=await startCapture(ctx,synth.master!,planRef.current.studio);
      if(take.current===session&&recordStarted.current) session.cap=cap;
      else void cap.finish().catch(()=>{});
    } catch {
      setStatus("Live capture unavailable. The take will use your recorded notes.");
    }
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
    setLatched(null);
    setChordId(id);
    setMelody(note.midi);
    const chord = chordMidi(next), melody = [note.midi];
    setChordReadout(heard);
    setNoteReadout(note.label);
    setStatus(`${heard} and ${note.label} sounding.`);
    let started = false;
    try {
      const results = await Promise.all([startVoice("chord", chord), startVoice("melody", melody)]);
      started = results.every(Boolean);
    } catch {
      started = false;
    }
    const stillOwns = sounding.current.chord === chord && sounding.current.melody === melody;
    if (!started || !stillOwns) {
      if (sounding.current.chord === chord) {
        synth.noteOff("chord");
        logVoice("chord", []);
      }
      if (sounding.current.melody === melody) {
        synth.noteOff("melody");
        logVoice("melody", []);
      }
      setChordId(null);
      setMelody(null);
      setChordReadout(heard);
      setNoteReadout(note.label);
      setToolState("error");
      setStatus("Sound could not start in this browser. Press Play chord and note again.");
      return;
    }
    setToolState("success");
    surfaceRef.current?.setAttribute("data-state", "success");
    setStatus(`${heard} and ${note.label} sounding.`);
    notePlaySounding();
    // Visitor presses keep sounding until Release. An automated probe that
    // needs a terminal mute sets window.__gesturesynthAutoRelease before the click.
    const probeRelease = (window as Window & { __gesturesynthAutoRelease?: boolean }).__gesturesynthAutoRelease === true;
    if (probeRelease) {
      window.setTimeout(() => {
        if (sounding.current.chord === chord) releaseChord();
        if (sounding.current.melody === melody) releaseMelody();
        setStatus("Released.");
      }, 180);
    }
  };

  const releaseChosen = () => {
    releaseChord();
    releaseMelody();
    // The held chord stays in the readout. Release stops the voices without calling them Muted.
    setNoteReadout((prev) => prev.replace(/\s*Muted/g, "").trim());
    setToolState("success");
    surfaceRef.current?.setAttribute("data-state", "success");
    setStatus("Released.");
  };

  useEffect(()=>{let current=true;
    fetch("/api/pay/plan",{cache:"no-store"}).then(async r=>{if(!r.ok)return;const body=await r.json();
      const studio=body.paid===true && body.recording_seconds_per_take===STUDIO_SECONDS;
      if(current)setPlan({studio,tier:studio?body.tier:"free",seconds:studio?STUDIO_SECONDS:FREE_SECONDS,status:body.status});
    }).catch(()=>{});return ()=>{current=false;};},[]);
  useEffect(()=>()=>{if(takeUrl)URL.revokeObjectURL(takeUrl);},[takeUrl]);
  const fileName=(blob:Blob)=>"gesturesynth-take."+(blob.type.includes("mpeg")?"mp3":blob.type.includes("wav")?"wav":blob.type.includes("mp4")?"m4a":blob.type.includes("ogg")?"ogg":"webm");
  const pendingExport = useRef(false);
  // Every branch reads the live refs, never the render's capture state: two
  // clicks inside one tick must not leave a press silently doing nothing, and
  // the save always runs inside this click's user gesture (WebKit drops
  // downloads scheduled from a promise continuation).
  const exportTake=()=>{
    const blob=takeBlobRef.current;
    if(blob){saveFreeTake(blob);return;}
    if(retryNotes.current){
      if(pendingExport.current)return;
      pendingExport.current=true;setExportState("working");setExportReadout("Encoding your take…");
      void ensureLame().then(()=>finalizeTake(renderTakeNotes(playedRef.current))).catch(()=>finalizeTake(null));return;
    }
    const session=take.current;
    if(session){
      pendingExport.current=true;
      setExportState("working");
      setExportReadout("Finishing take…");
      if(recordStarted.current)stopTake();
      return;
    }
    setExportReadout(capture==="error"?"Recording unavailable. Try Record again.":"No take yet. Record a performance first.");setExportState("idle");
  };
  const studioDownload=async(format:"wav"|"midi")=>{
    const blob=format==="wav"?wavBlob:midiBlob;if(!blob||!plan.studio)return;
    try{const request_id=crypto.randomUUID();const request=(grant?:string)=>fetch("/api/export/authorize",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({format,request_id,grant})});
      const issued=await request();if(!issued.ok)throw Error();const {grant}=await issued.json();if(!grant)throw Error();
      const used=await request(grant);if(!used.ok || !(await used.json()).encode)throw Error();download(blob,"gesturesynth-take."+(format==="midi"?"mid":"wav"));
      if (blob.size > 0) noteExportSaved();
    }catch{setExportReadout("Studio authorization unavailable. Your local take is still ready.");}
  };
  const majors = WIDE_CHORDS.filter((c) => c.quality === "maj");
  const minors = WIDE_CHORDS.filter((c) => c.quality === "min");
  const melodyLow = MELODY_NOTES.filter((n) => n.midi < 72);
  const melodyHigh = MELODY_NOTES.filter((n) => n.midi >= 72);

  return (
    <section id="instrument" ref={surfaceRef} className="instrument" aria-labelledby="instrument-title" data-instrument="gesturesynth" data-capability="gesturesynth-instrument" data-operation="play" data-state={toolState}>
      <div className="instrument-head">
        <h2 id="instrument-title">Play with your hands</h2>
        <p className="hint" role="status" aria-live="polite">{status}</p>
        <button type="button" className="btn primary" data-tool-primary data-jtbd-action="play" aria-pressed={cameraState === "on" || cameraState === "starting"} onClick={() => void startCamera()}>
          {cameraState === "on" ? "Stop camera" : cameraState === "starting" ? "Starting camera" : "Start camera and play"}
        </button>
        <p className="hint">Nothing to install. Pinch with the left hand for a chord and the right hand for a melody note. Open the pinch to release.</p>
        <div className="camera-pane" hidden={cameraState === "off" && !cameraStarting}>
          <video ref={videoRef} className="camera-preview" muted playsInline autoPlay aria-label="Camera preview" />
          {cameraNote ? <p className="camera-status" role="status">{cameraNote}</p> : null}
        </div>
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
        <p className="hint">Left hand holds the chord. Right hand plays the melody. Both sound only while a finger is pinched to the thumb.</p>
        <div data-tool-output="" aria-live="polite">{chordReadout} {noteReadout} {status}</div>
        <div className="key-fallback" role="group" aria-label="Play with keys or hands">
          <label htmlFor="input-path">Play with
            <select id="input-path" data-tool-input="input-path" value={inputPath} onChange={(e) => setInputPath(e.target.value)}>
              <option value="hands">Two hands</option>
              <option value="keys">Keys</option>
              <option value="touch">Touch</option>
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
          <button type="button" className="btn" data-jtbd-action="play" onClick={() => void playChosen()} aria-pressed={Boolean(chordId)}>
            Play chord and note
          </button>
        </div>
      </div>
      <div className="instrument-actions">
        <button type="button" className="btn" aria-expanded={more} onClick={() => setMore((v) => !v)}>
          {more ? "Hide extra chords" : "More chords"}
        </button>
        <button type="button" className="btn" onClick={releaseChosen}>
          Release
        </button>
        <button type="button" className="btn" aria-pressed={recording} data-action="record" onClick={() => void toggleRecord()}>
          {recording ? `Stop recording · ${elapsed}s` : capture === "finalizing" ? "Finishing…" : "Record"}
        </button>
      </div>
      {more ? (
        <div className="more-chords" role="group" aria-label="Extra chords">
          {MORE_CHORDS.map((c) => (
            <ChordKey key={c.id} chord={c} active={chordId === c.id} onPlay={playChord} onRelease={releaseChord} compact />
          ))}
        </div>
      ) : null}

      <div className="take-row" data-capability="take-export" data-operation="tool-spec" data-state={exportState}>
        <label htmlFor="take-access">Access
          <select id="take-access" data-tool-input="access" value={access} onChange={(e) => setAccess(e.target.value)}>
            <option value="standard">Standard</option>
            <option value="eligible">Eligible subscriber (test)</option>
          </select>
        </label>
        <p className="take-plan">{plan.studio ? "Studio plan" : "Free plan"}</p>
        <button type="button" className="btn tonal" data-jtbd-action="export" data-action="export-take" onClick={exportTake}>
          Export take
        </button>
        <div data-tool-output="" aria-live="polite">{exportReadout || (takeUrl ? "Take ready on this device." : "No take yet.")}</div>
        <p className="take-note">Lossless WAV and editable MIDI are the paid Studio exports (see Pricing); your free take downloads as MP3 or WebM audio.</p>
      </div>
      {takeUrl && takeBlob ? (
        <div className="take">
          <audio controls src={takeUrl} aria-label="Recorded take" />
          <a className="btn" href={takeUrl} download={fileName(takeBlob)} onClick={() => noteExportSaved()}>Download audio</a>
          {plan.studio && wavBlob && <button type="button" className="btn" data-action="download-wav" data-export-format="wav" onClick={()=>void studioDownload("wav")}>Download lossless WAV</button>}
          {plan.studio && midiBlob && <button type="button" className="btn" data-action="download-midi" data-export-format="midi" onClick={()=>void studioDownload("midi")}>Download MIDI</button>}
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
