// src/utils/music.ts

import { get as getScale } from '@tonaljs/scale'
import { chroma, enharmonic, pitchClass, simplify } from '@tonaljs/note'
import { resolveScaleDef, type ScaleDef } from './scales'

export type TuningId = 'standard' | 'drop_d'

export type TuningDef = {
  id: TuningId
  label: string
  shortLabel: string
  /** Open note names from low (6th) to high (1st) */
  notesLowToHigh: readonly string[]
  /** Open MIDI pitches from low (6th) to high (1st) */
  midiLowToHigh: readonly number[]
  /** Display labels from high (1st) to low (6th) for fretboard gutter */
  displayLabelsHighToLow: readonly string[]
}

export const TUNINGS: Readonly<Record<TuningId, TuningDef>> = {
  standard: {
    id: 'standard',
    label: 'Standard (E A D G B e)',
    shortLabel: 'Std',
    notesLowToHigh: ['E', 'A', 'D', 'G', 'B', 'E'],
    midiLowToHigh: [40, 45, 50, 55, 59, 64],
    displayLabelsHighToLow: ['e', 'B', 'G', 'D', 'A', 'E'],
  },
  drop_d: {
    id: 'drop_d',
    label: 'Drop D (D A D G B e)',
    shortLabel: 'Drop D',
    notesLowToHigh: ['D', 'A', 'D', 'G', 'B', 'E'],
    midiLowToHigh: [38, 45, 50, 55, 59, 64],
    displayLabelsHighToLow: ['e', 'B', 'G', 'D', 'A', 'D'],
  },
} as const

export const TUNING_LIST: readonly TuningDef[] = [
  TUNINGS.standard,
  TUNINGS.drop_d,
]

export function getTuningDef(tuning: TuningId = 'standard'): TuningDef {
  return TUNINGS[tuning] ?? TUNINGS.standard
}

export function isTuningId(v: unknown): v is TuningId {
  return v === 'standard' || v === 'drop_d'
}

/** Standard tuning from low (6th) to high (1st) */
export const standardTuning = TUNINGS.standard.notesLowToHigh

/** Standard tuning MIDI pitches from low E2 (6th) to high E4 (1st) */
export const STANDARD_TUNING_MIDI = TUNINGS.standard.midiLowToHigh

/** Display labels from high (1st) to low (6th) for fretboard gutter */
export const DISPLAY_STRING_LABELS = TUNINGS.standard.displayLabelsHighToLow

const CHROMATIC_SHARP = [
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

const CHROMATIC_FLAT = [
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

const INTERVAL_LABEL_MAP: Readonly<Record<string, string>> = {
  '1P': 'R',
  '2d': 'bb2',
  '2m': 'b2',
  '2M': '2',
  '2A': '#2',
  '3d': 'bb3',
  '3m': 'b3',
  '3M': '3',
  '3A': '#3',
  '4d': 'b4',
  '4P': '4',
  '4A': '#4',
  '5d': 'b5',
  '5P': '5',
  '5A': '#5',
  '6d': 'bb6',
  '6m': 'b6',
  '6M': '6',
  '6A': 'b7',
  '7d': 'bb7',
  '7m': 'b7',
  '7M': '7',
}

export function formatInterval(tonalInterval: string): string {
  return INTERVAL_LABEL_MAP[tonalInterval] ?? tonalInterval
}

/** Return the chromatic pitch class at the given fret on a string */
export function noteAtFret(
  openNote: string,
  fret: number,
  preferFlats = false,
): string {
  const pc = pitchClass(openNote)
  const c = chroma(pc)
  if (typeof c !== 'number') {
    throw new Error('Invalid open note: ' + openNote)
  }
  const idx = (((c + fret) % 12) + 12) % 12
  return preferFlats ? CHROMATIC_FLAT[idx] : CHROMATIC_SHARP[idx]
}

function normalizeTonic(root: string): string {
  return (
    root.charAt(0).toUpperCase() +
    (root.charAt(1) === '#' || root.charAt(1) === 'b' ? root.charAt(1) : '') +
    root.slice(2)
  )
}

/**
 * Clean up double accidentals (e.g. F## -> G, Bbb -> A) so fretboard badges
 * remain crisp and readable while preserving normal single flats/sharps.
 */
export function formatDisplayNote(note: string, preferFlats: boolean): string {
  const pc = pitchClass(note)
  if (!pc) return note

  if (!pc.includes('##') && !pc.includes('bb')) {
    return pc
  }

  const simplified = simplify(pc)
  if (preferFlats && simplified.includes('#')) {
    return enharmonic(simplified) || simplified
  }
  if (!preferFlats && simplified.includes('b')) {
    return enharmonic(simplified) || simplified
  }
  return simplified
}

export type ScaleToneInfo = {
  note: string
  interval: string
  degree: number
  chroma: number
  isRoot: boolean
  isCharacteristic: boolean
}

export type ScaleData = {
  tonic: string
  def: ScaleDef | null
  notes: string[]
  intervals: string[]
  chromas: number[]
  characteristicIntervals: readonly string[]
  byChroma: Map<number, ScaleToneInfo>
}

export function getScaleData(root: string, scale: string): ScaleData {
  const tonic = normalizeTonic(root)
  const def = resolveScaleDef(scale)
  const preferFlats = tonic.includes('b') || tonic === 'F'

  const candidates = def?.tonalNames?.length
    ? [...def.tonalNames]
    : [scale, scale.replace(/_/g, ' ')]

  let rawNotes: string[] = []
  let rawIntervals: string[] = []

  for (const name of candidates) {
    const res = getScale(`${tonic} ${name}`)
    if (res.notes.length) {
      rawNotes = res.notes
      rawIntervals = res.intervals
      break
    }
  }

  if (rawNotes.length === 0) {
    rawNotes = [tonic]
    rawIntervals = ['1P']
  }

  const notes = rawNotes.map((n) => formatDisplayNote(n, preferFlats))
  const intervals = rawIntervals.map((iv) => formatInterval(iv))
  const chromas = rawNotes.map((n) => chroma(n))

  const characteristicIntervals = def?.characteristicIntervals ?? []
  const charSet = new Set(characteristicIntervals)

  const byChroma = new Map<number, ScaleToneInfo>()
  for (let i = 0; i < notes.length; i++) {
    const c = chromas[i]
    const interval = intervals[i] ?? String(i + 1)
    byChroma.set(c, {
      note: notes[i],
      interval,
      degree: i + 1,
      chroma: c,
      isRoot: i === 0,
      isCharacteristic: charSet.has(interval),
    })
  }

  return {
    tonic,
    def,
    notes,
    intervals,
    chromas,
    characteristicIntervals,
    byChroma,
  }
}

/** Get all spelled scale notes for any root/scale */
export function getScaleNotes(root: string, scale: string): string[] {
  return getScaleData(root, scale).notes
}
