// src/utils/chords.ts
//
// Foundational open & beginner-friendly basic major chords (C, D, E, F, G, A, B)
// oriented identically to the main horizontal fretboard:
//   displayStringIdx 0 = high e (1st, thinnest, top of screen)
//   displayStringIdx 5 = low E  (6th, thickest, bottom of screen)

import { TUNINGS } from './music'

export type BasicChordId = 'C' | 'D' | 'E' | 'F' | 'G' | 'A' | 'B'

export type ChordDisplayMode = 'fingers' | 'notes'

export type ChordToneRole = 'root' | 'third' | 'fifth'

export type ChordFinger = 1 | 2 | 3 | 4

export type ChordStringSlot =
  | {
      kind: 'muted'
      displayStringIdx: number
    }
  | {
      kind: 'open'
      displayStringIdx: number
      fret: 0
      midi: number
      note: string
      role: ChordToneRole
    }
  | {
      kind: 'fretted'
      displayStringIdx: number
      fret: number
      finger: ChordFinger
      midi: number
      note: string
      role: ChordToneRole
    }

export type ChordBarreSpec = {
  fret: number
  finger: ChordFinger
  /** Inclusive top-to-bottom displayStringIdx range (0 = high e ... 5 = low E) */
  fromStringIdx: number
  toStringIdx: number
}

export type ChordVoicingDef = {
  id: string
  label: string
  /** High-to-low display strings [e, B, G, D, A, E] */
  strings: readonly ChordStringSlot[]
  barre?: ChordBarreSpec
  tip: string
}

export type BasicChordDef = {
  id: BasicChordId
  name: string
  /** Chord formula note names in R - 3 - 5 order */
  formulaNotes: readonly [string, string, string]
  voicings: readonly ChordVoicingDef[]
}

const STD_MIDIS_HIGH_TO_LOW = TUNINGS.standard.midiLowToHigh.slice().reverse()

type RawStringInput =
  | 'x'
  | { fret: 0; note: string; role: ChordToneRole }
  | { fret: number; finger: ChordFinger; note: string; role: ChordToneRole }

function buildSlots(
  inputsHighToLow: readonly [
    RawStringInput,
    RawStringInput,
    RawStringInput,
    RawStringInput,
    RawStringInput,
    RawStringInput,
  ],
): readonly ChordStringSlot[] {
  return inputsHighToLow.map((spec, displayStringIdx) => {
    if (spec === 'x') {
      return { kind: 'muted', displayStringIdx }
    }
    const midi = STD_MIDIS_HIGH_TO_LOW[displayStringIdx] + spec.fret
    if (!('finger' in spec)) {
      return {
        kind: 'open',
        displayStringIdx,
        fret: 0,
        midi,
        note: spec.note,
        role: spec.role,
      }
    }
    return {
      kind: 'fretted',
      displayStringIdx,
      fret: spec.fret,
      finger: spec.finger,
      midi,
      note: spec.note,
      role: spec.role,
    }
  })
}

export const BASIC_CHORDS: readonly BasicChordDef[] = [
  {
    id: 'C',
    name: 'C Major',
    formulaNotes: ['C', 'E', 'G'],
    voicings: [
      {
        id: 'C-open',
        label: 'Open',
        strings: buildSlots([
          { fret: 0, note: 'E', role: 'third' },
          { fret: 1, finger: 1, note: 'C', role: 'root' },
          { fret: 0, note: 'G', role: 'fifth' },
          { fret: 2, finger: 2, note: 'E', role: 'third' },
          { fret: 3, finger: 3, note: 'C', role: 'root' },
          'x',
        ]),
        tip: 'Arch your fingers so the open G and high e strings ring cleanly — skip the thickest E string.',
      },
    ],
  },
  {
    id: 'D',
    name: 'D Major',
    formulaNotes: ['D', 'F#', 'A'],
    voicings: [
      {
        id: 'D-open',
        label: 'Open',
        strings: buildSlots([
          { fret: 2, finger: 2, note: 'F#', role: 'third' },
          { fret: 3, finger: 3, note: 'D', role: 'root' },
          { fret: 2, finger: 1, note: 'A', role: 'fifth' },
          { fret: 0, note: 'D', role: 'root' },
          'x',
          'x',
        ]),
        tip: 'Strum only the top 4 strings starting from the open D string — skip the low E and A strings.',
      },
    ],
  },
  {
    id: 'E',
    name: 'E Major',
    formulaNotes: ['E', 'G#', 'B'],
    voicings: [
      {
        id: 'E-open',
        label: 'Open',
        strings: buildSlots([
          { fret: 0, note: 'E', role: 'root' },
          { fret: 0, note: 'B', role: 'fifth' },
          { fret: 1, finger: 1, note: 'G#', role: 'third' },
          { fret: 2, finger: 3, note: 'E', role: 'root' },
          { fret: 2, finger: 2, note: 'B', role: 'fifth' },
          { fret: 0, note: 'E', role: 'root' },
        ]),
        tip: 'Strum all 6 strings! Keep finger 1 curled on the G string so the open B and high e strings ring out.',
      },
    ],
  },
  {
    id: 'F',
    name: 'F Major',
    formulaNotes: ['F', 'A', 'C'],
    voicings: [
      {
        id: 'F-easy',
        label: 'Easy',
        strings: buildSlots([
          { fret: 1, finger: 1, note: 'F', role: 'root' },
          { fret: 1, finger: 1, note: 'C', role: 'fifth' },
          { fret: 2, finger: 2, note: 'A', role: 'third' },
          { fret: 3, finger: 3, note: 'F', role: 'root' },
          'x',
          'x',
        ]),
        barre: { fret: 1, finger: 1, fromStringIdx: 0, toStringIdx: 1 },
        tip: 'Beginner-friendly 4-string F: flatten finger 1 across the top two strings (e & B) at fret 1.',
      },
      {
        id: 'F-barre',
        label: 'Full Barre',
        strings: buildSlots([
          { fret: 1, finger: 1, note: 'F', role: 'root' },
          { fret: 1, finger: 1, note: 'C', role: 'fifth' },
          { fret: 2, finger: 2, note: 'A', role: 'third' },
          { fret: 3, finger: 4, note: 'F', role: 'root' },
          { fret: 3, finger: 3, note: 'C', role: 'fifth' },
          { fret: 1, finger: 1, note: 'F', role: 'root' },
        ]),
        barre: { fret: 1, finger: 1, fromStringIdx: 0, toStringIdx: 5 },
        tip: 'Classic full barre across fret 1: roll finger 1 slightly onto its bony side and squeeze against your thumb.',
      },
    ],
  },
  {
    id: 'G',
    name: 'G Major',
    formulaNotes: ['G', 'B', 'D'],
    voicings: [
      {
        id: 'G-open',
        label: 'Open',
        strings: buildSlots([
          { fret: 3, finger: 3, note: 'G', role: 'root' },
          { fret: 0, note: 'B', role: 'third' },
          { fret: 0, note: 'G', role: 'root' },
          { fret: 0, note: 'D', role: 'fifth' },
          { fret: 2, finger: 1, note: 'B', role: 'third' },
          { fret: 3, finger: 2, note: 'G', role: 'root' },
        ]),
        tip: 'Strum all 6 strings! Middle finger (2) on low E, index (1) on A, and ring (3) on high e.',
      },
    ],
  },
  {
    id: 'A',
    name: 'A Major',
    formulaNotes: ['A', 'C#', 'E'],
    voicings: [
      {
        id: 'A-open',
        label: 'Open',
        strings: buildSlots([
          { fret: 0, note: 'E', role: 'fifth' },
          { fret: 2, finger: 3, note: 'C#', role: 'third' },
          { fret: 2, finger: 2, note: 'A', role: 'root' },
          { fret: 2, finger: 1, note: 'E', role: 'fifth' },
          { fret: 0, note: 'A', role: 'root' },
          'x',
        ]),
        tip: 'Tuck fingers 1, 2, and 3 tightly side-by-side inside fret 2 — strum from the open A string down.',
      },
    ],
  },
  {
    id: 'B',
    name: 'B Major',
    formulaNotes: ['B', 'D#', 'F#'],
    voicings: [
      {
        id: 'B-easy',
        label: 'Easy',
        strings: buildSlots([
          { fret: 2, finger: 1, note: 'F#', role: 'fifth' },
          { fret: 4, finger: 4, note: 'D#', role: 'third' },
          { fret: 4, finger: 3, note: 'B', role: 'root' },
          { fret: 4, finger: 2, note: 'F#', role: 'fifth' },
          'x',
          'x',
        ]),
        tip: 'No full barre needed! Place finger 1 on high e (fret 2) and stack fingers 2–4 on fret 4; strum top 4 strings.',
      },
      {
        id: 'B-barre',
        label: 'Full Barre',
        strings: buildSlots([
          { fret: 2, finger: 1, note: 'F#', role: 'fifth' },
          { fret: 4, finger: 4, note: 'D#', role: 'third' },
          { fret: 4, finger: 3, note: 'B', role: 'root' },
          { fret: 4, finger: 2, note: 'F#', role: 'fifth' },
          { fret: 2, finger: 1, note: 'B', role: 'root' },
          'x',
        ]),
        barre: { fret: 2, finger: 1, fromStringIdx: 0, toStringIdx: 4 },
        tip: 'A-shape barre at fret 2: finger 1 bars strings 1–5 while skipping the thickest E string.',
      },
    ],
  },
] as const

export const FINGER_NAMES: Readonly<Record<ChordFinger, string>> = {
  1: 'Index',
  2: 'Middle',
  3: 'Ring',
  4: 'Pinky',
} as const

export function getBasicChord(id: BasicChordId): BasicChordDef {
  return BASIC_CHORDS.find((c) => c.id === id) ?? BASIC_CHORDS[0]
}

/**
 * Returns playable chord notes ordered from lowest pitch (thickest string) to highest pitch
 * for realistic down-strumming and arpeggiation.
 */
export function getStrumNotesLowToHigh(voicing: ChordVoicingDef): Array<{
  displayStringIdx: number
  midi: number
  note: string
  fret: number
}> {
  return voicing.strings
    .filter(
      (s): s is Exclude<ChordStringSlot, { kind: 'muted' }> =>
        s.kind !== 'muted',
    )
    .slice()
    .reverse()
    .map((s) => ({
      displayStringIdx: s.displayStringIdx,
      midi: s.midi,
      note: s.note,
      fret: s.fret,
    }))
}
