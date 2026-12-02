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
