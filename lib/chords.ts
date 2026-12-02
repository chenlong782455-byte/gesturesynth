/** Chord and note tables for the two-voice keybed. Intervals are semitones
 *  from the root. Major and minor triads are the default voicing; sevenths
 *  and suspended chords are the optional palette. */

export type ChordQuality = "maj" | "min" | "7" | "maj7" | "min7" | "sus2" | "sus4" | "dim";

export type ChordDef = {
  id: string;
  label: string;
  quality: ChordQuality;
  intervals: number[];
};

export const NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"] as const;
export type NoteName = (typeof NOTE_NAMES)[number];

export const QUALITY_INTERVALS: Record<ChordQuality, number[]> = {
  maj: [0, 4, 7],
  min: [0, 3, 7],
  "7": [0, 4, 7, 10],
  maj7: [0, 4, 7, 11],
  min7: [0, 3, 7, 10],
  sus2: [0, 2, 7],
  sus4: [0, 5, 7],
  dim: [0, 3, 6],
};

export const QUALITY_LABEL: Record<ChordQuality, string> = {
  maj: "major",
  min: "minor",
  "7": "dominant 7",
  maj7: "major 7",
  min7: "minor 7",
  sus2: "sus2",
  sus4: "sus4",
  dim: "diminished",
};

/** Twelve wide keys, C through B, major and minor as the default palette. */
export const WIDE_CHORDS: ChordDef[] = NOTE_NAMES.flatMap((name, root) => {
  const qualities: ChordQuality[] = ["maj", "min"];
  return qualities.map((quality) => ({
    id: `${name}-${quality}`,
    label: quality === "maj" ? name : `${name}m`,
    quality,
    intervals: QUALITY_INTERVALS[quality].map((n) => n + root),
  }));
});

/** Optional palette shown when the visitor opens More chords. */
export const MORE_CHORDS: ChordDef[] = NOTE_NAMES.flatMap((name, root) => {
  const qualities: ChordQuality[] = ["7", "maj7", "min7", "sus2", "sus4"];
  return qualities.map((quality) => ({
    id: `${name}-${quality}`,
    label: `${name}${quality === "7" ? "7" : quality === "maj7" ? "maj7" : quality === "min7" ? "m7" : quality}`,
    quality,
    intervals: QUALITY_INTERVALS[quality].map((n) => n + root),
  }));
});

/** Two octaves of narrow melody keys, C4 through B5. MIDI note numbers. */
export const MELODY_NOTES: { midi: number; label: string }[] = Array.from({ length: 24 }, (_, i) => {
  const midi = 60 + i;
  const name = NOTE_NAMES[midi % 12];
  const octave = Math.floor(midi / 12) - 1;
  return { midi, label: `${name}${octave}` };
});

export function chordById(id: string): ChordDef | undefined {
  return WIDE_CHORDS.find((c) => c.id === id) ?? MORE_CHORDS.find((c) => c.id === id);
}

/** MIDI note numbers for a chord voiced around C3 so it sits under the melody. */
export function chordMidi(chord: ChordDef, bassMidi = 48): number[] {
  const rootPc = chord.intervals[0] % 12;
  return chord.intervals.map((semi, i) => {
    const pc = ((semi % 12) + 12) % 12;
    let note = bassMidi + ((pc - (bassMidi % 12) + 12) % 12);
    if (i > 0 && note <= bassMidi) note += 12;
    if (i === 0) note = bassMidi + ((rootPc - (bassMidi % 12) + 12) % 12);
    return note;
  });
}

export function isBlackKey(midi: number): boolean {
  return [1, 3, 6, 8, 10].includes(midi % 12);
}

/**
 * Physical computer keys, matched by KeyboardEvent.code so a Chinese input
 * method still hits the key printed with that character.
 * Letters play that letter's note. Digit row plays the sharps. The bottom
 * row and Q–T play major chords, never melody, so both can be held together.
 */
export const MELODY_KEY: Record<string, number> = {
  KeyC: 60,
  KeyD: 62,
  KeyE: 64,
  KeyF: 65,
  KeyG: 67,
  KeyA: 69,
  KeyB: 71,
  Digit2: 61,
  Digit3: 63,
  Digit5: 66,
  Digit6: 68,
  Digit7: 70,
};

/** Same physical keys, one octave up, when Shift is held. All inside MELODY_NOTES. */
export const MELODY_KEY_SHIFT: Record<string, number> = {
  KeyC: 72,
  KeyD: 74,
  KeyE: 76,
  KeyF: 77,
  KeyG: 79,
  KeyA: 81,
  KeyB: 83,
  Digit2: 73,
  Digit3: 75,
  Digit5: 78,
  Digit6: 80,
  Digit7: 82,
};

/** Major chords only. Minor keys stay pointer-only. */
export const MAJOR_CHORD_KEY: Record<string, string> = {
  KeyZ: "C-maj",
  KeyX: "D-maj",
  KeyV: "E-maj",
  KeyN: "F-maj",
  KeyM: "G-maj",
  Comma: "A-maj",
  Period: "B-maj",
  KeyQ: "C#-maj",
  KeyW: "D#-maj",
  KeyY: "F#-maj",
  KeyR: "G#-maj",
  KeyT: "A#-maj",
};

/** Character printed on a computer-playable key. The mark is the key that fires it. */
export const KEY_MARK: Record<string, string> = {
  "C-maj": "Z",
  "D-maj": "X",
  "E-maj": "V",
  "F-maj": "N",
  "G-maj": "M",
  "A-maj": ",",
  "B-maj": ".",
  "C#-maj": "Q",
  "D#-maj": "W",
  "F#-maj": "Y",
  "G#-maj": "R",
  "A#-maj": "T",
  "60": "C",
  "62": "D",
  "64": "E",
  "65": "F",
  "67": "G",
  "69": "A",
  "71": "B",
  "61": "2",
  "63": "3",
  "66": "5",
  "68": "6",
  "70": "7",
  "72": "⇧C",
  "74": "⇧D",
  "76": "⇧E",
  "77": "⇧F",
  "79": "⇧G",
  "81": "⇧A",
  "83": "⇧B",
  "73": "⇧2",
  "75": "⇧3",
  "78": "⇧5",
  "80": "⇧6",
  "82": "⇧7",
};

export function keyMarkForChord(id: string): string | null {
  return KEY_MARK[id] ?? null;
}

export function keyMarkForMidi(midi: number): string | null {
  return KEY_MARK[String(midi)] ?? null;
}

/** Major chord bound to this physical key, or null. Melody codes are not here. */
export function chordForCode(code: string): ChordDef | null {
  const id = MAJOR_CHORD_KEY[code];
  if (!id) return null;
  return WIDE_CHORDS.find((c) => c.id === id) ?? null;
}

/**
 * Melody note for this physical key. Shift raises it one octave.
 * A code bound to a major chord never returns a melody note.
 */
export function melodyForCode(code: string, shift: boolean): number | null {
  if (MAJOR_CHORD_KEY[code]) return null;
  const table = shift ? MELODY_KEY_SHIFT : MELODY_KEY;
  const midi = table[code];
  if (midi == null) return null;
  return MELODY_NOTES.some((n) => n.midi === midi) ? midi : null;
}

/** Pitch class of a chord root, from its id ("C#-maj" → 1). */
export function chordRootPc(id: string): number {
  const name = id.split("-")[0] ?? "C";
  const i = NOTE_NAMES.indexOf(name as NoteName);
  return i < 0 ? 0 : i;
}

export function isBlackPc(pc: number): boolean {
  return [1, 3, 6, 8, 10].includes(((pc % 12) + 12) % 12);
}
