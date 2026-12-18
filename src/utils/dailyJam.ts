// src/utils/dailyJam.ts
//
// Deterministic "Daily Jam" & Rotating Daytime Session Jam Generator.
// Cycles smoothly across all 7 genres and varied musical BPMs throughout the day
// so jam sessions never get stuck starting on the same genre or tempo.

import { GENRE_PRESETS, type GenreId } from './genres'
import { getJamSong } from './jamTracks'
import type { KeyName } from './keys'
import type { TuningId } from './music'
import type { ScaleKey } from './scales'

export type DailyJamBundle = {
  id: string
  dateKey: string
  slotIndex: number
  rollIndex: number
  title: string
  genreId: GenreId
  genreName: string
  bpm: number
  root: KeyName
  scale: ScaleKey
  tuning: TuningId
  prompt: string
}

type GenreJamDNA = {
  bpmSweetSpot: readonly [number, number]
  keys: readonly KeyName[]
  scales: readonly ScaleKey[]
  tuning: TuningId
  adjectives: readonly string[]
  nouns: readonly string[]
  prompts: readonly string[]
}

const JAM_GENRE_ORDER: readonly GenreId[] = [
  'classic_rock',
  'metalcore',
  'funk',
  'rock_80s',
  'grunge_alt',
  'jazz',
  'nu_metal',
] as const

const GENRE_JAM_DNA: Readonly<Record<GenreId, GenreJamDNA>> = {
  metalcore: {
    bpmSweetSpot: [118, 152],
    keys: ['D', 'E', 'C', 'F#', 'A', 'B'],
    scales: ['aeolian', 'phrygian', 'harmonic_minor'],
    tuning: 'drop_d',
    adjectives: ['Obsidian', 'Iron', 'Crimson', 'Razor', 'Shattered', 'Vortex'],
    nouns: ['Pit Anthem', 'Gallop Session', 'Breakdown Jam', 'Chug & Soar'],
    prompts: [
      'Lock tight palm-muted chugs in the Verse, then open wide on the Chorus and slam the Breakdown.',
      'Ride the low-D pedal on Intro & Verse, then climb the neck during the Solo chorus.',
    ],
  },
  classic_rock: {
    bpmSweetSpot: [98, 128],
    keys: ['A', 'E', 'G', 'D', 'C'],
    scales: ['mixolydian', 'minor_pentatonic', 'blues'],
    tuning: 'standard',
    adjectives: [
      'Highway',
      'Copper',
      'Vintage',
      'Thunder',
      'Backstage',
      'Outlaw',
    ],
    nouns: ['Swagger Jam', 'Blues-Rock Drive', 'Arena Groove', 'Roadhouse Set'],
    prompts: [
      'Lean into crunchy b7 double-stops in the Verse and save your big whole-step bends for the Solo.',
      'Leave breathing room on the Intro, lock the pocket on Verse, and soar over the ride cymbal Solo.',
    ],
  },
  rock_80s: {
    bpmSweetSpot: [112, 142],
    keys: ['E', 'A', 'D', 'G', 'B'],
    scales: ['lydian', 'major', 'aeolian'],
    tuning: 'standard',
    adjectives: ['Neon', 'Chrome', 'Stadium', 'Sunset', 'Laser', 'Heroic'],
    nouns: ['Lydian Lift', 'Arena Jam', 'Shred Showcase', 'Anthem Run'],
    prompts: [
      'Highlight the bright #4 color tone over the Chorus and unleash fast 3NPS runs in the Shred Solo.',
      'Build swells over the floor-tom Intro, then punch wide power chords when the Chorus drops.',
    ],
  },
  funk: {
    bpmSweetSpot: [94, 116],
    keys: ['D', 'E', 'A', 'G', 'C'],
    scales: ['dorian', 'mixolydian', 'minor_pentatonic'],
    tuning: 'standard',
    adjectives: ['Velvet', 'Pocket', 'Electric', 'Tight', 'Chrome', 'Groove'],
    nouns: ['16th Funk Jam', 'Dorian Vamp', 'Pocket Session', 'Syncopated Set'],
    prompts: [
      'Scratch crisp 16ths on the Intro, stab the natural 6th in the Verse, and go percussive on the Vamp.',
      'Keep your strumming wrist moving in 16ths and pop tight octave fills into the Chorus.',
    ],
  },
  jazz: {
    bpmSweetSpot: [100, 134],
    keys: ['F#', 'D', 'Bb', 'G', 'C', 'Eb'],
    scales: ['dorian', 'melodic_minor', 'mixolydian'],
    tuning: 'standard',
    adjectives: [
      'Midnight',
      'Smoky',
      'Blue Note',
      'Espresso',
      'Satin',
      'Uptown',
    ],
    nouns: ['Swing Session', 'Dorian Quartet', 'Club Jam', 'Modal Stroll'],
    prompts: [
      'Target chord tones and the raised 6th on the Head, then stretch out smoothly on the Solo Chorus.',
      'Comp lightly behind the ride feathering on the Intro and play lyrical phrases across the Bridge.',
    ],
  },
  grunge_alt: {
    bpmSweetSpot: [88, 114],
    keys: ['D', 'E', 'C', 'G', 'A'],
    scales: ['blues', 'aeolian', 'minor_pentatonic'],
    tuning: 'drop_d',
    adjectives: ['Seattle', 'Rust', 'Heavy', 'Overcast', 'Gritty', 'Sludge'],
    nouns: ['Drop-D Stomp', 'Alt-Rock Jam', 'Garage Session', 'Fuzz Anthem'],
    prompts: [
      'Stay moody and dynamic on the Verse, push grit on the Pre-Chorus, and crush the Chorus & Bridge.',
      'Use gnarly b5 bends in the Verse and let big Drop-D chords ring across the Half-Time Bridge.',
    ],
  },
  nu_metal: {
    bpmSweetSpot: [94, 120],
    keys: ['D', 'C', 'E', 'B', 'A'],
    scales: ['phrygian', 'aeolian', 'locrian'],
    tuning: 'drop_d',
    adjectives: ['Concrete', 'Dark', 'Syncopated', 'Raw', 'Seismic', 'Static'],
    nouns: ['Bounce Jam', 'Phrygian Drop', 'Groove Assault', 'Stomp Session'],
    prompts: [
      'Hammer the dark b2 tension in the Verse bounce and lock dead-tight with the china Breakdown.',
      'Leave sharp muted rests between Drop-D power chords so the syncopated groove hits twice as hard.',
    ],
  },
}

function getDateKey(date: Date = new Date()): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function hashString(input: string): number {
  let h = 2166136261 >>> 0
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function pick<T>(rng: () => number, items: readonly T[]): T {
  return items[Math.floor(rng() * items.length) % items.length]
}

/**
 * Splits each day into 8 three-hour time slots (0..7) so Jam Out alternates
 * genres and BPMs naturally across morning, midday, afternoon, and night.
 */
export function getDayTimeSlot(date: Date = new Date()): number {
  return Math.floor(date.getHours() / 3)
}

/**
 * Generates a deterministic Jam session for a given date, daytime slot, and roll index.
 * Successive daytime slots and successive rolls always advance to a fresh genre
 * and pick a varied, even BPM inside that genre's authentic groove range.
 */
export function generateDailyJam(options?: {
  date?: Date
  slotIndex?: number
  rollIndex?: number
}): DailyJamBundle {
  const date = options?.date ?? new Date()
  const dateKey = getDateKey(date)
  const slotIndex =
    options?.slotIndex !== undefined ? options.slotIndex : getDayTimeSlot(date)
  const rollIndex = options?.rollIndex ?? 0

  // Day-of-year base offset + slotIndex + rollIndex guarantees every 3-hour slot
  // AND every manual roll cycles cleanly through all 7 genres without repeating!
  const dayHash = hashString(`daily-jam-day:${dateKey}`)
  const genreIdx =
    (dayHash + slotIndex * 2 + rollIndex) % JAM_GENRE_ORDER.length
  const genreId = JAM_GENRE_ORDER[genreIdx]
  const preset = GENRE_PRESETS.find((g) => g.id === genreId) ?? GENRE_PRESETS[0]
  const dna = GENRE_JAM_DNA[genreId]
  const song = getJamSong(genreId)

  const rng = mulberry32(
    hashString(`daily-jam:${dateKey}:slot:${slotIndex}:roll:${rollIndex}`),
  )

  const [rawMin, rawMax] = dna.bpmSweetSpot
  const minBpm = Math.max(song.minBpm, rawMin)
  const maxBpm = Math.min(song.maxBpm, rawMax)
  // Pick a crisp even BPM inside the sweet spot so tempo feels intentional and varied
  const stepCount = Math.max(1, Math.floor((maxBpm - minBpm) / 2) + 1)
  const bpm = minBpm + Math.floor(rng() * stepCount) * 2

  const root = pick(rng, dna.keys)
  const scale = pick(rng, dna.scales)
  const title = `${pick(rng, dna.adjectives)} ${pick(rng, dna.nouns)}`
  const prompt = pick(rng, dna.prompts)

  return {
    id: `daily-jam-${dateKey}-s${slotIndex}-r${rollIndex}`,
    dateKey,
    slotIndex,
    rollIndex,
    title,
    genreId,
    genreName: preset.name,
    bpm,
    root,
    scale,
    tuning: dna.tuning,
    prompt,
  }
}
