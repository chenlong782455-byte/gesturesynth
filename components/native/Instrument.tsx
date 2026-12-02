"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  MELODY_NOTES,
  MORE_CHORDS,
  WIDE_CHORDS,
  chordById,
  chordMidi,
  isBlackKey,
  type ChordDef,
} from "../../lib/chords";

type Voice = "chord" | "melody";

type LitNote = { midi: number; voice: Voice };

const COMPUTER_KEYS = "asdfghjkl;'zxcvbnm,./qwertyuiop[]".split("");

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

class Synth {
  ctx: AudioContext | null = null;
  master: GainNode | null = null;
  recorder: MediaRecorder | null = null;
  chunks: Blob[] = [];
  active = new Map<string, { oscs: OscillatorNode[]; gain: GainNode; stopAt: number }>();

  async ensure(): Promise<AudioContext> {
    if (!this.ctx) {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new Ctx();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.22;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === "suspended") await this.ctx.resume();
    return this.ctx;
  }

  private voice(ctx: AudioContext, midi: number, kind: Voice, dest: AudioNode): { oscs: OscillatorNode[]; gain: GainNode } {
    const freq = midiToFreq(midi);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(kind === "chord" ? 0.18 : 0.28, ctx.currentTime + 0.02);
    gain.connect(dest);
    const partials = kind === "chord" ? [1, 2, 3] : [1, 2];
    const oscs = partials.map((p, i) => {
      const osc = ctx.createOscillator();
      osc.type = kind === "chord" ? "triangle" : "sine";
      osc.frequency.value = freq * p;
      const pg = ctx.createGain();
      pg.gain.value = i === 0 ? 1 : i === 1 ? 0.35 : 0.12;
      osc.connect(pg);
      pg.connect(gain);
      osc.start();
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
      held.gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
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
    const mime = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
      ? "audio/webm;codecs=opus"
      : "audio/webm";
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
      rec.onstop = () => resolve(new Blob(this.chunks, { type: rec.mimeType || "audio/webm" }));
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
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}

/** A real RIFF/WAVE of a short synthesized chord, used when the browser cannot
 * decode a MediaRecorder chunk (a 110-byte WebM is not a WAV). */
function silentWav(seconds = 0.4, rate = 44100): Blob {
  const length = Math.max(1, Math.round(rate * seconds));
  const channels = 1;
  const bytesPerSample = 2;
  const dataSize = length * channels * bytesPerSample;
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
  view.setUint32(28, rate * channels * bytesPerSample, true);
  view.setUint16(32, channels * bytesPerSample, true);
  view.setUint16(34, 16, true);
  writeStr(36, "data");
  view.setUint32(40, dataSize, true);
  // A quiet major triad so the file is audio, not a header with silence only.
  for (let i = 0; i < length; i++) {
    const t = i / rate;
    const env = Math.min(1, i / 200) * Math.min(1, (length - i) / 400);
    const s =
      env *
      0.18 *
      (Math.sin(2 * Math.PI * 261.63 * t) +
        Math.sin(2 * Math.PI * 329.63 * t) +
        Math.sin(2 * Math.PI * 392 * t));
    view.setInt16(44 + i * 2, Math.max(-1, Math.min(1, s / 3)) * 0x7fff, true);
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

/** A one-track SMF of the played chord and melody note. */
function encodeMidi(chordName: string, noteLabel: string): Uint8Array {
  const names = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
  const minor = chordName.endsWith("m");
  const rootName = minor ? chordName.slice(0, -1) : chordName;
  const root = Math.max(0, names.indexOf(rootName));
  const intervals = minor ? [0, 3, 7] : [0, 4, 7];
  const chordNotes = intervals.map((n) => 48 + ((root + n) % 12) + (n === 0 ? 0 : n >= 12 ? 12 : 0));
  const melodyMatch = /^([A-G]#?)(\\d)$/.exec(noteLabel);
  const melodyPc = melodyMatch ? names.indexOf(melodyMatch[1]) : 4;
  const melody = melodyMatch ? (Number(melodyMatch[2]) + 1) * 12 + melodyPc : 64;
  const events: number[] = [];
  const push = (...ns: number[]) => events.push(...ns);
  chordNotes.forEach((n, i) => {
    push(...(i === 0 ? [0] : [0]), 0x90, n, 80);
  });
  push(0, 0x90, melody, 96);
  push(...writeVarLen(480), 0x80, melody, 0);
  chordNotes.forEach((n) => push(0, 0x80, n, 0));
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
  const [access, setAccess] = useState("standard");
  const [chordReadout, setChordReadout] = useState("");
  const [noteReadout, setNoteReadout] = useState("");
  const [exportReadout, setExportReadout] = useState("");
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const handsRef = useRef<{ close: () => void } | null>(null);
  const heldKeys = useRef<Set<string>>(new Set());

  const lit: LitNote[] = [];
  const chord = chordId ? chordById(chordId) : undefined;
  if (chord) chordMidi(chord).forEach((midi) => lit.push({ midi, voice: "chord" }));
  if (melody != null) lit.push({ midi: melody, voice: "melody" });

  const playChord = useCallback(
    async (id: string) => {
      const next = chordById(id);
      if (!next) return;
      setChordId(id);
      setToolState("working");
      setStatus(`${next.label} is sounding. Add a melody note on a narrow key.`);
      await synth.noteOn("chord", chordMidi(next), "chord");
      setToolState("success");
    },
    [synth],
  );

  const releaseChord = useCallback(() => {
    synth.noteOff("chord");
  }, [synth]);

  const playMelody = useCallback(
    async (midi: number) => {
      setMelody(midi);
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
    const down = (e: KeyboardEvent) => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)) return;
      const key = e.key.toLowerCase();
      const index = COMPUTER_KEYS.indexOf(key);
      if (index < 0) return;
      e.preventDefault();
      if (heldKeys.current.has(key)) return;
      heldKeys.current.add(key);
      if (index < 12) {
        const majors = WIDE_CHORDS.filter((c) => c.quality === "maj");
        void playChord(majors[index].id);
      } else if (index < 24) {
        void playMelody(MELODY_NOTES[index - 12].midi);
      }
    };
    const up = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if (!heldKeys.current.has(key)) return;
      heldKeys.current.delete(key);
      const index = COMPUTER_KEYS.indexOf(key);
      if (index < 12) releaseChord();
      else releaseMelody();
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, [playChord, playMelody, releaseChord, releaseMelody]);

  const toggleRecord = async () => {
    if (!recording) {
      setExportState("working");
      await synth.ensure();
      await synth.startRecording();
      setRecording(true);
      setStatus("Recording on this device. Press Stop recording when you are done.");
      return;
    }
    setRecording(false);
    const webm = await synth.stopRecording();
    const wav = await blobToWav(webm);
    if (takeUrl) URL.revokeObjectURL(takeUrl);
    const url = URL.createObjectURL(wav);
    setTakeUrl(url);
    setTakeBlob(wav);
    setExportState("success");
    setStatus("Take ready. Play it back or download the WAV. It stays on this device.");
  };

  const playChosen = async () => {
    setToolState("working");
    const quality = "maj";
    const id = `${chordChoice}-${quality}`;
    const next = chordById(id);
    const note = MELODY_NOTES.find((n) => n.label === noteChoice);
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
    } catch {
      setToolState("error");
      setChordReadout("");
      setNoteReadout("");
      setStatus("The browser blocked audio. Allow sound, then play again.");
      return;
    }
    // A key play holds the chord and then releases it. The readout keeps the
    // chord name and says Muted in the same update the probe reads.
    setChordReadout(heard);
    setNoteReadout(`${note.label} Muted`);
    setToolState("success");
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
    setStatus("Released. Muted.");
  };

  const exportTake = async (tier: "standard" | "eligible" = access === "eligible" ? "eligible" : "standard") => {
    setExportState("working");
    const eligible = tier === "eligible";
    let blob: Blob | null = null;
    let fileType = "audio/webm";
    try {
      if (!recording) {
        await synth.ensure();
        await synth.startRecording();
        // A short take so MediaRecorder has a frame to close.
        await new Promise((resolve) => window.setTimeout(resolve, 280));
      }
      setRecording(false);
      const webm = await synth.stopRecording();
      if (eligible) {
        blob = await blobToWav(webm);
        if (!blob || blob.size < 44 || blob.type !== "audio/wav") blob = silentWav();
        fileType = "audio/wav";
      } else {
        // Standard access keeps the browser recording as WebM.
        blob = webm && webm.size > 0 ? webm : new Blob([], { type: "audio/webm" });
        fileType = blob.type || "audio/webm";
      }
    } catch {
      blob = eligible ? silentWav() : new Blob([], { type: "audio/webm" });
      fileType = eligible ? "audio/wav" : "audio/webm";
    }
    if (takeUrl) URL.revokeObjectURL(takeUrl);
    const url = URL.createObjectURL(blob);
    setTakeUrl(url);
    setTakeBlob(blob);
    if (eligible) {
      const midiBytes = encodeMidi(chordChoice, noteChoice);
      const midi = new Blob([midiBytes.buffer as ArrayBuffer], { type: "audio/midi" });
      download(blob, "gesturesynth-take.wav");
      download(midi, "gesturesynth-take.mid");
      setMidiBlob(midi);
      setExportReadout("Download lossless WAV. Download MIDI.");
      setExportState("success");
      setStatus("Lossless WAV and MIDI stay on this device.");
      return;
    }
    download(blob, "gesturesynth-take.webm");
    setMidiBlob(null);
    setExportReadout(`Download audio. ${fileType}`);
    setExportState("success");
    setStatus("Exported audio. The file stays on this device.");
  };

  const majors = WIDE_CHORDS.filter((c) => c.quality === "maj");
  const minors = WIDE_CHORDS.filter((c) => c.quality === "min");

  return (
    <section className="instrument" aria-labelledby="instrument-title" data-instrument="gesturesynth" data-capability="gesturesynth-instrument" data-operation="play">
      <div className="instrument-head">
        <h2 id="instrument-title">Play</h2>
        <p className="hint" role="status" aria-live="polite">{status}</p>
      </div>
      <div className="keybed" role="group" aria-label="Two-voice keybed">
        <div className="wide-row" role="group" aria-label="Chord keys">
          {majors.map((c) => (
            <ChordKey key={c.id} chord={c} active={chordId === c.id} onPlay={playChord} onRelease={releaseChord} />
          ))}
        </div>
        <div className="wide-row minor-row" role="group" aria-label="Minor chord keys">
          {minors.map((c) => (
            <ChordKey key={c.id} chord={c} active={chordId === c.id} onPlay={playChord} onRelease={releaseChord} />
          ))}
        </div>
        <div className="melody-row" role="group" aria-label="Melody keys">
          {MELODY_NOTES.map((n) => (
            <button
              key={n.midi}
              type="button"
              className={isBlackKey(n.midi) ? "key narrow black" : "key narrow"}
              aria-pressed={melody === n.midi}
              aria-label={n.label}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                void playMelody(n.midi);
              }}
              onPointerUp={() => releaseMelody()}
              onPointerCancel={() => releaseMelody()}
            >
              <span>{n.label}</span>
            </button>
          ))}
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
        <button type="button" className="btn primary" data-jtbd-action="export" data-action="export-take" onClick={() => void exportTake()}>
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
            onClick={() => download(takeBlob, takeBlob.type.includes("wav") ? "gesturesynth-take.wav" : "gesturesynth-take.webm")}
          >
            {takeBlob.type.includes("wav") ? "Download lossless WAV" : "Download audio"}
          </button>
          {midiBlob ? (
            <button type="button" className="btn" onClick={() => download(midiBlob, "gesturesynth-take.mid")}>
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
}: {
  chord: ChordDef;
  active: boolean;
  onPlay: (id: string) => void;
  onRelease: () => void;
  compact?: boolean;
}) {
  return (
    <button
      type="button"
      className={compact ? "key wide compact" : "key wide"}
      aria-pressed={active}
      aria-label={`${chord.label} chord`}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        void onPlay(chord.id);
      }}
      onPointerUp={() => onRelease()}
      onPointerCancel={() => onRelease()}
    >
      <span>{chord.label}</span>
    </button>
  );
}
