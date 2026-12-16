// src/utils/chords.ts
//
// Full Guitar Chord Engine — horizontal orientation matching Fretboard.tsx:
//   displayStringIdx 0 = high e (1st, thinnest, top of screen)
//   displayStringIdx 5 = low E  (6th, thickest, bottom of screen)
//
// Supports:
//   - Beginner open Basic Chords (C, D, E, F, G, A, B)
//   - CAGED & movable neck positions walking all the way up to fret 15+
//   - 12 chromatic roots x 23 chord qualities (triads, sus, 6ths, 7ths, add9, m7add9, maj9, 9, 7#9, 7b9, m11, 13)

import { TUNINGS } from './music'

export type BasicChordId = 'C' | 'D' | 'E' | 'F' | 'G' | 'A' | 'B'

export type ChordRootId =
  'C' | 'Db' | 'D' | 'Eb' | 'E' | 'F' | 'F#' | 'G' | 'Ab' | 'A' | 'Bb' | 'B'

export type ChordQualityCategory = 'triads' | 'sevenths' | 'extended'

export type ChordQualityId =
  | 'major'
  | 'minor'
  | 'power'
  | 'sus2'
  | 'sus4'
  | 'aug'
  | 'dim'
  | 'dom7'
  | 'maj7'
  | 'min7'
  | 'm7b5'
  | 'dim7'
  | 'six'
  | 'min6'
  | 'add9'
  | 'madd9'
  | 'm7add9'
  | 'maj9'
  | 'dom9'
  | 'dom7sharp9'
  | 'dom7flat9'
  | 'min11'
  | 'dom13'

export type NeckZoneId = 'all' | 'open' | 'low' | 'mid' | 'high'

export type ChordDisplayMode = 'fingers' | 'notes'

export type ChordToneRole = 'root' | 'third' | 'fifth' | 'seventh' | 'extension'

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
      interval: string
      role: ChordToneRole
    }
  | {
      kind: 'fretted'
      displayStringIdx: number
      fret: number
      finger: ChordFinger
      midi: number
      note: string
      interval: string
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
  shapeName: string
  minFret: number
  maxFret: number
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

export type ChordRootDef = {
  id: ChordRootId
  label: string
  shortLabel: string
  chroma: number
  useFlats: boolean
}

export const CHORD_ROOTS: readonly ChordRootDef[] = [
  { id: 'C', label: 'C', shortLabel: 'C', chroma: 0, useFlats: true },
  { id: 'Db', label: 'C# / Db', shortLabel: 'Db', chroma: 1, useFlats: true },
  { id: 'D', label: 'D', shortLabel: 'D', chroma: 2, useFlats: false },
  { id: 'Eb', label: 'D# / Eb', shortLabel: 'Eb', chroma: 3, useFlats: true },
  { id: 'E', label: 'E', shortLabel: 'E', chroma: 4, useFlats: false },
  { id: 'F', label: 'F', shortLabel: 'F', chroma: 5, useFlats: true },
  { id: 'F#', label: 'F# / Gb', shortLabel: 'F#', chroma: 6, useFlats: false },
  { id: 'G', label: 'G', shortLabel: 'G', chroma: 7, useFlats: false },
  { id: 'Ab', label: 'G# / Ab', shortLabel: 'Ab', chroma: 8, useFlats: true },
  { id: 'A', label: 'A', shortLabel: 'A', chroma: 9, useFlats: false },
  { id: 'Bb', label: 'A# / Bb', shortLabel: 'Bb', chroma: 10, useFlats: true },
  { id: 'B', label: 'B', shortLabel: 'B', chroma: 11, useFlats: false },
] as const

export type ChordQualityDef = {
  id: ChordQualityId
  name: string
  symbol: string
  category: ChordQualityCategory
  /** Semitone offsets shown in the chord formula chips */
  formulaSemitones: readonly number[]
  /** Semitones that MUST appear in every valid voicing */
  requiredSemitones: readonly number[]
  /** All semitones permitted in a voicing of this quality */
  allowedSemitones: readonly number[]
}

export const CHORD_QUALITIES: readonly ChordQualityDef[] = [
  // Triads & Suspended
  {
    id: 'major',
    name: 'Major',
    symbol: '',
    category: 'triads',
    formulaSemitones: [0, 4, 7],
    requiredSemitones: [0, 4, 7],
    allowedSemitones: [0, 4, 7],
  },
  {
    id: 'minor',
    name: 'Minor',
    symbol: 'm',
    category: 'triads',
    formulaSemitones: [0, 3, 7],
    requiredSemitones: [0, 3, 7],
    allowedSemitones: [0, 3, 7],
  },
  {
    id: 'power',
    name: 'Power (5)',
    symbol: '5',
    category: 'triads',
    formulaSemitones: [0, 7],
    requiredSemitones: [0, 7],
    allowedSemitones: [0, 7],
  },
  {
    id: 'sus2',
    name: 'Sus2',
    symbol: 'sus2',
    category: 'triads',
    formulaSemitones: [0, 2, 7],
    requiredSemitones: [0, 2, 7],
    allowedSemitones: [0, 2, 7],
  },
  {
    id: 'sus4',
    name: 'Sus4',
    symbol: 'sus4',
    category: 'triads',
    formulaSemitones: [0, 5, 7],
    requiredSemitones: [0, 5, 7],
    allowedSemitones: [0, 5, 7],
  },
  {
    id: 'aug',
    name: 'Augmented',
    symbol: 'aug',
    category: 'triads',
    formulaSemitones: [0, 4, 8],
    requiredSemitones: [0, 4, 8],
    allowedSemitones: [0, 4, 8],
  },
  {
    id: 'dim',
    name: 'Diminished',
    symbol: 'dim',
    category: 'triads',
    formulaSemitones: [0, 3, 6],
    requiredSemitones: [0, 3, 6],
    allowedSemitones: [0, 3, 6],
  },

  // Sevenths & Sixths
  {
    id: 'dom7',
    name: 'Dominant 7',
    symbol: '7',
    category: 'sevenths',
    formulaSemitones: [0, 4, 7, 10],
    requiredSemitones: [0, 4, 10],
    allowedSemitones: [0, 4, 7, 10],
  },
  {
    id: 'maj7',
    name: 'Major 7',
    symbol: 'maj7',
    category: 'sevenths',
    formulaSemitones: [0, 4, 7, 11],
    requiredSemitones: [0, 4, 11],
    allowedSemitones: [0, 4, 7, 11],
  },
  {
    id: 'min7',
    name: 'Minor 7',
    symbol: 'm7',
    category: 'sevenths',
    formulaSemitones: [0, 3, 7, 10],
    requiredSemitones: [0, 3, 10],
    allowedSemitones: [0, 3, 7, 10],
  },
  {
    id: 'm7b5',
    name: 'Half-Dim (m7b5)',
    symbol: 'm7b5',
    category: 'sevenths',
    formulaSemitones: [0, 3, 6, 10],
    requiredSemitones: [0, 3, 6, 10],
    allowedSemitones: [0, 3, 6, 10],
  },
  {
    id: 'dim7',
    name: 'Diminished 7',
    symbol: 'dim7',
    category: 'sevenths',
    formulaSemitones: [0, 3, 6, 9],
    requiredSemitones: [0, 3, 6, 9],
    allowedSemitones: [0, 3, 6, 9],
  },
  {
    id: 'six',
    name: 'Major 6',
    symbol: '6',
    category: 'sevenths',
    formulaSemitones: [0, 4, 7, 9],
    requiredSemitones: [0, 4, 9],
    allowedSemitones: [0, 4, 7, 9],
  },
  {
    id: 'min6',
    name: 'Minor 6',
    symbol: 'm6',
    category: 'sevenths',
    formulaSemitones: [0, 3, 7, 9],
    requiredSemitones: [0, 3, 9],
    allowedSemitones: [0, 3, 7, 9],
  },

  // Extended & Jazz Color
  {
    id: 'add9',
    name: 'Add9',
    symbol: 'add9',
    category: 'extended',
    formulaSemitones: [0, 4, 7, 2],
    requiredSemitones: [0, 4, 2],
    allowedSemitones: [0, 2, 4, 7],
  },
  {
    id: 'madd9',
    name: 'Minor add9',
    symbol: 'm(add9)',
    category: 'extended',
    formulaSemitones: [0, 3, 7, 2],
    requiredSemitones: [0, 3, 2],
    allowedSemitones: [0, 2, 3, 7],
  },
  {
    id: 'm7add9',
    name: 'Minor 7 add9 (m9)',
    symbol: 'm7add9',
    category: 'extended',
    formulaSemitones: [0, 3, 7, 10, 2],
    requiredSemitones: [0, 3, 10, 2],
    allowedSemitones: [0, 2, 3, 7, 10],
  },
  {
    id: 'maj9',
    name: 'Major 9',
    symbol: 'maj9',
    category: 'extended',
    formulaSemitones: [0, 4, 7, 11, 2],
    requiredSemitones: [0, 4, 11, 2],
    allowedSemitones: [0, 2, 4, 7, 11],
  },
  {
    id: 'dom9',
    name: 'Dominant 9',
    symbol: '9',
    category: 'extended',
    formulaSemitones: [0, 4, 7, 10, 2],
    requiredSemitones: [0, 4, 10, 2],
    allowedSemitones: [0, 2, 4, 7, 10],
  },
  {
    id: 'dom7sharp9',
    name: '7#9 (Hendrix)',
    symbol: '7#9',
    category: 'extended',
    formulaSemitones: [0, 4, 10, 3],
    requiredSemitones: [0, 4, 10, 3],
    allowedSemitones: [0, 3, 4, 7, 10],
  },
  {
    id: 'dom7flat9',
    name: '7b9',
    symbol: '7b9',
    category: 'extended',
    formulaSemitones: [0, 4, 10, 1],
    requiredSemitones: [0, 4, 10, 1],
    allowedSemitones: [0, 1, 4, 7, 10],
  },
  {
    id: 'min11',
    name: 'Minor 11',
    symbol: 'm11',
    category: 'extended',
    formulaSemitones: [0, 3, 10, 5],
    requiredSemitones: [0, 3, 10, 5],
    allowedSemitones: [0, 3, 5, 7, 10],
  },
  {
    id: 'dom13',
    name: 'Dominant 13',
    symbol: '13',
    category: 'extended',
    formulaSemitones: [0, 4, 10, 9],
    requiredSemitones: [0, 4, 10, 9],
    allowedSemitones: [0, 2, 4, 7, 9, 10],
  },
] as const

export type NeckZoneDef = {
  id: NeckZoneId
  label: string
  shortLabel: string
  targetFret: number
  minBound: number
  maxBound: number
}

export const NECK_ZONES: readonly NeckZoneDef[] = [
  {
    id: 'open',
    label: 'Open (0–4)',
    shortLabel: 'Open',
    targetFret: 1,
    minBound: 0,
    maxBound: 4,
  },
  {
    id: 'low',
    label: 'Frets 3–7',
    shortLabel: '3–7',
    targetFret: 5,
    minBound: 3,
    maxBound: 7,
  },
  {
    id: 'mid',
    label: 'Frets 7–11',
    shortLabel: '7–11',
    targetFret: 9,
    minBound: 7,
    maxBound: 11,
  },
  {
    id: 'high',
    label: 'Frets 10–15',
    shortLabel: '10–15',
    targetFret: 12,
    minBound: 10,
    maxBound: 15,
  },
] as const

export const FINGER_NAMES: Readonly<Record<ChordFinger, string>> = {
  1: 'Index',
  2: 'Middle',
  3: 'Ring',
  4: 'Pinky',
} as const

const STD_MIDIS_HIGH_TO_LOW = TUNINGS.standard.midiLowToHigh.slice().reverse()
const SHARP_NOTES = [
  'C',
  'C#',
  'D',
  'D#',
  'E',
  'F',
  'F#',
  'G',
  'G#',
  'A',
  'A#',
  'B',
] as const
const FLAT_NOTES = [
  'C',
  'Db',
  'D',
  'Eb',
  'E',
  'F',
  'Gb',
  'G',
  'Ab',
  'A',
  'Bb',
  'B',
] as const

export function getChordRootDef(id: ChordRootId): ChordRootDef {
  return CHORD_ROOTS.find((r) => r.id === id) ?? CHORD_ROOTS[0]
}

export function getChordQualityDef(id: ChordQualityId): ChordQualityDef {
  return CHORD_QUALITIES.find((q) => q.id === id) ?? CHORD_QUALITIES[0]
}

export function getIntervalInfo(
  semitone: number,
  qualityId: ChordQualityId,
): { label: string; role: ChordToneRole } {
  const s = ((semitone % 12) + 12) % 12
  switch (s) {
    case 0:
      return { label: 'R', role: 'root' }
    case 1:
      return { label: 'b9', role: 'extension' }
    case 2:
      return {
        label: qualityId === 'sus2' ? '2' : '9',
        role: 'extension',
      }
    case 3:
      return {
        label: qualityId === 'dom7sharp9' ? '#9' : 'b3',
        role: qualityId === 'dom7sharp9' ? 'extension' : 'third',
      }
    case 4:
      return { label: '3', role: 'third' }
    case 5:
      return {
        label: qualityId === 'sus4' ? '4' : '11',
        role: 'extension',
      }
    case 6:
      return { label: 'b5', role: 'fifth' }
    case 7:
      return { label: '5', role: 'fifth' }
    case 8:
      return { label: '#5', role: 'fifth' }
    case 9:
      return {
        label:
          qualityId === 'dim7' ? 'bb7' : qualityId === 'dom13' ? '13' : '6',
        role:
          qualityId === 'dim7'
            ? 'seventh'
            : qualityId === 'dom13'
              ? 'extension'
              : 'seventh',
      }
    case 10:
      return { label: 'b7', role: 'seventh' }
    case 11:
      return { label: '7', role: 'seventh' }
    default:
      return { label: 'R', role: 'root' }
  }
}

export function spellChordNote(
  rootId: ChordRootId,
  semitone: number,
  qualityId: ChordQualityId,
): string {
  const rootDef = getChordRootDef(rootId)
  const targetChroma = (rootDef.chroma + semitone + 120) % 12
  const { label } = getIntervalInfo(semitone, qualityId)

  // Flat-leaning intervals prefer flats except on sharp-heavy roots (E, B, F#, D, A)
  const isFlatInterval =
    label === 'b3' ||
    label === 'b5' ||
    label === 'b7' ||
    label === 'b9' ||
    label === 'bb7'
  const isSharpInterval = label === '#5' || label === '#9'

  if (isSharpInterval) {
    return SHARP_NOTES[targetChroma]
  }
  if (isFlatInterval) {
    // On E, B, F#, A, D sharp keys, e.g. F#m has A/C#/E (natural), Bm has D/F#/A,
    // while C minor -> Eb, Bb; G minor -> Bb; F minor -> Ab, Db, Eb
    const preferFlats =
      rootDef.useFlats ||
      rootId === 'G' ||
      rootId === 'D' ||
      (rootId === 'A' && label === 'b5') ||
      label === 'b9'
    return preferFlats ? FLAT_NOTES[targetChroma] : SHARP_NOTES[targetChroma]
  }

  return rootDef.useFlats ? FLAT_NOTES[targetChroma] : SHARP_NOTES[targetChroma]
}

export function getChordFormulaChips(
  rootId: ChordRootId,
  qualityId: ChordQualityId,
): Array<{ note: string; interval: string; role: ChordToneRole }> {
  const q = getChordQualityDef(qualityId)
  return q.formulaSemitones.map((semi) => {
    const info = getIntervalInfo(semi, qualityId)
    return {
      note: spellChordNote(rootId, semi, qualityId),
      interval: info.label,
      role: info.role,
    }
  })
}

export function formatChordDisplayName(
  rootId: ChordRootId,
  qualityId: ChordQualityId,
): string {
  const rootDef = getChordRootDef(rootId)
  const q = getChordQualityDef(qualityId)
  if (qualityId === 'major') return `${rootDef.shortLabel} Major`
  if (qualityId === 'minor') return `${rootDef.shortLabel} Minor`
  return `${rootDef.shortLabel}${q.symbol}`
}

// ---------- Movable Template System (CAGED + Jazz Grips) ----------

type TemplateSlot = null | {
  /** Offset relative to the voicing's root fret on `rootStringIdx` */
  offset: number
  finger: ChordFinger
}

type MovableChordTemplate = {
  id: string
  shapeName: string
  /** Display string index (0 = high e ... 5 = low E) holding the reference root */
  rootStringIdx: 3 | 4 | 5
  /** High-to-low [e, B, G, D, A, E] offsets relative to the root fret */
  slots: readonly [
    TemplateSlot,
    TemplateSlot,
    TemplateSlot,
    TemplateSlot,
    TemplateSlot,
    TemplateSlot,
  ]
  /** Optional barre offset relative to root fret */
  barre?: {
    offset: number
    finger: ChordFinger
    fromStringIdx: number
    toStringIdx: number
  }
  /** If true, allow frets to resolve to 0 (open strings) when root fret places them at 0 */
  allowOpenStrings?: boolean
  tip: string
}

const MOVABLE_TEMPLATES: Readonly<
  Record<ChordQualityId, readonly MovableChordTemplate[]>
> = {
  major: [
    // E-shape full barre (6th-string root) — e.g., C at fret 8: 8 10 10 9 8 8
    {
      id: 'maj-e',
      shapeName: 'E-Shape Barre',
      rootStringIdx: 5,
      slots: [
        { offset: 0, finger: 1 },
        { offset: 0, finger: 1 },
        { offset: 1, finger: 2 },
        { offset: 2, finger: 4 },
        { offset: 2, finger: 3 },
        { offset: 0, finger: 1 },
      ],
      barre: { offset: 0, finger: 1, fromStringIdx: 0, toStringIdx: 5 },
      allowOpenStrings: true,
      tip: 'Classic 6-string E-shape barre: finger 1 bars across the fret while fingers 2–4 form an E major shape.',
    },
    // A-shape barre (5th-string root) — e.g., C at fret 3: x 3 5 5 5 3
    {
      id: 'maj-a',
      shapeName: 'A-Shape Barre',
      rootStringIdx: 4,
      slots: [
        { offset: 0, finger: 1 },
        { offset: 2, finger: 4 },
        { offset: 2, finger: 3 },
        { offset: 2, finger: 2 },
        { offset: 0, finger: 1 },
        null,
      ],
      barre: { offset: 0, finger: 1, fromStringIdx: 0, toStringIdx: 4 },
      allowOpenStrings: true,
      tip: 'A-shape barre with root on the A string — skip the thickest E string.',
    },
    // C-shape movable (5th-string root, root at +3 above barre) — e.g., D at fret 5: x 5 4 2 3 2
    {
      id: 'maj-c',
      shapeName: 'C-Shape',
      rootStringIdx: 4,
      slots: [
        { offset: -3, finger: 1 },
        { offset: -2, finger: 2 },
        { offset: -3, finger: 1 },
        { offset: -1, finger: 3 },
        { offset: 0, finger: 4 },
        null,
      ],
      barre: { offset: -3, finger: 1, fromStringIdx: 0, toStringIdx: 2 },
      allowOpenStrings: true,
      tip: 'CAGED C-shape moved up the neck: mini-barre the top 3 strings with finger 1 and reach pinky (4) to the A string root.',
    },
    // D-shape movable (4th-string root) — e.g., C at fret 10: x x 10 12 13 12
    {
      id: 'maj-d',
      shapeName: 'D-Shape',
      rootStringIdx: 3,
      slots: [
        { offset: 2, finger: 3 },
        { offset: 3, finger: 4 },
        { offset: 2, finger: 2 },
        { offset: 0, finger: 1 },
        null,
        null,
      ],
      allowOpenStrings: true,
      tip: 'Bright upper-neck D-shape triad on the top 4 strings — root sits under finger 1 on the D string.',
    },
    // G-shape compact 4-string (6th-string root at +3 above barre) — e.g., C at fret 8: x x 5 5 5 8 (using D/G/B/e)
    {
      id: 'maj-g',
      shapeName: 'G-Shape',
      rootStringIdx: 5,
      slots: [
        { offset: 0, finger: 4 },
        { offset: -3, finger: 1 },
        { offset: -3, finger: 1 },
        { offset: -3, finger: 1 },
        null,
        null,
      ],
      barre: { offset: -3, finger: 1, fromStringIdx: 1, toStringIdx: 3 },
      allowOpenStrings: false,
      tip: 'Playable CAGED G-shape on the top 4 strings: finger 1 bars D–G–B while pinky (4) grabs the high-e root.',
    },
  ],

  minor: [
    // Em-shape barre (6th-string root)
    {
      id: 'min-e',
      shapeName: 'Em-Shape Barre',
      rootStringIdx: 5,
      slots: [
        { offset: 0, finger: 1 },
        { offset: 0, finger: 1 },
        { offset: 0, finger: 1 },
        { offset: 2, finger: 4 },
        { offset: 2, finger: 3 },
        { offset: 0, finger: 1 },
      ],
      barre: { offset: 0, finger: 1, fromStringIdx: 0, toStringIdx: 5 },
      allowOpenStrings: true,
      tip: 'Full 6-string minor barre (Em shape): finger 1 bars all 6 strings while fingers 3 & 4 hold the A and D strings.',
    },
    // Am-shape barre (5th-string root)
    {
      id: 'min-a',
      shapeName: 'Am-Shape Barre',
      rootStringIdx: 4,
      slots: [
        { offset: 0, finger: 1 },
        { offset: 1, finger: 2 },
        { offset: 2, finger: 4 },
        { offset: 2, finger: 3 },
        { offset: 0, finger: 1 },
        null,
      ],
      barre: { offset: 0, finger: 1, fromStringIdx: 0, toStringIdx: 4 },
      allowOpenStrings: true,
      tip: '5-string minor barre (Am shape): root on the A string, skipping the thickest E string.',
    },
    // Dm-shape movable (4th-string root)
    {
      id: 'min-d',
      shapeName: 'Dm-Shape',
      rootStringIdx: 3,
      slots: [
        { offset: 1, finger: 2 },
        { offset: 3, finger: 4 },
        { offset: 2, finger: 3 },
        { offset: 0, finger: 1 },
        null,
        null,
      ],
      allowOpenStrings: true,
      tip: 'Crisp upper-neck Dm shape on the top 4 strings — great for cutting through a band mix.',
    },
    // Cm-shape compact (5th-string root, top 4 + A root) — e.g., Dm at fret 5: x 5 3 2 3 x
    {
      id: 'min-c',
      shapeName: 'Cm-Shape',
      rootStringIdx: 4,
      slots: [
        null,
        { offset: -2, finger: 2 },
        { offset: -3, finger: 1 },
        { offset: -2, finger: 3 },
        { offset: 0, finger: 4 },
        null,
      ],
      allowOpenStrings: false,
      tip: 'Compact CAGED Cm-shape on the middle 4 strings — warm, focused minor color.',
    },
  ],

  power: [
    {
      id: 'pow-e',
      shapeName: '6th-String Power',
      rootStringIdx: 5,
      slots: [
        null,
        null,
        null,
        { offset: 2, finger: 4 },
        { offset: 2, finger: 3 },
        { offset: 0, finger: 1 },
      ],
      allowOpenStrings: true,
      tip: 'Classic rock & metal power chord (Root–5th–Octave) anchored on the low E string.',
    },
    {
      id: 'pow-a',
      shapeName: '5th-String Power',
      rootStringIdx: 4,
      slots: [
        null,
        null,
        { offset: 2, finger: 4 },
        { offset: 2, finger: 3 },
        { offset: 0, finger: 1 },
        null,
      ],
      allowOpenStrings: true,
      tip: 'Punchy A-string power chord — lightly mute the low E string with the tip of finger 1.',
    },
    {
      id: 'pow-d',
      shapeName: '4th-String Power',
      rootStringIdx: 3,
      slots: [
        null,
        { offset: 3, finger: 4 },
        { offset: 2, finger: 3 },
        { offset: 0, finger: 1 },
        null,
        null,
      ],
      allowOpenStrings: true,
      tip: 'Upper-register D-string power chord for higher rock riffs and inversions.',
    },
  ],

  sus2: [
    {
      id: 'sus2-a',
      shapeName: 'A-Shape Sus2',
      rootStringIdx: 4,
      slots: [
        { offset: 0, finger: 1 },
        { offset: 0, finger: 1 },
        { offset: 2, finger: 4 },
        { offset: 2, finger: 3 },
        { offset: 0, finger: 1 },
        null,
      ],
      barre: { offset: 0, finger: 1, fromStringIdx: 0, toStringIdx: 4 },
      allowOpenStrings: true,
      tip: 'Open, shimmering sus2 barre — finger 1 bars the root and the bright major 2nd on the B string.',
    },
    {
      id: 'sus2-d',
      shapeName: 'D-Shape Sus2',
      rootStringIdx: 3,
      slots: [
        { offset: 0, finger: 1 },
        { offset: 3, finger: 4 },
        { offset: 2, finger: 3 },
        { offset: 0, finger: 1 },
        null,
        null,
      ],
      barre: { offset: 0, finger: 1, fromStringIdx: 0, toStringIdx: 3 },
      allowOpenStrings: true,
      tip: 'Airy 4-string sus2 voicing anchored on the D string.',
    },
  ],

  sus4: [
    {
      id: 'sus4-e',
      shapeName: 'E-Shape Sus4',
      rootStringIdx: 5,
      slots: [
        { offset: 0, finger: 1 },
        { offset: 0, finger: 1 },
        { offset: 2, finger: 4 },
        { offset: 2, finger: 3 },
        { offset: 2, finger: 2 },
        { offset: 0, finger: 1 },
      ],
      barre: { offset: 0, finger: 1, fromStringIdx: 0, toStringIdx: 5 },
      allowOpenStrings: true,
      tip: 'Full 6-string sus4 barre — release pinky (4) back 1 fret to resolve cleanly into a major chord.',
    },
    {
      id: 'sus4-a',
      shapeName: 'A-Shape Sus4',
      rootStringIdx: 4,
      slots: [
        { offset: 0, finger: 1 },
        { offset: 3, finger: 4 },
        { offset: 2, finger: 3 },
        { offset: 2, finger: 2 },
        { offset: 0, finger: 1 },
        null,
      ],
      barre: { offset: 0, finger: 1, fromStringIdx: 0, toStringIdx: 4 },
      allowOpenStrings: true,
      tip: '5-string A-shape sus4 with bright suspension on the B string.',
    },
    {
      id: 'sus4-d',
      shapeName: 'D-Shape Sus4',
      rootStringIdx: 3,
      slots: [
        { offset: 3, finger: 4 },
        { offset: 3, finger: 3 },
        { offset: 2, finger: 2 },
        { offset: 0, finger: 1 },
        null,
        null,
      ],
      allowOpenStrings: true,
      tip: 'Classic 4-string D-shape sus4 — lift pinky (4) to resolve to major.',
    },
  ],

  aug: [
    {
      id: 'aug-a',
      shapeName: '5th-String Aug',
      rootStringIdx: 4,
      slots: [
        null,
        { offset: -2, finger: 1 },
        { offset: -2, finger: 1 },
        { offset: -1, finger: 2 },
        { offset: 0, finger: 3 },
        null,
      ],
      barre: { offset: -2, finger: 1, fromStringIdx: 1, toStringIdx: 2 },
      allowOpenStrings: false,
      tip: 'Symmetrical augmented triad — moves identically every 4 frets up the neck!',
    },
    {
      id: 'aug-d',
      shapeName: '4th-String Aug',
      rootStringIdx: 3,
      slots: [
        { offset: -2, finger: 1 },
        { offset: -1, finger: 3 },
        { offset: -1, finger: 2 },
        { offset: 0, finger: 4 },
        null,
        null,
      ],
      allowOpenStrings: false,
      tip: 'Compact 4-string augmented shape — tense, dreamy lead-in to the IV chord.',
    },
  ],

  dim: [
    {
      id: 'dim-a',
      shapeName: '5th-String Dim',
      rootStringIdx: 4,
      slots: [
        null,
        { offset: 1, finger: 2 },
        { offset: 2, finger: 4 },
        { offset: 1, finger: 3 },
        { offset: 0, finger: 1 },
        null,
      ],
      allowOpenStrings: false,
      tip: 'Compact minor-b5 diminished triad anchored on the A string.',
    },
    {
      id: 'dim-d',
      shapeName: '4th-String Dim',
      rootStringIdx: 3,
      slots: [
        { offset: 1, finger: 2 },
        { offset: 3, finger: 4 },
        { offset: 1, finger: 3 },
        { offset: 0, finger: 1 },
        null,
        null,
      ],
      allowOpenStrings: false,
      tip: 'Upper-register diminished triad on the top 4 strings.',
    },
  ],

  dom7: [
    {
      id: 'dom7-e',
      shapeName: 'E7-Shape Barre',
      rootStringIdx: 5,
      slots: [
        { offset: 0, finger: 1 },
        { offset: 0, finger: 1 },
        { offset: 1, finger: 2 },
        { offset: 0, finger: 1 },
        { offset: 2, finger: 3 },
        { offset: 0, finger: 1 },
      ],
      barre: { offset: 0, finger: 1, fromStringIdx: 0, toStringIdx: 5 },
      allowOpenStrings: true,
      tip: 'Blues & rock staple E7 barre: lift your pinky off an E-shape major barre to expose the b7 on the D string.',
    },
    {
      id: 'dom7-a',
      shapeName: 'A7-Shape Barre',
      rootStringIdx: 4,
      slots: [
        { offset: 0, finger: 1 },
        { offset: 2, finger: 4 },
        { offset: 0, finger: 1 },
        { offset: 2, finger: 3 },
        { offset: 0, finger: 1 },
        null,
      ],
      barre: { offset: 0, finger: 1, fromStringIdx: 0, toStringIdx: 4 },
      allowOpenStrings: true,
      tip: '5-string A7 barre — punchy funk and classic-rock dominant 7th.',
    },
    {
      id: 'dom7-c',
      shapeName: 'C7-Shape',
      rootStringIdx: 4,
      slots: [
        null,
        { offset: -2, finger: 1 },
        { offset: 0, finger: 4 },
        { offset: -1, finger: 2 },
        { offset: 0, finger: 3 },
        null,
      ],
      allowOpenStrings: true,
      tip: 'Movable C7 shape on the middle 4 strings — smooth voice-leading for blues and jazz.',
    },
    {
      id: 'dom7-d',
      shapeName: 'D7-Shape',
      rootStringIdx: 3,
      slots: [
        { offset: 2, finger: 4 },
        { offset: 1, finger: 2 },
        { offset: 2, finger: 3 },
        { offset: 0, finger: 1 },
        null,
        null,
      ],
      allowOpenStrings: true,
      tip: 'Bright upper-neck D7 voicing on the top 4 strings.',
    },
  ],

  maj7: [
    {
      id: 'maj7-e',
      shapeName: '6th-String Maj7',
      rootStringIdx: 5,
      slots: [
        null,
        { offset: 0, finger: 2 },
        { offset: 1, finger: 4 },
        { offset: 1, finger: 3 },
        null,
        { offset: 0, finger: 1 },
      ],
      allowOpenStrings: false,
      tip: 'Lush jazz 6th-string Maj7 shell — lightly mute the A and high e strings.',
    },
    {
      id: 'maj7-a',
      shapeName: 'A-Shape Maj7',
      rootStringIdx: 4,
      slots: [
        { offset: 0, finger: 1 },
        { offset: 2, finger: 4 },
        { offset: 1, finger: 2 },
        { offset: 2, finger: 3 },
        { offset: 0, finger: 1 },
        null,
      ],
      barre: { offset: 0, finger: 1, fromStringIdx: 0, toStringIdx: 4 },
      allowOpenStrings: true,
      tip: 'Warm, dreamy 5-string Maj7 barre — essential for neo-soul, jazz, and indie.',
    },
    {
      id: 'maj7-d',
      shapeName: '4th-String Maj7',
      rootStringIdx: 3,
      slots: [
        { offset: 2, finger: 4 },
        { offset: 2, finger: 3 },
        { offset: 2, finger: 2 },
        { offset: 0, finger: 1 },
        null,
        null,
      ],
      allowOpenStrings: true,
      tip: 'Sparkling top-4-string Maj7 — finger 1 holds the D-string root while fingers 2–4 line up 2 frets higher.',
    },
  ],

  min7: [
    {
      id: 'min7-e',
      shapeName: 'Em7-Shape Barre',
      rootStringIdx: 5,
      slots: [
        { offset: 0, finger: 1 },
        { offset: 0, finger: 1 },
        { offset: 0, finger: 1 },
        { offset: 0, finger: 1 },
        { offset: 2, finger: 3 },
        { offset: 0, finger: 1 },
      ],
      barre: { offset: 0, finger: 1, fromStringIdx: 0, toStringIdx: 5 },
      allowOpenStrings: true,
      tip: 'Full 6-string Minor 7 barre — smooth funk and Dorian groove staple.',
    },
    {
      id: 'min7-a',
      shapeName: 'Am7-Shape Barre',
      rootStringIdx: 4,
      slots: [
        { offset: 0, finger: 1 },
        { offset: 1, finger: 2 },
        { offset: 0, finger: 1 },
        { offset: 2, finger: 3 },
        { offset: 0, finger: 1 },
        null,
      ],
      barre: { offset: 0, finger: 1, fromStringIdx: 0, toStringIdx: 4 },
      allowOpenStrings: true,
      tip: '5-string Minor 7 barre — effortless to slide up and down the neck.',
    },
    {
      id: 'min7-d',
      shapeName: 'Dm7-Shape',
      rootStringIdx: 3,
      slots: [
        { offset: 1, finger: 2 },
        { offset: 1, finger: 2 },
        { offset: 2, finger: 3 },
        { offset: 0, finger: 1 },
        null,
        null,
      ],
      barre: { offset: 1, finger: 2, fromStringIdx: 0, toStringIdx: 1 },
      allowOpenStrings: true,
      tip: 'Compact 4-string Dm7 shape — mini-barre the top two strings with finger 2.',
    },
  ],

  m7b5: [
    {
      id: 'm7b5-e',
      shapeName: '6th-String m7b5',
      rootStringIdx: 5,
      slots: [
        null,
        { offset: -1, finger: 1 },
        { offset: 0, finger: 4 },
        { offset: 0, finger: 3 },
        null,
        { offset: 0, finger: 2 },
      ],
      allowOpenStrings: false,
      tip: 'Jazz minor ii–V–i half-diminished grip anchored on the low E string.',
    },
    {
      id: 'm7b5-a',
      shapeName: '5th-String m7b5',
      rootStringIdx: 4,
      slots: [
        null,
        { offset: 1, finger: 4 },
        { offset: 0, finger: 2 },
        { offset: 1, finger: 3 },
        { offset: 0, finger: 1 },
        null,
      ],
      allowOpenStrings: false,
      tip: 'Standard 5th-string m7b5 voicing — resolves beautifully to a dominant 7b9.',
    },
    {
      id: 'm7b5-d',
      shapeName: '4th-String m7b5',
      rootStringIdx: 3,
      slots: [
        { offset: 1, finger: 4 },
        { offset: 1, finger: 3 },
        { offset: 1, finger: 2 },
        { offset: 0, finger: 1 },
        null,
        null,
      ],
      allowOpenStrings: false,
      tip: 'Upper-register half-diminished chord on the top 4 strings.',
    },
  ],

  dim7: [
    {
      id: 'dim7-e',
      shapeName: '6th-String Dim7',
      rootStringIdx: 5,
      slots: [
        null,
        { offset: -1, finger: 1 },
        { offset: 0, finger: 4 },
        { offset: -1, finger: 2 },
        null,
        { offset: 0, finger: 3 },
      ],
      allowOpenStrings: false,
      tip: 'Symmetrical Diminished 7th — every 3 frets up the neck repeats the exact same 4 notes!',
    },
    {
      id: 'dim7-a',
      shapeName: '5th-String Dim7',
      rootStringIdx: 4,
      slots: [
        null,
        { offset: 1, finger: 4 },
        { offset: -1, finger: 1 },
        { offset: 1, finger: 3 },
        { offset: 0, finger: 2 },
        null,
      ],
      allowOpenStrings: false,
      tip: 'Classic 5th-string passing diminished 7th chord.',
    },
    {
      id: 'dim7-d',
      shapeName: '4th-String Dim7',
      rootStringIdx: 3,
      slots: [
        { offset: 1, finger: 4 },
        { offset: 0, finger: 2 },
        { offset: 1, finger: 3 },
        { offset: 0, finger: 1 },
        null,
        null,
      ],
      allowOpenStrings: false,
      tip: 'Compact 4-string diminished 7th — slide in 3-fret steps for dramatic harmonic-minor climbs.',
    },
  ],

  six: [
    {
      id: 'six-e',
      shapeName: '6th-String Maj6',
      rootStringIdx: 5,
      slots: [
        null,
        { offset: 0, finger: 3 },
        { offset: 1, finger: 4 },
        { offset: -1, finger: 1 },
        null,
        { offset: 0, finger: 2 },
      ],
      allowOpenStrings: false,
      tip: 'Warm swing & jazz 6th chord anchored on the low E string.',
    },
    {
      id: 'six-a',
      shapeName: '5th-String Maj6',
      rootStringIdx: 4,
      slots: [
        { offset: 2, finger: 3 },
        { offset: 2, finger: 3 },
        { offset: 2, finger: 3 },
        { offset: 2, finger: 3 },
        { offset: 0, finger: 1 },
        null,
      ],
      barre: { offset: 2, finger: 3, fromStringIdx: 0, toStringIdx: 3 },
      allowOpenStrings: true,
      tip: 'Smooth 5th-string Major 6 barre — finger 1 holds the A-string root while finger 3 bars the top 4 strings.',
    },
    {
      id: 'six-d',
      shapeName: '4th-String Maj6',
      rootStringIdx: 3,
      slots: [
        { offset: 2, finger: 3 },
        { offset: 0, finger: 1 },
        { offset: 2, finger: 2 },
        { offset: 0, finger: 1 },
        null,
        null,
      ],
      barre: { offset: 0, finger: 1, fromStringIdx: 1, toStringIdx: 3 },
      allowOpenStrings: true,
      tip: 'Bright upper-neck 6th chord on the top 4 strings.',
    },
  ],

  min6: [
    {
      id: 'min6-e',
      shapeName: '6th-String Min6',
      rootStringIdx: 5,
      slots: [
        null,
        { offset: 0, finger: 4 },
        { offset: 0, finger: 3 },
        { offset: -1, finger: 1 },
        null,
        { offset: 0, finger: 2 },
      ],
      allowOpenStrings: false,
      tip: 'Moody Dorian Minor 6th — highlights the raised 6th on the D string.',
    },
    {
      id: 'min6-a',
      shapeName: '5th-String Min6',
      rootStringIdx: 4,
      slots: [
        null,
        { offset: -2, finger: 1 },
        { offset: -1, finger: 2 },
        { offset: -2, finger: 1 },
        { offset: 0, finger: 3 },
        null,
      ],
      barre: { offset: -2, finger: 1, fromStringIdx: 1, toStringIdx: 3 },
      allowOpenStrings: false,
      tip: 'Expressive 5th-string Minor 6th for gypsy jazz, noir, and Santana-style Dorian jams.',
    },
    {
      id: 'min6-d',
      shapeName: '4th-String Min6',
      rootStringIdx: 3,
      slots: [
        { offset: 1, finger: 2 },
        { offset: 0, finger: 1 },
        { offset: 2, finger: 3 },
        { offset: 0, finger: 1 },
        null,
        null,
      ],
      barre: { offset: 0, finger: 1, fromStringIdx: 1, toStringIdx: 3 },
      allowOpenStrings: true,
      tip: 'Crisp 4-string Minor 6th on the top strings.',
    },
  ],

  add9: [
    {
      id: 'add9-a',
      shapeName: '5th-String Add9',
      rootStringIdx: 4,
      slots: [
        null,
        { offset: 0, finger: 3 },
        { offset: -3, finger: 1 },
        { offset: -1, finger: 2 },
        { offset: 0, finger: 4 },
        null,
      ],
      allowOpenStrings: true,
      tip: 'Shimmering Cadd9-style shape movable anywhere on the A string (like Cadd9 at fret 3!).',
    },
    {
      id: 'add9-e',
      shapeName: '6th-String Add9',
      rootStringIdx: 5,
      slots: [
        null,
        null,
        { offset: 1, finger: 2 },
        { offset: 4, finger: 4 },
        { offset: 2, finger: 3 },
        { offset: 0, finger: 1 },
      ],
      allowOpenStrings: false,
      tip: 'Wide, ringing Police / Andy Summers-style Add9 — stretch pinky (4) on the D string for the 9th.',
    },
    {
      id: 'add9-d',
      shapeName: '4th-String Add9',
      rootStringIdx: 3,
      slots: [
        { offset: 0, finger: 1 },
        { offset: 3, finger: 4 },
        { offset: -1, finger: 2 },
        { offset: 0, finger: 3 },
        null,
        null,
      ],
      allowOpenStrings: false,
      tip: 'Bright upper-neck Add9 on the top 4 strings.',
    },
  ],

  madd9: [
    {
      id: 'madd9-a',
      shapeName: '5th-String m(add9)',
      rootStringIdx: 4,
      slots: [
        null,
        { offset: 0, finger: 4 },
        { offset: -3, finger: 1 },
        { offset: -2, finger: 2 },
        { offset: 0, finger: 3 },
        null,
      ],
      allowOpenStrings: false,
      tip: 'Haunting minor add9 on the middle 4 strings — huge cinematic rock and ballad color.',
    },
    {
      id: 'madd9-e',
      shapeName: '6th-String m(add9)',
      rootStringIdx: 5,
      slots: [
        null,
        null,
        { offset: 0, finger: 1 },
        { offset: 4, finger: 4 },
        { offset: 2, finger: 2 },
        { offset: 0, finger: 1 },
      ],
      barre: { offset: 0, finger: 1, fromStringIdx: 2, toStringIdx: 5 },
      allowOpenStrings: false,
      tip: 'Wide, moody 6th-string m(add9) arpeggio voicing — iconic for clean rock intros.',
    },
  ],

  m7add9: [
    // Iconic 5th-string m9 / m7add9 (e.g. Cm7add9 at fret 3: x 3 1 3 3 x)
    {
      id: 'm7add9-a',
      shapeName: '5th-String m9',
      rootStringIdx: 4,
      slots: [
        null,
        { offset: 0, finger: 4 },
        { offset: 0, finger: 3 },
        { offset: -2, finger: 1 },
        { offset: 0, finger: 2 },
        null,
      ],
      allowOpenStrings: false,
      tip: 'The quintessential jazz & neo-soul m7add9 (m9) grip: finger 2 on root, 1 on b3, 3 on b7, 4 on 9.',
    },
    // Full 6th-string m7add9 (e.g. Cm7add9 at fret 8: 8 x 8 8 8 10)
    {
      id: 'm7add9-e',
      shapeName: '6th-String m9',
      rootStringIdx: 5,
      slots: [
        { offset: 2, finger: 4 },
        { offset: 0, finger: 1 },
        { offset: 0, finger: 1 },
        { offset: 0, finger: 1 },
        null,
        { offset: 0, finger: 1 },
      ],
      barre: { offset: 0, finger: 1, fromStringIdx: 1, toStringIdx: 5 },
      allowOpenStrings: false,
      tip: 'Rich 5-note m7add9 with the shimmering 9th on top under your pinky (4) — mute the A string lightly.',
    },
    // 4th-string m7add9 (e.g. Cm7add9 at fret 10: x x 10 8 11 10)
    {
      id: 'm7add9-d',
      shapeName: '4th-String m9',
      rootStringIdx: 3,
      slots: [
        { offset: 0, finger: 3 },
        { offset: 1, finger: 4 },
        { offset: -2, finger: 1 },
        { offset: 0, finger: 2 },
        null,
        null,
      ],
      allowOpenStrings: false,
      tip: 'Sparkling upper-neck m7add9 on the top 4 strings — zero barre required.',
    },
  ],

  maj9: [
    // Iconic 5th-string Maj9 (e.g. Cmaj9 at fret 3: x 3 2 4 3 x)
    {
      id: 'maj9-a',
      shapeName: '5th-String Maj9',
      rootStringIdx: 4,
      slots: [
        null,
        { offset: 0, finger: 3 },
        { offset: 1, finger: 4 },
        { offset: -1, finger: 1 },
        { offset: 0, finger: 2 },
        null,
      ],
      allowOpenStrings: false,
      tip: 'Dreamy bossa-nova & neo-soul Maj9 grip on the middle 4 strings.',
    },
    // 6th-string Maj9 (e.g. Cmaj9 at fret 8: 8 x 9 9 8 10)
    {
      id: 'maj9-e',
      shapeName: '6th-String Maj9',
      rootStringIdx: 5,
      slots: [
        { offset: 2, finger: 4 },
        { offset: 0, finger: 1 },
        { offset: 1, finger: 3 },
        { offset: 1, finger: 2 },
        null,
        { offset: 0, finger: 1 },
      ],
      barre: { offset: 0, finger: 1, fromStringIdx: 1, toStringIdx: 5 },
      allowOpenStrings: false,
      tip: 'Full 6th-string Major 9 with the 9th singing on the high e string.',
    },
    // 4th-string Maj9 (e.g. Cmaj9 at fret 10: x x 10 9 12 10)
    {
      id: 'maj9-d',
      shapeName: '4th-String Maj9',
      rootStringIdx: 3,
      slots: [
        { offset: 0, finger: 2 },
        { offset: 2, finger: 4 },
        { offset: -1, finger: 1 },
        { offset: 0, finger: 3 },
        null,
        null,
      ],
      allowOpenStrings: false,
      tip: 'Crisp top-4-string Maj9 for smooth chord melodies.',
    },
  ],

  dom9: [
    // Classic James Brown funk 9th (e.g. C9 at fret 3: x 3 2 3 3 3)
    {
      id: 'dom9-a',
      shapeName: 'Funk 5th-Str 9',
      rootStringIdx: 4,
      slots: [
        { offset: 0, finger: 3 },
        { offset: 0, finger: 3 },
        { offset: 0, finger: 3 },
        { offset: -1, finger: 1 },
        { offset: 0, finger: 2 },
        null,
      ],
      barre: { offset: 0, finger: 3, fromStringIdx: 0, toStringIdx: 2 },
      allowOpenStrings: false,
      tip: 'THE James Brown funk 9th chord: finger 3 mini-bars the top 3 strings while 2 holds the root and 1 holds the 3rd.',
    },
    // 6th-string Dom9 (e.g. C9 at fret 8: 8 x 8 9 8 10)
    {
      id: 'dom9-e',
      shapeName: '6th-String 9',
      rootStringIdx: 5,
      slots: [
        { offset: 2, finger: 4 },
        { offset: 0, finger: 1 },
        { offset: 1, finger: 2 },
        { offset: 0, finger: 1 },
        null,
        { offset: 0, finger: 1 },
      ],
      barre: { offset: 0, finger: 1, fromStringIdx: 1, toStringIdx: 5 },
      allowOpenStrings: false,
      tip: '6th-string Dominant 9 with the bright 9th on top under finger 4.',
    },
    // 4th-string Dom9 (e.g. C9 at fret 10: x x 10 9 11 10)
    {
      id: 'dom9-d',
      shapeName: '4th-String 9',
      rootStringIdx: 3,
      slots: [
        { offset: 0, finger: 3 },
        { offset: 1, finger: 4 },
        { offset: -1, finger: 1 },
        { offset: 0, finger: 2 },
        null,
        null,
      ],
      allowOpenStrings: false,
      tip: 'Punchy 4-string Dominant 9 for blues comping and funk stabs.',
    },
  ],

  dom7sharp9: [
    // Iconic Purple Haze Hendrix chord (e.g. E7#9 at fret 7: x 7 6 7 8 x)
    {
      id: '7s9-a',
      shapeName: 'Hendrix 5th-Str 7#9',
      rootStringIdx: 4,
      slots: [
        null,
        { offset: 1, finger: 4 },
        { offset: 0, finger: 3 },
        { offset: -1, finger: 1 },
        { offset: 0, finger: 2 },
        null,
      ],
      allowOpenStrings: false,
      tip: 'The legendary Jimi Hendrix 7#9 chord — gritty clash of major 3rd and sharp 9th!',
    },
    // 6th-string 7#9 (e.g. C7#9 at fret 8: 8 x 8 9 11 x -> wait: B11 is #9? B8=G(5), B11=Bb(b7)! On e string: e11 = Eb (#9)!)
    // Let's verify 6th-string 7#9: E=r (R), D=r (b7), G=r+1 (3), e=r+3 (#9)! Check C (r=8): E8=C(R), D8=Bb(b7), G9=E(3), e11=Eb(#9)!
    {
      id: '7s9-e',
      shapeName: '6th-String 7#9',
      rootStringIdx: 5,
      slots: [
        { offset: 3, finger: 4 },
        null,
        { offset: 1, finger: 3 },
        { offset: 0, finger: 2 },
        null,
        { offset: 0, finger: 1 },
      ],
      allowOpenStrings: false,
      tip: '6th-string 7#9 voicing with the spicy #9 screaming on the high e string.',
    },
  ],

  dom7flat9: [
    // 5th-string 7b9 (e.g. C7b9 at fret 3: x 3 2 3 2 x)
    {
      id: '7b9-a',
      shapeName: '5th-String 7b9',
      rootStringIdx: 4,
      slots: [
        null,
        { offset: -1, finger: 1 },
        { offset: 0, finger: 4 },
        { offset: -1, finger: 2 },
        { offset: 0, finger: 3 },
        null,
      ],
      allowOpenStrings: false,
      tip: 'Tense jazz-minor dominant 7b9 — notice the top 3 notes form a diminished triad!',
    },
    // 6th-string 7b9 (e.g. C7b9 at fret 8: 8 x 8 9 8 9 -> E8=C(R), D8=Bb(b7), G9=E(3), B8=G(5), e9=Db(b9)!)
    {
      id: '7b9-e',
      shapeName: '6th-String 7b9',
      rootStringIdx: 5,
      slots: [
        { offset: 1, finger: 4 },
        { offset: 0, finger: 1 },
        { offset: 1, finger: 3 },
        { offset: 0, finger: 1 },
        null,
        { offset: 0, finger: 1 },
      ],
      barre: { offset: 0, finger: 1, fromStringIdx: 1, toStringIdx: 5 },
      allowOpenStrings: false,
      tip: '6th-string 7b9 barre resolving dramatically into a minor chord a 4th up.',
    },
  ],

  min11: [
    // Iconic lush 6th-string m11 (e.g. Cm11 at fret 8: 8 x 8 8 6 x -> E8=C(R), D8=Bb(b7), G8=Eb(b3), B6=F(11)!)
    {
      id: 'm11-e',
      shapeName: '6th-String m11',
      rootStringIdx: 5,
      slots: [
        null,
        { offset: -2, finger: 1 },
        { offset: 0, finger: 4 },
        { offset: 0, finger: 3 },
        null,
        { offset: 0, finger: 2 },
      ],
      allowOpenStrings: false,
      tip: 'Smooth modern jazz & R&B m11 grip — finger 1 grabs the lush 11th on the B string.',
    },
    // 5th-string m11 (e.g. Cm11 at fret 3: x 3 3 3 4 3 -> A3=C(R), D3=F(11), G3=Bb(b7), B4=Eb(b3), e3=G(5)!)
    {
      id: 'm11-a',
      shapeName: '5th-String m11',
      rootStringIdx: 4,
      slots: [
        { offset: 0, finger: 1 },
        { offset: 1, finger: 2 },
        { offset: 0, finger: 1 },
        { offset: 0, finger: 1 },
        { offset: 0, finger: 1 },
        null,
      ],
      barre: { offset: 0, finger: 1, fromStringIdx: 0, toStringIdx: 4 },
      allowOpenStrings: false,
      tip: 'Effortless 2-finger m11 barre! Finger 1 bars 5 strings while finger 2 adds the minor 3rd on the B string.',
    },
  ],

  dom13: [
    // Iconic jazz 6th-string 13th (e.g. C13 at fret 8: 8 x 8 9 10 x -> E8=C(R), D8=Bb(b7), G9=E(3), B10=A(13)!)
    {
      id: 'dom13-e',
      shapeName: '6th-String 13',
      rootStringIdx: 5,
      slots: [
        null,
        { offset: 2, finger: 4 },
        { offset: 1, finger: 3 },
        { offset: 0, finger: 2 },
        null,
        { offset: 0, finger: 1 },
      ],
      allowOpenStrings: false,
      tip: 'The classic big-band & neo-soul Dominant 13 grip — warm, rich, and effortless to slide.',
    },
    // 5th-string 13th (e.g. C13 at fret 3: x 3 2 3 3 5 -> A3=C(R), D2=E(3), G3=Bb(b7), B3=D(9), e5=A(13)!)
    {
      id: 'dom13-a',
      shapeName: '5th-String 13',
      rootStringIdx: 4,
      slots: [
        { offset: 2, finger: 4 },
        { offset: 0, finger: 3 },
        { offset: 0, finger: 3 },
        { offset: -1, finger: 1 },
        { offset: 0, finger: 2 },
        null,
      ],
      barre: { offset: 0, finger: 3, fromStringIdx: 1, toStringIdx: 2 },
      allowOpenStrings: false,
      tip: 'Funky 5th-string 13th (adds the 13th on top of a 9th chord under your pinky!).',
    },
  ],
}

// ---------- Hand-Crafted Open Voicings (Beginner Friendly!) ----------

type RawOpenSlot = 'x' | { fret: 0 } | { fret: number; finger: ChordFinger }

type HandcraftedOpenVoicing = {
  root: ChordRootId
  quality: ChordQualityId
  id: string
  label: string
  shapeName: string
  slots: readonly [
    RawOpenSlot,
    RawOpenSlot,
    RawOpenSlot,
    RawOpenSlot,
    RawOpenSlot,
    RawOpenSlot,
  ]
  barre?: ChordBarreSpec
  tip: string
}

const OPEN_VOICINGS: readonly HandcraftedOpenVoicing[] = [
  // Basic Open Major Chords (C, D, E, F Easy, G, A, B Easy)
  {
    root: 'C',
    quality: 'major',
    id: 'C-open',
    label: 'Open',
    shapeName: 'Open C',
    slots: [
      { fret: 0 },
      { fret: 1, finger: 1 },
      { fret: 0 },
      { fret: 2, finger: 2 },
      { fret: 3, finger: 3 },
      'x',
    ],
    tip: 'Arch your fingers so the open G and high e strings ring cleanly — skip the thickest E string.',
  },
  {
    root: 'D',
    quality: 'major',
    id: 'D-open',
    label: 'Open',
    shapeName: 'Open D',
    slots: [
      { fret: 2, finger: 2 },
      { fret: 3, finger: 3 },
      { fret: 2, finger: 1 },
      { fret: 0 },
      'x',
      'x',
    ],
    tip: 'Strum only the top 4 strings starting from the open D string — skip the low E and A strings.',
  },
  {
    root: 'E',
    quality: 'major',
    id: 'E-open',
    label: 'Open',
    shapeName: 'Open E',
    slots: [
      { fret: 0 },
      { fret: 0 },
      { fret: 1, finger: 1 },
      { fret: 2, finger: 3 },
      { fret: 2, finger: 2 },
      { fret: 0 },
    ],
    tip: 'Strum all 6 strings! Keep finger 1 curled on the G string so the open B and high e strings ring out.',
  },
  {
    root: 'F',
    quality: 'major',
    id: 'F-easy',
    label: 'Easy',
    shapeName: 'Easy F (Mini-Barre)',
    slots: [
      { fret: 1, finger: 1 },
      { fret: 1, finger: 1 },
      { fret: 2, finger: 2 },
      { fret: 3, finger: 3 },
      'x',
      'x',
    ],
    barre: { fret: 1, finger: 1, fromStringIdx: 0, toStringIdx: 1 },
    tip: 'Beginner-friendly 4-string F: flatten finger 1 across the top two strings (e & B) at fret 1.',
  },
  {
    root: 'G',
    quality: 'major',
    id: 'G-open',
    label: 'Open',
    shapeName: 'Open G',
    slots: [
      { fret: 3, finger: 3 },
      { fret: 0 },
      { fret: 0 },
      { fret: 0 },
      { fret: 2, finger: 1 },
      { fret: 3, finger: 2 },
    ],
    tip: 'Strum all 6 strings! Middle finger (2) on low E, index (1) on A, and ring (3) on high e.',
  },
  {
    root: 'A',
    quality: 'major',
    id: 'A-open',
    label: 'Open',
    shapeName: 'Open A',
    slots: [
      { fret: 0 },
      { fret: 2, finger: 3 },
      { fret: 2, finger: 2 },
      { fret: 2, finger: 1 },
      { fret: 0 },
      'x',
    ],
    tip: 'Tuck fingers 1, 2, and 3 tightly side-by-side inside fret 2 — strum from the open A string down.',
  },
  {
    root: 'B',
    quality: 'major',
    id: 'B-easy',
    label: 'Easy',
    shapeName: 'Easy B (4-String)',
    slots: [
      { fret: 2, finger: 1 },
      { fret: 4, finger: 4 },
      { fret: 4, finger: 3 },
      { fret: 4, finger: 2 },
      'x',
      'x',
    ],
    tip: 'No full barre needed! Place finger 1 on high e (fret 2) and stack fingers 2–4 on fret 4; strum top 4 strings.',
  },

  // Classic Open Minor Chords
  {
    root: 'A',
    quality: 'minor',
    id: 'Am-open',
    label: 'Open',
    shapeName: 'Open Am',
    slots: [
      { fret: 0 },
      { fret: 1, finger: 1 },
      { fret: 2, finger: 3 },
      { fret: 2, finger: 2 },
      { fret: 0 },
      'x',
    ],
    tip: 'Classic Open A Minor — strum 5 strings from the open A string down.',
  },
  {
    root: 'E',
    quality: 'minor',
    id: 'Em-open',
    label: 'Open',
    shapeName: 'Open Em',
    slots: [
      { fret: 0 },
      { fret: 0 },
      { fret: 0 },
      { fret: 2, finger: 3 },
      { fret: 2, finger: 2 },
      { fret: 0 },
    ],
    tip: 'The easiest 2-finger open chord on guitar — strum all 6 strings!',
  },
  {
    root: 'D',
    quality: 'minor',
    id: 'Dm-open',
    label: 'Open',
    shapeName: 'Open Dm',
    slots: [
      { fret: 1, finger: 1 },
      { fret: 3, finger: 3 },
      { fret: 2, finger: 2 },
      { fret: 0 },
      'x',
      'x',
    ],
    tip: 'Open D Minor on the top 4 strings — rich, warm acoustic minor sound.',
  },

  // Classic Open 7th & Color Chords
  {
    root: 'C',
    quality: 'maj7',
    id: 'Cmaj7-open',
    label: 'Open',
    shapeName: 'Open Cmaj7',
    slots: [
      { fret: 0 },
      { fret: 0 },
      { fret: 0 },
      { fret: 2, finger: 2 },
      { fret: 3, finger: 3 },
      'x',
    ],
    tip: 'Just lift finger 1 off an Open C chord to let the open B string sing as the Major 7th!',
  },
  {
    root: 'C',
    quality: 'add9',
    id: 'Cadd9-open',
    label: 'Open',
    shapeName: 'Open Cadd9',
    slots: [
      { fret: 3, finger: 4 },
      { fret: 3, finger: 3 },
      { fret: 0 },
      { fret: 2, finger: 1 },
      { fret: 3, finger: 2 },
      'x',
    ],
    tip: 'Acoustic pop & rock favorite — pivots effortlessly back and forth with Open G!',
  },
  {
    root: 'G',
    quality: 'dom7',
    id: 'G7-open',
    label: 'Open',
    shapeName: 'Open G7',
    slots: [
      { fret: 1, finger: 1 },
      { fret: 0 },
      { fret: 0 },
      { fret: 0 },
      { fret: 2, finger: 2 },
      { fret: 3, finger: 3 },
    ],
    tip: 'Classic Open G7 — pulls strongly back to Open C Major.',
  },
  {
    root: 'E',
    quality: 'm7add9',
    id: 'Em9-open',
    label: 'Open',
    shapeName: 'Open Em9',
    slots: [
      { fret: 2, finger: 3 },
      { fret: 0 },
      { fret: 0 },
      { fret: 0 },
      { fret: 2, finger: 2 },
      { fret: 0 },
    ],
    tip: 'Gorgeous, effortless 2-finger Open Em7add9 (Em9) — all 6 strings ring out!',
  },
]

function buildSlotsFromRaw(
  rootId: ChordRootId,
  qualityId: ChordQualityId,
  rawSlots: readonly [
    RawOpenSlot,
    RawOpenSlot,
    RawOpenSlot,
    RawOpenSlot,
    RawOpenSlot,
    RawOpenSlot,
  ],
): {
  strings: readonly ChordStringSlot[]
  minFret: number
  maxFret: number
} {
  const rootDef = getChordRootDef(rootId)
  let minPositiveFret = Number.POSITIVE_INFINITY
  let maxFret = 0

  const strings: ChordStringSlot[] = rawSlots.map((spec, displayStringIdx) => {
    if (spec === 'x') {
      return { kind: 'muted', displayStringIdx }
    }
    const midi = STD_MIDIS_HIGH_TO_LOW[displayStringIdx] + spec.fret
    const semi = (midi - rootDef.chroma + 120) % 12
    const info = getIntervalInfo(semi, qualityId)
    const note = spellChordNote(rootId, semi, qualityId)

    if (spec.fret > 0) {
      minPositiveFret = Math.min(minPositiveFret, spec.fret)
      maxFret = Math.max(maxFret, spec.fret)
    }

    if (!('finger' in spec)) {
      return {
        kind: 'open',
        displayStringIdx,
        fret: 0,
        midi,
        note,
        interval: info.label,
        role: info.role,
      }
    }
    return {
      kind: 'fretted',
      displayStringIdx,
      fret: spec.fret,
      finger: spec.finger,
      midi,
      note,
      interval: info.label,
      role: info.role,
    }
  })

  const hasOpen = strings.some((s) => s.kind === 'open')
  const minFret = hasOpen
    ? 0
    : Number.isFinite(minPositiveFret)
      ? minPositiveFret
      : 0

  return { strings, minFret, maxFret }
}

function voicingSignature(strings: readonly ChordStringSlot[]): string {
  return strings
    .map((s) => (s.kind === 'muted' ? 'x' : String(s.fret)))
    .join('-')
}

function instantiateMovableTemplate(
  template: MovableChordTemplate,
  rootId: ChordRootId,
  qualityId: ChordQualityId,
  rootFret: number,
): ChordVoicingDef | null {
  const rawSlots: RawOpenSlot[] = []
  let minFretUsed = Number.POSITIVE_INFINITY
  let maxFretUsed = 0

  for (let sIdx = 0; sIdx < 6; sIdx++) {
    const slot = template.slots[sIdx]
    if (!slot) {
      rawSlots.push('x')
      continue
    }
    const fret = rootFret + slot.offset
    if (fret < 0 || fret > 16) return null
    if (fret === 0 && !template.allowOpenStrings) return null

    if (fret === 0) {
      rawSlots.push({ fret: 0 })
    } else {
      rawSlots.push({ fret, finger: slot.finger })
    }
    minFretUsed = Math.min(minFretUsed, fret)
    maxFretUsed = Math.max(maxFretUsed, fret)
  }

  // Keep playable span realistic (max 4 frets among fretted notes)
  const frettedFrets = rawSlots
    .filter(
      (s): s is { fret: number; finger: ChordFinger } =>
        typeof s === 'object' && 'finger' in s,
    )
    .map((s) => s.fret)
  if (frettedFrets.length === 0) return null
  const minFretted = Math.min(...frettedFrets)
  const maxFretted = Math.max(...frettedFrets)
  if (maxFretted - minFretted > 4) return null

  const built = buildSlotsFromRaw(
    rootId,
    qualityId,
    rawSlots as [
      RawOpenSlot,
      RawOpenSlot,
      RawOpenSlot,
      RawOpenSlot,
      RawOpenSlot,
      RawOpenSlot,
    ],
  )

  let barre: ChordBarreSpec | undefined
  if (template.barre) {
    const barreFret = rootFret + template.barre.offset
    if (barreFret > 0) {
      // Only attach barre visual if at least 2 fretted strings actually use that barre finger at that fret
      const count = built.strings.filter(
        (s) =>
          s.kind === 'fretted' &&
          s.fret === barreFret &&
          s.finger === template.barre!.finger,
      ).length
      if (count >= 2) {
        barre = {
          fret: barreFret,
          finger: template.barre.finger,
          fromStringIdx: template.barre.fromStringIdx,
          toStringIdx: template.barre.toStringIdx,
        }
      }
    }
  }

  const anchorFret = built.minFret === 0 ? 0 : minFretted
  const label =
    anchorFret === 0
      ? template.shapeName
      : `Fret ${anchorFret} · ${template.shapeName}`

  return {
    id: `${rootId}-${qualityId}-${template.id}-f${rootFret}`,
    label,
    shapeName: template.shapeName,
    minFret: built.minFret,
    maxFret: built.maxFret,
    strings: built.strings,
    barre,
    tip: template.tip,
  }
}

const voicingCache = new Map<string, readonly ChordVoicingDef[]>()

/**
 * Generates all playable voicings for any of the 12 roots x 23 qualities,
 * walking cleanly up the guitar neck from Open (fret 0) up through fret 15+.
 */
export function getChordVoicings(
  rootId: ChordRootId,
  qualityId: ChordQualityId,
): readonly ChordVoicingDef[] {
  const cacheKey = `${rootId}:${qualityId}`
  const cached = voicingCache.get(cacheKey)
  if (cached) return cached

  const rootDef = getChordRootDef(rootId)
  const results: ChordVoicingDef[] = []
  const seen = new Set<string>()

  // 1. Hand-crafted open / beginner voicings first
  for (const ov of OPEN_VOICINGS) {
    if (ov.root !== rootId || ov.quality !== qualityId) continue
    const built = buildSlotsFromRaw(rootId, qualityId, ov.slots)
    const sig = voicingSignature(built.strings)
    if (seen.has(sig)) continue
    seen.add(sig)
    results.push({
      id: ov.id,
      label: ov.label,
      shapeName: ov.shapeName,
      minFret: built.minFret,
      maxFret: built.maxFret,
      strings: built.strings,
      barre: ov.barre,
      tip: ov.tip,
    })
  }

  // 2. Movable CAGED / Jazz templates across both lower and upper octaves (up to fret 15)
  const templates = MOVABLE_TEMPLATES[qualityId] ?? []
  for (const tpl of templates) {
    const openStringChroma = STD_MIDIS_HIGH_TO_LOW[tpl.rootStringIdx] % 12
    const baseRootFret = (rootDef.chroma - openStringChroma + 12) % 12

    for (const octaveShift of [0, 12]) {
      const rootFret = baseRootFret + octaveShift
      if (rootFret > 15) continue

      const voicing = instantiateMovableTemplate(
        tpl,
        rootId,
        qualityId,
        rootFret,
      )
      if (!voicing) continue

      const sig = voicingSignature(voicing.strings)
      if (seen.has(sig)) continue
      seen.add(sig)
      results.push(voicing)
    }
  }

  // Sort cleanly climbing up the neck: lowest fret first, then lower maxFret, then Open/Easy priority
  results.sort((a, b) => {
    if (a.minFret !== b.minFret) return a.minFret - b.minFret
    const aEasy = a.id.endsWith('-easy') || a.id.endsWith('-open') ? 0 : 1
    const bEasy = b.id.endsWith('-easy') || b.id.endsWith('-open') ? 0 : 1
    if (aEasy !== bEasy) return aEasy - bEasy
    return a.maxFret - b.maxFret
  })

  voicingCache.set(cacheKey, results)
  return results
}

/**
 * Picks the voicing index whose neck position best matches the chosen NeckZoneId,
 * letting players switch C -> D -> E -> F -> G -> A -> B while staying in the same neck region!
 */
export function pickVoicingForNeckZone(
  voicings: readonly ChordVoicingDef[],
  zoneId: NeckZoneId,
): number {
  if (voicings.length <= 1 || zoneId === 'all') return 0
  if (zoneId === 'open') return 0

  const zone = NECK_ZONES.find((z) => z.id === zoneId)
  if (!zone) return 0

  let bestIdx = 0
  let bestScore = Number.POSITIVE_INFINITY

  for (let i = 0; i < voicings.length; i++) {
    const v = voicings[i]
    const frettedFrets = v.strings
      .filter((s) => s.kind === 'fretted')
      .map((s) => s.fret)
    const anchor =
      v.minFret === 0
        ? 0
        : frettedFrets.length > 0
          ? Math.min(...frettedFrets)
          : v.minFret
    const center = (anchor + v.maxFret) / 2

    const inRangePenalty =
      anchor >= zone.minBound && anchor <= zone.maxBound ? 0 : 12
    const score = inRangePenalty + Math.abs(center - zone.targetFret)

    if (score < bestScore) {
      bestScore = score
      bestIdx = i
    }
  }

  return bestIdx
}

/**
 * Computes the zoomed 8-fret horizontal window (startFret..endFret) for any voicing
 * so upper-neck chords at fret 8 or fret 12 stay large, centered, and crystal clear.
 */
export function computeChordFretWindow(
  voicing: ChordVoicingDef,
  fullNeck: boolean,
): { startFret: number; endFret: number } {
  if (fullNeck) {
    return {
      startFret: 0,
      endFret: Math.max(16, voicing.maxFret + 1),
    }
  }

  // Keep Open..7 window for open/low-neck chords
  if (voicing.minFret === 0 || voicing.maxFret <= 6) {
    return { startFret: 0, endFret: 7 }
  }

  // For upper-neck voicings, center a crisp 8-column window around the voicing
  const startFret = Math.max(1, voicing.minFret - 1)
  const endFret = Math.max(startFret + 7, voicing.maxFret + 1)
  return { startFret, endFret }
}

// ---------- Backward-Compatible Basic Chords Exports (C, D, E, F, G, A, B) ----------

const BASIC_IDS: readonly BasicChordId[] = ['C', 'D', 'E', 'F', 'G', 'A', 'B']

export const BASIC_CHORDS: readonly BasicChordDef[] = BASIC_IDS.map((id) => {
  const chips = getChordFormulaChips(id, 'major')
  return {
    id,
    name: `${id} Major`,
    formulaNotes: [chips[0].note, chips[1].note, chips[2].note] as const,
    voicings: getChordVoicings(id, 'major'),
  }
})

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
