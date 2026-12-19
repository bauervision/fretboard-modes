// src/utils/transcribe/basicPitchRunner.ts
//
// Lazy-loaded in-browser Spotify Basic Pitch runner.
// Runs inference once per audio upload and retains raw frame/onset/contour matrices
// so sensitivity / min-duration adjustments re-extract notes in milliseconds.

import type { RawBasicPitchFrames, RawNoteEvent } from './types'

const MODEL_PATH = '/models/basic-pitch/model.json'
const GUITAR_MIN_FREQ_HZ = 70 // Just below Drop D (D2 = 73.4 Hz)
const GUITAR_MAX_FREQ_HZ = 1400 // Above 22nd fret high E (1318.5 Hz)
const ANNOTATIONS_FPS = 22050 / 256 // ~86.13 frames per second

type BasicPitchModule = typeof import('@spotify/basic-pitch')

let cachedModulePromise: Promise<BasicPitchModule> | null = null
let cachedModelInstance: InstanceType<BasicPitchModule['BasicPitch']> | null =
  null

async function loadBasicPitchModule(): Promise<BasicPitchModule> {
  if (!cachedModulePromise) {
    cachedModulePromise = import('@spotify/basic-pitch')
  }
  return cachedModulePromise
}

async function getModelInstance(): Promise<
  InstanceType<BasicPitchModule['BasicPitch']>
> {
  const mod = await loadBasicPitchModule()
  if (!cachedModelInstance) {
    cachedModelInstance = new mod.BasicPitch(MODEL_PATH)
  }
  return cachedModelInstance
}

/**
 * Runs Basic Pitch neural inference on a mono 22,050 Hz Float32Array.
 * Returns raw frames, onsets, and pitch contours so thresholds can be tuned live.
 */
export async function runBasicPitchInference(
  mono22kSamples: Float32Array,
  onProgress?: (percent: number, stage: string) => void,
): Promise<RawBasicPitchFrames> {
  onProgress?.(0.05, 'Loading Basic Pitch guitar model...')
  const basicPitch = await getModelInstance()
  await basicPitch.model

  onProgress?.(0.15, 'Transcribing guitar notes & pitch bends...')

  const frames: number[][] = []
  const onsets: number[][] = []
  const contours: number[][] = []

  await basicPitch.evaluateModel(
    mono22kSamples,
    (f, o, c) => {
      for (let i = 0; i < f.length; i++) frames.push(f[i])
      for (let i = 0; i < o.length; i++) onsets.push(o[i])
      for (let i = 0; i < c.length; i++) contours.push(c[i])
    },
    (pct) => {
      onProgress?.(
        0.15 + pct * 0.8,
        `Transcribing audio (${Math.round(pct * 100)}%)...`,
      )
    },
  )

  onProgress?.(1, 'Extraction complete')
  return { frames, onsets, contours }
}

/**
 * Extracts note events + pitch bends from cached Basic Pitch frame matrices.
 * Runs in milliseconds so live Sensitivity / Min Duration sliders update immediately.
 */
export async function extractNotesFromBasicPitchFrames(
  rawFrames: RawBasicPitchFrames,
  options: {
    onsetThreshold: number
    frameThreshold: number
    minNoteDurationMs: number
  },
): Promise<RawNoteEvent[]> {
  const mod = await loadBasicPitchModule()
  const minNoteFrames = Math.max(
    2,
    Math.round((options.minNoteDurationMs / 1000) * ANNOTATIONS_FPS),
  )

  const polyNotes = mod.outputToNotesPoly(
    rawFrames.frames,
    rawFrames.onsets,
    options.onsetThreshold,
    options.frameThreshold,
    minNoteFrames,
    true,
    GUITAR_MAX_FREQ_HZ,
    GUITAR_MIN_FREQ_HZ,
    true,
    11,
  )

  const withBends = mod.addPitchBendsToNoteEvents(
    rawFrames.contours,
    polyNotes,
    25,
  )
  const timed = mod.noteFramesToTime(withBends)

  const seenCounts = new Map<string, number>()

  // Convert Basic Pitch contour bin offsets (3 bins = 1 semitone) to semitones
  return timed
    .filter((n) => n.durationSeconds > 0.01)
    .sort((a, b) => a.startTimeSeconds - b.startTimeSeconds)
    .map((n) => {
      const baseKey = `bp-${Math.round(n.startTimeSeconds * 100)}-${Math.round(n.pitchMidi)}`
      const count = seenCounts.get(baseKey) ?? 0
      seenCounts.set(baseKey, count + 1)
      return {
        id: count === 0 ? baseKey : `${baseKey}-${count}`,
        startTimeSec: n.startTimeSeconds,
        durationSec: n.durationSeconds,
        midi: Math.round(n.pitchMidi),
        amplitude: n.amplitude,
        pitchBends: n.pitchBends
          ? n.pitchBends.map((bins) => bins / 3)
          : undefined,
      }
    })
}
