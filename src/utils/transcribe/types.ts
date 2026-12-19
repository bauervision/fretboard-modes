// src/utils/transcribe/types.ts

import type { ChordQualityId, ChordRootId } from '../chords'
import type { ResolvedExercise } from '../exercises'
import type { KeyName } from '../keys'
import type { TuningId } from '../music'
import type { ScaleKey } from '../scales'

export type QuantizeGrid = '8th' | '16th' | 'triplet'

export type RawBasicPitchFrames = {
  frames: number[][]
  onsets: number[][]
  contours: number[][]
}

export type RawNoteEvent = {
  id: string
  startTimeSec: number
  durationSec: number
  midi: number
  amplitude: number
  /** Pitch bend curve in semitones relative to base midi (from Basic Pitch contours) */
  pitchBends?: number[]
}

export type NoteUserOverride = {
  /** Force this note onto a specific display string index (0 = high e ... 5 = low E) */
  stringIdx?: number
  /** Hide/mute a ghost note without losing the raw transcription */
  muted?: boolean
}

export type ChordSegment = {
  id: string
  startTimeSec: number
  endTimeSec: number
  startBeat: number
  durationBeats: number
  label: string
  root: ChordRootId
  quality: ChordQualityId
  confidence: number
}

export type NeckPositionPreset = {
  id: number
  label: string
  shortLabel: string
  centerFret: number
  minFret: number
  maxFret: number
}

export const NECK_POSITION_PRESETS: readonly NeckPositionPreset[] = [
  {
    id: 0,
    label: 'Open / 1st Pos (0–4)',
    shortLabel: 'Open / 1st',
    centerFret: 1.5,
    minFret: 0,
    maxFret: 4,
  },
  {
    id: 1,
    label: '2nd Position (2–6)',
    shortLabel: 'Pos 2 (2–6)',
    centerFret: 4,
    minFret: 2,
    maxFret: 6,
  },
  {
    id: 2,
    label: '3rd Position (5–9)',
    shortLabel: 'Pos 3 (5–9)',
    centerFret: 7,
    minFret: 5,
    maxFret: 9,
  },
  {
    id: 3,
    label: '4th Position (7–11)',
    shortLabel: 'Pos 4 (7–11)',
    centerFret: 9,
    minFret: 7,
    maxFret: 11,
  },
  {
    id: 4,
    label: '5th Position (9–13)',
    shortLabel: 'Pos 5 (9–13)',
    centerFret: 11,
    minFret: 9,
    maxFret: 13,
  },
  {
    id: 5,
    label: 'High Neck (12–17)',
    shortLabel: 'Pos 6 (12+)',
    centerFret: 14,
    minFret: 12,
    maxFret: 17,
  },
] as const

export type TranscriptionSettings = {
  /** Basic Pitch onset activation threshold (0.15 - 0.85, lower = more notes) */
  onsetThreshold: number
  /** Basic Pitch frame activation threshold (0.15 - 0.80, lower = longer/more notes) */
  frameThreshold: number
  /** Minimum note length in milliseconds to reject transient ghost blips */
  minNoteDurationMs: number
  /** Minimum note amplitude (0..1) filter */
  minAmplitude: number
  /** Normalize quiet Suno passages before ML inference */
  adaptiveLeveling: boolean
  /** Song tempo in BPM */
  bpm: number
  /** Downbeat offset in seconds */
  downbeatOffsetSec: number
  /** Subdivision snap grid */
  quantizeGrid: QuantizeGrid
  /** Guitar tuning */
  tuning: TuningId
  /** Capo fret (0 = no capo, 1..9 = capo fret) */
  capo: number
  /** Target neck position index into NECK_POSITION_PRESETS (0..5) */
  targetPosition: number
  /** Prefer open strings (relative to capo) when in Position 0 */
  preferOpenStrings: boolean
  /** Maximum ergonomic fret stretch within a simultaneous chord/pinch */
  maxFretSpan: number
  /** Detected or user-chosen key root */
  keyRoot: KeyName
  /** Detected or user-chosen key scale */
  keyScale: ScaleKey
}

export const DEFAULT_TRANSCRIPTION_SETTINGS: TranscriptionSettings = {
  onsetThreshold: 0.42,
  frameThreshold: 0.28,
  minNoteDurationMs: 75,
  minAmplitude: 0.14,
  adaptiveLeveling: true,
  bpm: 96,
  downbeatOffsetSec: 0,
  quantizeGrid: '16th',
  tuning: 'standard',
  capo: 0,
  targetPosition: 0,
  preferOpenStrings: true,
  maxFretSpan: 4,
  keyRoot: 'A',
  keyScale: 'minor',
}

export type StepAudioBinding = {
  stepIndex: number
  startTimeSec: number
  durationSec: number
  primaryNoteId: string
  allNoteIds: string[]
  /** Candidate display string indices that can play the primary note's pitch */
  alternativeStrings: number[]
}

export type SolvedTranscription = {
  exercise: ResolvedExercise
  bindings: StepAudioBinding[]
  noteCount: number
  mutedCount: number
  averageFret: number
  fretRange: [number, number]
}
