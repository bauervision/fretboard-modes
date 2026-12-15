// src/utils/dailyRiff.ts
//
// Deterministic Phrase-Grammar "Riff of the Day" Composer + localStorage Favorites.
// Generates genuinely playable, genre-authentic guitar riffs seeded by calendar
// date (YYYY-MM-DD) + roll index, outputting standard CuratedLickDef objects so
// every daily riff works seamlessly with 14 keys, Standard & Drop D, Position Spans
// (1–4 Pos / Full Neck), engraved SVG TAB, and Studio Audio playback.

import type {
  CuratedLickDef,
  ExerciseDifficulty,
  ExerciseFeel,
  LickStepSpec,
} from './exercises'
import { GENRE_PRESETS, type GenreId } from './genres'
import type { KeyName } from './keys'
import type { TuningId } from './music'
import type { ScaleKey } from './scales'

const SAVED_RIFFS_STORAGE_KEY = 'fretboard-modes:saved-riffs:v1'

export type SavedRiffRecord = {
  lick: CuratedLickDef
  root: KeyName
  tuning: TuningId
  savedAt: string
}

// ---------- Deterministic Date Seeding ----------

export function getTodayDateKey(date: Date = new Date()): string {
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

// ---------- Genre Musical DNA Profiles ----------

type GenreRiffDNA = {
  scales: readonly ScaleKey[]
  tuning: TuningId
  bpmRange: readonly [number, number]
  feel: ExerciseFeel
  difficulties: readonly ExerciseDifficulty[]
  adjectives: readonly string[]
  nouns: readonly string[]
  preferredKeys: readonly KeyName[]
  whyTemplates: readonly string[]
}

const GENRE_DNA: Readonly<Record<GenreId, GenreRiffDNA>> = {
  metalcore: {
    scales: ['aeolian', 'phrygian', 'harmonic_minor'],
    tuning: 'drop_d',
    bpmRange: [138, 166],
    feel: 'straight',
    difficulties: ['intermediate', 'shred'],
    adjectives: [
      'Obsidian',
      'Iron',
      'Shattered',
      'Crimson',
      'Vortex',
      'Phantom',
      'Razor',
      'Tempest',
    ],
    nouns: [
      'Gallop Cascade',
      'Breakdown Climb',
      'Pedal Assault',
      'Pit-Starter Run',
      'Fretboard Surge',
      'Chug & Soar',
    ],
    preferredKeys: ['E', 'D', 'C', 'F#', 'A', 'B'],
    whyTemplates: [
      'Locks a tight Drop-D palm-muted pedal groove into a climbing legato burst and a soaring high-neck bend.',
      'Balances percussive low-string chugs with melodic minor leaps and an expressive upper-register peak.',
    ],
  },
  jazz: {
    scales: ['dorian', 'mixolydian', 'melodic_minor'],
    tuning: 'standard',
    bpmRange: [108, 134],
    feel: 'swing',
    difficulties: ['intermediate', 'shred'],
    adjectives: [
      'Midnight',
      'Velvet',
      'Blue Note',
      'Uptown',
      'Satin',
      'Smoky',
      'Amber-Lit',
      'Espresso',
    ],
    nouns: [
      'Dorian Line',
      'Enclosure Flow',
      'Swing Turnaround',
      'Bebop Cascade',
      '7th Arpeggio Walk',
      'Modal Resolution',
    ],
    preferredKeys: ['F#', 'D', 'G', 'Bb', 'C', 'Eb', 'A'],
    whyTemplates: [
      'Weaves swung 7th-chord guide tones and smooth legato enclosures right into the mode’s signature color note.',
      'Uses lyrical jazz phrasing with chord-tone targets and relaxed swing timing resolving cleanly to the root.',
    ],
  },
  classic_rock: {
    scales: ['mixolydian', 'minor_pentatonic', 'blues'],
    tuning: 'standard',
    bpmRange: [106, 128],
    feel: 'straight',
    difficulties: ['beginner', 'intermediate'],
    adjectives: [
      'Highway',
      'Thunder',
      'Vintage',
      'Backstage',
      'Jukebox',
      'Outlaw',
      'Midnight',
      'Copper',
    ],
    nouns: [
      'Pentatonic Hook',
      'Swagger Riff',
      'Blues-Rock Turnaround',
      'Double-Bend Lick',
      'Arena Groove',
      'Slide & Sting',
    ],
    preferredKeys: ['A', 'E', 'G', 'D', 'C', 'B'],
    whyTemplates: [
      'Punches with classic rock pentatonic swagger, juicy full-step bends, and gritty b7 attitude.',
      'Combines driving 8th-note phrasing with vocal bends and a singing vibrato landing right on the tonic.',
    ],
  },
  rock_80s: {
    scales: ['lydian', 'aeolian', 'major'],
    tuning: 'standard',
    bpmRange: [122, 148],
    feel: 'straight',
    difficulties: ['intermediate', 'shred'],
    adjectives: [
      'Neon',
      'Skyline',
      'Chrome',
      'Starlight',
      'Electric',
      'Sunset',
      'Turbo',
      'Laser',
    ],
    nouns: [
      'Lydian Soar',
      'Arena Shred Run',
      'Legato Flight',
      'Hair-Metal Climb',
      'Heroic Bend Line',
      'Synthwave Lead',
    ],
    preferredKeys: ['E', 'A', 'D', 'G', 'F#', 'B'],
    whyTemplates: [
      'Delivers big 80s arena-rock energy with liquid hammer-on bursts, dramatic slides, and a sustained high bend.',
      'Spotlights bright heroic modal intervals over driving rock phrasing built for singing lead sustain.',
    ],
  },
  funk: {
    scales: ['dorian', 'mixolydian', 'minor_pentatonic'],
    tuning: 'standard',
    bpmRange: [98, 118],
    feel: 'straight',
    difficulties: ['beginner', 'intermediate'],
    adjectives: [
      'Pocket',
      'Tight',
      'Velvet',
      'Groove',
      'Spanky',
      'Syncopated',
      'Chrome',
      'Uptown',
    ],
    nouns: [
      'Dorian Stab',
      '16th-Note Pocket',
      'Slide-In Groove',
      'Octave Pop Riff',
      'Rhythm Bounce',
      'Clean Snap Line',
    ],
    preferredKeys: ['D', 'E', 'A', 'G', 'C', 'F'],
    whyTemplates: [
      'Locks tightly into a percussive 16th-note pocket using snappy slides and funky Dorian 6th accents.',
      'Mixes crisp muted punctuation with bouncy syncopated stabs that pop on a glassy clean tone.',
    ],
  },
  grunge_alt: {
    scales: ['blues', 'minor_pentatonic', 'aeolian'],
    tuning: 'drop_d',
    bpmRange: [92, 116],
    feel: 'straight',
    difficulties: ['beginner', 'intermediate'],
    adjectives: [
      'Seattle',
      'Flannel',
      'Rainy',
      'Rust',
      'Basement',
      'Fuzzy',
      'Sludge',
      'Static',
    ],
    nouns: [
      'Drop-D Crawl',
      'Sludge Bend Riff',
      'Alt-Rock Hook',
      'Gritty Walkdown',
      'Heavy Blues Line',
      'Garage Anthem',
    ],
    preferredKeys: ['D', 'E', 'C', 'G', 'A', 'F#'],
    whyTemplates: [
      'Leans into dark Drop-D sludge weight, gritty half-step tension, and moody bends that snarl under crunch.',
      'Combines brooding low-string riffs with raw blues-inflected slides and heavy alt-rock resolve.',
    ],
  },
  nu_metal: {
    scales: ['phrygian', 'locrian', 'aeolian'],
    tuning: 'drop_d',
    bpmRange: [104, 132],
    feel: 'straight',
    difficulties: ['beginner', 'intermediate'],
    adjectives: [
      'Drop-Tuned',
      'Concrete',
      'Sub-Bass',
      'Venom',
      'Static',
      'Kinetic',
      'Fracture',
      'Bounce',
    ],
    nouns: [
      'Phrygian Bounce',
      'b2 Tension Riff',
      'Syncopated Chug',
      'Half-Step Stomp',
      'Groove Breakdown',
      'Dark Octave Jab',
    ],
    preferredKeys: ['D', 'E', 'C', 'C#', 'F#', 'G'],
    whyTemplates: [
      'Hammers sinister half-step Phrygian b2 tension over bouncy Drop-D palm-muted syncopation.',
      'Builds heavy head-nodding groove from tight palm mutes, angular octave leaps, and dissonant slides.',
    ],
  },
}

// ---------- Phrase-Grammar Motif Composers ----------

function composeMotifSteps(
  genre: GenreId,
  scale: ScaleKey,
  rng: () => number,
): LickStepSpec[] {
  const isPent = scale === 'minor_pentatonic' || scale === 'pentatonic'
  const isSixNote = scale === 'blues'
  const n = isPent ? 5 : isSixNote ? 6 : 7
  // Characteristic degree index inside scale
  const charDeg =
    scale === 'phrygian' || scale === 'locrian'
      ? 1
      : scale === 'lydian' || scale === 'blues'
        ? 3
        : scale === 'dorian'
          ? 5
          : n - 1

  const steps: LickStepSpec[] = []

  if (genre === 'metalcore') {
    // 1. Opening Drop-D pedal gallop (5-6 notes)
    const pedalTargets = pick(rng, [
      [2, 3, 4],
      [2, 5, 4],
      [4, 5, 2],
      [1, 2, 4],
    ])
    steps.push(
      {
        degree: 0,
        octave: 0,
        durationBeats: 0.25,
        technique: 'palm_mute',
        preferredString: 5,
      },
      {
        degree: 0,
        octave: 0,
        durationBeats: 0.25,
        technique: 'palm_mute',
        preferredString: 5,
      },
      {
        degree: pedalTargets[0] % n,
        octave: 0,
        durationBeats: 0.25,
        technique: 'pick',
        preferredString: 5,
      },
      {
        degree: 0,
        octave: 0,
        durationBeats: 0.25,
        technique: 'palm_mute',
        preferredString: 5,
      },
      {
        degree: pedalTargets[1] % n,
        octave: 0,
        durationBeats: 0.25,
        technique: 'slide_up',
        preferredString: 4,
      },
      {
        degree: pedalTargets[2] % n,
        octave: 0,
        durationBeats: 0.25,
        technique: 'hammer',
        preferredString: 4,
      },
    )
    // 2. Mid-neck ascending 3-note legato bursts
    const startDeg = pick(rng, [2, 3, 4]) % n
    steps.push(
      { degree: startDeg, octave: 1, durationBeats: 0.25, technique: 'pick' },
      {
        degree: (startDeg + 1) % n,
        octave: startDeg + 1 >= n ? 2 : 1,
        durationBeats: 0.25,
        technique: 'hammer',
      },
      {
        degree: (startDeg + 2) % n,
        octave: startDeg + 2 >= n ? 2 : 1,
        durationBeats: 0.25,
        technique: 'hammer',
      },
      {
        degree: (startDeg + 3) % n,
        octave: startDeg + 3 >= n ? 2 : 1,
        durationBeats: 0.25,
        technique: 'slide_up',
      },
    )
    // 3. Climax high bend + pull-off cascade back to root
    const bendDeg = pick(rng, [4, 5, 6]) % n
    steps.push(
      {
        degree: bendDeg,
        octave: 2,
        durationBeats: 0.75,
        technique: 'bend_full',
        bendSemitones: 2,
        minFret: 10,
      },
      {
        degree: 0,
        octave: 2,
        durationBeats: 0.5,
        technique: 'vibrato',
        minFret: 10,
      },
      {
        degree: (n - 1) % n,
        octave: 1,
        durationBeats: 0.25,
        technique: 'pull',
      },
      {
        degree: (n - 2) % n,
        octave: 1,
        durationBeats: 0.25,
        technique: 'pull',
      },
      {
        degree: 4 % n,
        octave: 1,
        durationBeats: 0.25,
        technique: 'slide_down',
      },
      { degree: 2 % n, octave: 1, durationBeats: 0.25, technique: 'pull' },
      { degree: 0, octave: 1, durationBeats: 1, technique: 'vibrato' },
    )
  } else if (genre === 'jazz') {
    // 1. Arpeggio ascent (1-3-5-7) with swing feel
    const arpOrder = pick(rng, [
      [0, 2, 4, 6],
      [2, 4, 6, 0],
      [0, 2, 4, 5],
    ])
    steps.push(
      {
        degree: arpOrder[0] % n,
        octave: 1,
        durationBeats: 0.5,
        technique: 'pick',
      },
      {
        degree: arpOrder[1] % n,
        octave: 1,
        durationBeats: 0.5,
        technique: 'hammer',
      },
      {
        degree: arpOrder[2] % n,
        octave: 1,
        durationBeats: 0.5,
        technique: 'pick',
      },
      {
        degree: arpOrder[3] % n,
        octave: arpOrder[3] === 0 ? 2 : 1,
        durationBeats: 0.5,
        technique: 'slide_up',
      },
    )
    // 2. Characteristic modal color target + scalar enclosure
    steps.push(
      { degree: charDeg % n, octave: 2, durationBeats: 0.5, technique: 'pick' },
      {
        degree: (charDeg + 1) % n,
        octave: charDeg + 1 >= n ? 3 : 2,
        durationBeats: 0.5,
        technique: 'hammer',
      },
      { degree: charDeg % n, octave: 2, durationBeats: 0.5, technique: 'pull' },
      {
        degree: (charDeg - 1 + n) % n,
        octave: 2,
        durationBeats: 0.5,
        technique: 'pick',
      },
      { degree: 4 % n, octave: 1, durationBeats: 0.5, technique: 'slide_down' },
      { degree: 2 % n, octave: 1, durationBeats: 0.5, technique: 'pull' },
      { degree: 1 % n, octave: 1, durationBeats: 0.5, technique: 'pick' },
      { degree: 0, octave: 1, durationBeats: 1.5, technique: 'vibrato' },
    )
  } else if (genre === 'funk') {
    // Tight 16th-note syncopated pocket stabs + Dorian 6th pop
    const stabDeg = pick(rng, [charDeg % n, 4 % n, 2 % n])
    steps.push(
      { degree: 0, octave: 1, durationBeats: 0.25, technique: 'palm_mute' },
      { degree: 0, octave: 1, durationBeats: 0.5, technique: 'pick' },
      {
        degree: (n - 1) % n,
        octave: 0,
        durationBeats: 0.25,
        technique: 'hammer',
      },
      { degree: 0, octave: 1, durationBeats: 0.25, technique: 'pick' },
      { degree: 2 % n, octave: 1, durationBeats: 0.25, technique: 'slide_up' },
      { degree: stabDeg, octave: 1, durationBeats: 0.5, technique: 'pick' },
      { degree: 4 % n, octave: 1, durationBeats: 0.25, technique: 'pull' },
      { degree: 2 % n, octave: 1, durationBeats: 0.25, technique: 'pull' },
      { degree: 0, octave: 2, durationBeats: 0.5, technique: 'pick' },
      {
        degree: stabDeg,
        octave: 1,
        durationBeats: 0.25,
        technique: 'slide_down',
      },
      {
        degree: (n - 1) % n,
        octave: 1,
        durationBeats: 0.25,
        technique: 'hammer',
      },
      { degree: 0, octave: 2, durationBeats: 0.75, technique: 'vibrato' },
      { degree: 0, octave: 1, durationBeats: 0.75, technique: 'pick' },
    )
  } else if (genre === 'rock_80s') {
    // 80s arena-rock legato climb + soaring Lydian/minor bend
    const peakDeg = pick(rng, [charDeg % n, 4 % n, 5 % n])
    steps.push(
      { degree: 0, octave: 1, durationBeats: 0.25, technique: 'pick' },
      { degree: 1 % n, octave: 1, durationBeats: 0.25, technique: 'hammer' },
      { degree: 2 % n, octave: 1, durationBeats: 0.25, technique: 'hammer' },
      { degree: 3 % n, octave: 1, durationBeats: 0.25, technique: 'slide_up' },
      { degree: 4 % n, octave: 1, durationBeats: 0.25, technique: 'hammer' },
      { degree: 5 % n, octave: 1, durationBeats: 0.25, technique: 'hammer' },
      { degree: 0, octave: 2, durationBeats: 0.25, technique: 'pick' },
      { degree: 2 % n, octave: 2, durationBeats: 0.25, technique: 'hammer' },
      {
        degree: peakDeg,
        octave: 2,
        durationBeats: 0.75,
        technique: 'bend_full',
        bendSemitones: 2,
        minFret: 10,
      },
      { degree: 4 % n, octave: 2, durationBeats: 0.5, technique: 'vibrato' },
      { degree: 3 % n, octave: 2, durationBeats: 0.25, technique: 'pull' },
      { degree: 2 % n, octave: 2, durationBeats: 0.25, technique: 'pull' },
      {
        degree: 1 % n,
        octave: 2,
        durationBeats: 0.25,
        technique: 'slide_down',
      },
      { degree: 0, octave: 2, durationBeats: 1.25, technique: 'vibrato' },
    )
  } else if (genre === 'nu_metal') {
    // Drop-D Phrygian b2 bounce + dissonant octave jab
    steps.push(
      {
        degree: 0,
        octave: 0,
        durationBeats: 0.25,
        technique: 'palm_mute',
        preferredString: 5,
      },
      {
        degree: 1 % n,
        octave: 0,
        durationBeats: 0.25,
        technique: 'hammer',
        preferredString: 5,
      },
      {
        degree: 0,
        octave: 0,
        durationBeats: 0.25,
        technique: 'palm_mute',
        preferredString: 5,
      },
      {
        degree: 0,
        octave: 0,
        durationBeats: 0.25,
        technique: 'palm_mute',
        preferredString: 5,
      },
      { degree: 1 % n, octave: 1, durationBeats: 0.5, technique: 'slide_up' },
      { degree: 0, octave: 1, durationBeats: 0.25, technique: 'pull' },
      {
        degree: 0,
        octave: 0,
        durationBeats: 0.25,
        technique: 'palm_mute',
        preferredString: 5,
      },
      {
        degree: 4 % n,
        octave: 0,
        durationBeats: 0.25,
        technique: 'pick',
        preferredString: 5,
      },
      {
        degree: 3 % n,
        octave: 0,
        durationBeats: 0.25,
        technique: 'slide_down',
        preferredString: 5,
      },
      {
        degree: 1 % n,
        octave: 0,
        durationBeats: 0.5,
        technique: 'bend_half',
        bendSemitones: 1,
        preferredString: 5,
      },
      { degree: 0, octave: 1, durationBeats: 0.5, technique: 'pick' },
      { degree: 1 % n, octave: 1, durationBeats: 0.25, technique: 'hammer' },
      {
        degree: 0,
        octave: 0,
        durationBeats: 1,
        technique: 'vibrato',
        preferredString: 5,
      },
    )
  } else if (genre === 'grunge_alt') {
    // Heavy Drop-D sludge crawl + gritty blues/b5 bend
    steps.push(
      {
        degree: 0,
        octave: 0,
        durationBeats: 0.5,
        technique: 'pick',
        preferredString: 5,
      },
      {
        degree: 2 % n,
        octave: 0,
        durationBeats: 0.25,
        technique: 'hammer',
        preferredString: 5,
      },
      {
        degree: 3 % n,
        octave: 0,
        durationBeats: 0.5,
        technique: 'slide_up',
        preferredString: 5,
      },
      {
        degree: 2 % n,
        octave: 0,
        durationBeats: 0.25,
        technique: 'pull',
        preferredString: 5,
      },
      {
        degree: 0,
        octave: 0,
        durationBeats: 0.5,
        technique: 'palm_mute',
        preferredString: 5,
      },
      { degree: 4 % n, octave: 1, durationBeats: 0.5, technique: 'pick' },
      {
        degree: 3 % n,
        octave: 1,
        durationBeats: 0.75,
        technique: 'bend_half',
        bendSemitones: 1,
      },
      { degree: 2 % n, octave: 1, durationBeats: 0.25, technique: 'pull' },
      { degree: 0, octave: 1, durationBeats: 0.5, technique: 'vibrato' },
      {
        degree: (n - 1) % n,
        octave: 0,
        durationBeats: 0.25,
        technique: 'slide_down',
      },
      {
        degree: 0,
        octave: 0,
        durationBeats: 1.25,
        technique: 'vibrato',
        preferredString: 5,
      },
    )
  } else {
    // Classic Rock: pentatonic/Mixolydian swagger + double bend turnaround
    const climbStart = pick(rng, [0, 1, 2]) % n
    steps.push(
      { degree: climbStart, octave: 1, durationBeats: 0.5, technique: 'pick' },
      {
        degree: (climbStart + 1) % n,
        octave: 1,
        durationBeats: 0.25,
        technique: 'hammer',
      },
      {
        degree: (climbStart + 2) % n,
        octave: 1,
        durationBeats: 0.25,
        technique: 'slide_up',
      },
      {
        degree: (climbStart + 3) % n,
        octave: 1,
        durationBeats: 0.5,
        technique: 'pick',
      },
      {
        degree: (n - 2) % n,
        octave: 1,
        durationBeats: 0.75,
        technique: 'bend_full',
        bendSemitones: 2,
      },
      { degree: 0, octave: 2, durationBeats: 0.5, technique: 'pick' },
      {
        degree: (n - 1) % n,
        octave: 1,
        durationBeats: 0.25,
        technique: 'pull',
      },
      {
        degree: (n - 2) % n,
        octave: 1,
        durationBeats: 0.25,
        technique: 'pull',
      },
      {
        degree: 2 % n,
        octave: 1,
        durationBeats: 0.5,
        technique: 'bend_half',
        bendSemitones: 1,
      },
      { degree: 1 % n, octave: 1, durationBeats: 0.25, technique: 'pull' },
      { degree: 0, octave: 1, durationBeats: 1.25, technique: 'vibrato' },
    )
  }

  // Slight melodic variation per roll: swap a mid-phrase inflection or extra grace slide
  if (rng() > 0.5 && steps.length >= 6) {
    const mid = Math.floor(steps.length / 2)
    if (steps[mid].technique === 'pick') {
      steps[mid] = { ...steps[mid], technique: 'slide_up' }
    }
  }

  return steps
}

export type DailyRiffBundle = {
  dateKey: string
  rollIndex: number
  recommendedRoot: KeyName
  lick: CuratedLickDef
}

/**
 * Generates today's deterministic Riff of the Day (or an on-demand fresh roll
 * for any specific genre) using musical phrase grammars.
 */
export function generateDailyRiff(options?: {
  dateKey?: string
  genre?: GenreId
  rollIndex?: number
}): DailyRiffBundle {
  const dateKey = options?.dateKey ?? getTodayDateKey()
  const rollIndex = options?.rollIndex ?? 0
  const seedStr = `fm-daily:${dateKey}:${options?.genre ?? 'auto'}:${rollIndex}`
  const rng = mulberry32(hashString(seedStr))

  const genre: GenreId =
    options?.genre ??
    pick(
      rng,
      GENRE_PRESETS.map((g) => g.id),
    )
  const dna = GENRE_DNA[genre]

  const scale = pick(rng, dna.scales)
  const recommendedRoot = pick(rng, dna.preferredKeys)
  const [minBpm, maxBpm] = dna.bpmRange
  const bpm =
    minBpm +
    Math.floor(rng() * Math.max(1, Math.floor((maxBpm - minBpm) / 2))) * 2
  const difficulty = pick(rng, dna.difficulties)
  const adj = pick(rng, dna.adjectives)
  const noun = pick(rng, dna.nouns)
  const why = pick(rng, dna.whyTemplates)

  const steps = composeMotifSteps(genre, scale, rng)
  const titlePrefix = rollIndex === 0 ? '' : `#${rollIndex + 1} · `

  const lick: CuratedLickDef = {
    id: `daily-${dateKey}-${genre}-r${rollIndex}`,
    title: `${titlePrefix}${adj} ${noun}`,
    genre,
    difficulty,
    scale,
    recommendedTuning: dna.tuning,
    bpm,
    feel: dna.feel,
    whyItSounds: `Daily Riff (${dateKey}): ${why}`,
    anchorString: dna.tuning === 'drop_d' ? 5 : 4,
    steps,
  }

  return {
    dateKey,
    rollIndex,
    recommendedRoot,
    lick,
  }
}

// ---------- Saved Daily Riff Favorites (localStorage) ----------

function isValidSavedRiffRecord(v: unknown): v is SavedRiffRecord {
  if (!v || typeof v !== 'object') return false
  const rec = v as Record<string, unknown>
  const lick = rec.lick as Record<string, unknown> | undefined
  return (
    typeof rec.root === 'string' &&
    (rec.tuning === 'standard' || rec.tuning === 'drop_d') &&
    typeof rec.savedAt === 'string' &&
    !!lick &&
    typeof lick.id === 'string' &&
    typeof lick.title === 'string' &&
    typeof lick.genre === 'string' &&
    typeof lick.scale === 'string' &&
    Array.isArray(lick.steps) &&
    lick.steps.length > 0
  )
}

export function loadSavedRiffs(
  storage: Storage | null = typeof window !== 'undefined'
    ? window.localStorage
    : null,
): SavedRiffRecord[] {
  if (!storage) return []
  try {
    const raw = storage.getItem(SAVED_RIFFS_STORAGE_KEY)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter(isValidSavedRiffRecord)
  } catch {
    return []
  }
}

export function persistSavedRiffs(
  riffs: readonly SavedRiffRecord[],
  storage: Storage | null = typeof window !== 'undefined'
    ? window.localStorage
    : null,
): void {
  if (!storage) return
  try {
    storage.setItem(SAVED_RIFFS_STORAGE_KEY, JSON.stringify(riffs))
  } catch {
    // Ignore storage quota / private mode errors cleanly
  }
}
