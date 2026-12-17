// src/utils/dailyRiff.ts
//
// Deterministic Multi-Archetype "Riff of the Day" Composer + localStorage Favorites.
// Uses 28 distinct genre-specific rhythmic & melodic blueprints (4 per genre) paired
// with genre-authentic cadences (palm-muted breakdown stabs, high climax bends,
// staccato funk octave pops, swung jazz guide-tone landings, descending slide
// turnarounds, and occasional singing vibrato) so every roll feels genuinely fresh.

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
    bpmRange: [138, 168],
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
      'Breakdown Stomp',
      'Pedal Assault',
      'Pit-Starter Run',
      'Fretboard Surge',
      'Chug & Cut',
    ],
    preferredKeys: ['E', 'D', 'C', 'F#', 'A', 'B'],
    whyTemplates: [
      'Locks syncopated Drop-D palm-muted chugs into tight rhythmic cuts and sharp modal leaps.',
      'Pairs classic Swedish-style open-string pedals with aggressive upper-neck runs and punchy breakdown stops.',
      'Starts high on the neck with a descending shred cascade that slams directly into a tight low-string gallop.',
    ],
  },
  jazz: {
    scales: ['dorian', 'mixolydian', 'melodic_minor'],
    tuning: 'standard',
    bpmRange: [106, 136],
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
      'Guide-Tone Call',
    ],
    preferredKeys: ['F#', 'D', 'G', 'Bb', 'C', 'Eb', 'A'],
    whyTemplates: [
      'Weaves swung 7th-chord arpeggios and crisp enclosures straight into an open-ended guide tone.',
      'Uses lyrical call-and-response jazz phrasing with syncopated chord-tone landings instead of rock vibrato.',
      'Drops down from the mode’s raised color tone through fluid legato turns into a crisp swung cadence.',
    ],
  },
  classic_rock: {
    scales: ['mixolydian', 'minor_pentatonic', 'blues'],
    tuning: 'standard',
    bpmRange: [104, 130],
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
      'Blues Turnaround',
      'Double-Bend Lick',
      'Boogie Punch',
      'Slide & Sting',
    ],
    preferredKeys: ['A', 'E', 'G', 'D', 'C', 'B'],
    whyTemplates: [
      'Drives forward with vintage riff-rock swagger, gritty b7 attitude, and a punchy double-hit cutoff.',
      'Builds classic arena tension through repeating high bends and snappy blues-rock turnarounds.',
      'Tumbles from a high peak bend down the pentatonic box into a loose low-string slide-out.',
    ],
  },
  rock_80s: {
    scales: ['lydian', 'aeolian', 'major'],
    tuning: 'standard',
    bpmRange: [124, 152],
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
      'Heroic Peak Bend',
      'Neo-Classical Cut',
    ],
    preferredKeys: ['E', 'A', 'D', 'G', 'F#', 'B'],
    whyTemplates: [
      'Launches up the neck in liquid hammer-on bursts and finishes high on a soaring full-step bend.',
      'Uses neo-classical 4-note descending sequences and bright heroic intervals for crisp stadium shred.',
      'Alternates high-energy pedal hooks with sharp staccato power stabs and expressive lead slides.',
    ],
  },
  funk: {
    scales: ['dorian', 'mixolydian', 'minor_pentatonic'],
    tuning: 'standard',
    bpmRange: [96, 118],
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
      'Clean Chop Line',
    ],
    preferredKeys: ['D', 'E', 'A', 'G', 'C', 'F'],
    whyTemplates: [
      'Locks into a razor-tight 16th-note pocket with ghosted mutes and crisp staccato Dorian 6th pops.',
      'Bounces across snappy slap-style octaves and upbeat syncopated slides with zero wasted sustain.',
      'Drops crisp percussive chops and quick pull-offs straight into a sudden dead-stop funk stab.',
    ],
  },
  grunge_alt: {
    scales: ['blues', 'minor_pentatonic', 'aeolian'],
    tuning: 'drop_d',
    bpmRange: [90, 118],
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
      'Drop-D Stomp',
      'Sludge Bend Riff',
      'Alt-Rock Hook',
      'Gritty Walkdown',
      'Angular Jump',
      'Garage Cutoff',
    ],
    preferredKeys: ['D', 'E', 'C', 'G', 'A', 'F#'],
    whyTemplates: [
      'Crushes with slow Drop-D sludge weight, raw b5 snarls, and an abrupt heavy palm-muted cutoff.',
      'Pairs angular 90s alt-rock octave leaps with dragging half-step bends and gritty slide-outs.',
      'Drives a brooding garage-rock hook with raw unpolished timing and punchy low-string resolves.',
    ],
  },
  nu_metal: {
    scales: ['phrygian', 'locrian', 'aeolian'],
    tuning: 'drop_d',
    bpmRange: [102, 134],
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
      'b2 Tension Slam',
      'Syncopated Chug',
      'Half-Step Stomp',
      'Groove Breakdown',
      'Dissonant Jab',
    ],
    preferredKeys: ['D', 'E', 'C', 'C#', 'F#', 'G'],
    whyTemplates: [
      'Hammers sinister Phrygian b2 tension over bouncy Drop-D syncopation with sudden dead-stop chugs.',
      'Juxtaposes heavy low-string palm mutes with eerie high-octave jabs and crisp staccato hits.',
      'Slams angular tritone and half-step slides straight into a tight triple-chug breakdown finish.',
    ],
  },
}

// ---------- Multi-Archetype Phrase-Grammar Composers (28 Blueprints!) ----------

function composeMetalcore(
  n: number,
  charDeg: number,
  rng: () => number,
): LickStepSpec[] {
  const archetype = Math.floor(rng() * 4)

  if (archetype === 0) {
    // Syncopated Breakdown Chug — heavy percussive rhythm ending on tight dead-stop double chug!
    const accent = pick(rng, [1, 2, 4]) % n
    return [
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
        degree: 0,
        octave: 0,
        durationBeats: 0.5,
        technique: 'pick',
        preferredString: 5,
      },
      {
        degree: accent,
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
      {
        degree: (accent + 1) % n,
        octave: 0,
        durationBeats: 0.25,
        technique: 'slide_up',
        preferredString: 4,
      },
      {
        degree: charDeg % n,
        octave: 0,
        durationBeats: 0.5,
        technique: 'pick',
        preferredString: 4,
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
      {
        degree: 1 % n,
        octave: 0,
        durationBeats: 0.25,
        technique: 'bend_half',
        bendSemitones: 1,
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
        durationBeats: 0.5,
        technique: 'palm_mute',
        preferredString: 5,
      },
    ]
  }

  if (archetype === 1) {
    // Swedish 5-3-0 Melodic Pedal — ascending harmony leaps finishing HIGH on an accented punch!
    const targets = pick(rng, [
      [4, 2, 5, 4, 2, 0],
      [5, 4, 2, 4, 5, 6],
      [2, 3, 4, 5, 4, 6],
    ])
    return [
      {
        degree: 0,
        octave: 0,
        durationBeats: 0.25,
        technique: 'palm_mute',
        preferredString: 5,
      },
      {
        degree: targets[0] % n,
        octave: 1,
        durationBeats: 0.25,
        technique: 'pick',
        preferredString: 4,
      },
      {
        degree: 0,
        octave: 0,
        durationBeats: 0.25,
        technique: 'palm_mute',
        preferredString: 5,
      },
      {
        degree: targets[1] % n,
        octave: 1,
        durationBeats: 0.25,
        technique: 'pick',
        preferredString: 4,
      },
      {
        degree: 0,
        octave: 0,
        durationBeats: 0.25,
        technique: 'palm_mute',
        preferredString: 5,
      },
      {
        degree: targets[2] % n,
        octave: 1,
        durationBeats: 0.25,
        technique: 'hammer',
        preferredString: 3,
      },
      {
        degree: targets[3] % n,
        octave: 1,
        durationBeats: 0.25,
        technique: 'pull',
        preferredString: 3,
      },
      {
        degree: 0,
        octave: 0,
        durationBeats: 0.25,
        technique: 'palm_mute',
        preferredString: 5,
      },
      {
        degree: targets[4] % n,
        octave: 1,
        durationBeats: 0.25,
        technique: 'slide_up',
        preferredString: 3,
      },
      {
        degree: targets[5] % n,
        octave: 1,
        durationBeats: 0.25,
        technique: 'hammer',
        preferredString: 2,
      },
      {
        degree: 0,
        octave: 2,
        durationBeats: 0.25,
        technique: 'pick',
        preferredString: 1,
      },
      {
        degree: 2 % n,
        octave: 2,
        durationBeats: 0.5,
        technique: 'slide_up',
        preferredString: 1,
      },
      {
        degree: 4 % n,
        octave: 2,
        durationBeats: 0.75,
        technique: 'pick',
        preferredString: 0,
      },
    ]
  }

  if (archetype === 2) {
    // High-to-Low Shred Cascade — starts HIGH on fret 12+, tumbles down into a tight Drop-D slam!
    return [
      {
        degree: 4 % n,
        octave: 2,
        durationBeats: 0.25,
        technique: 'pick',
        minFret: 10,
      },
      {
        degree: 3 % n,
        octave: 2,
        durationBeats: 0.25,
        technique: 'pull',
        minFret: 9,
      },
      {
        degree: 2 % n,
        octave: 2,
        durationBeats: 0.25,
        technique: 'pull',
        minFret: 8,
      },
      {
        degree: 0,
        octave: 2,
        durationBeats: 0.25,
        technique: 'pick',
        minFret: 7,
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
        technique: 'slide_down',
      },
      { degree: 4 % n, octave: 1, durationBeats: 0.25, technique: 'pull' },
      { degree: 2 % n, octave: 1, durationBeats: 0.25, technique: 'pick' },
      { degree: 1 % n, octave: 1, durationBeats: 0.25, technique: 'pull' },
      { degree: 0, octave: 1, durationBeats: 0.25, technique: 'slide_down' },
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
        degree: 4 % n,
        octave: 0,
        durationBeats: 0.5,
        technique: 'pick',
        preferredString: 5,
      },
    ]
  }

  // Archetype 3: Gallop-to-Climax Bend — finishes on a soaring full-step bend peak (no drop back to root!)
  const bendDeg = pick(rng, [4, 5, 6]) % n
  return [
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
      degree: 2 % n,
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
      degree: 4 % n,
      octave: 0,
      durationBeats: 0.25,
      technique: 'slide_up',
      preferredString: 4,
    },
    {
      degree: 5 % n,
      octave: 0,
      durationBeats: 0.25,
      technique: 'hammer',
      preferredString: 4,
    },
    { degree: 0, octave: 1, durationBeats: 0.25, technique: 'pick' },
    { degree: 2 % n, octave: 1, durationBeats: 0.25, technique: 'hammer' },
    { degree: 4 % n, octave: 1, durationBeats: 0.25, technique: 'slide_up' },
    {
      degree: 0,
      octave: 2,
      durationBeats: 0.25,
      technique: 'pick',
      minFret: 9,
    },
    {
      degree: 2 % n,
      octave: 2,
      durationBeats: 0.25,
      technique: 'hammer',
      minFret: 10,
    },
    {
      degree: bendDeg,
      octave: 2,
      durationBeats: 1.0,
      technique: 'bend_full',
      bendSemitones: 2,
      minFret: 10,
    },
  ]
}

function composeJazz(
  n: number,
  charDeg: number,
  rng: () => number,
): LickStepSpec[] {
  const archetype = Math.floor(rng() * 4)

  if (archetype === 0) {
    // Bebop Enclosure landing cleanly on the 6th/3rd guide tone (crisp picked jazz finish!)
    return [
      { degree: 2 % n, octave: 1, durationBeats: 0.5, technique: 'pick' },
      { degree: 4 % n, octave: 1, durationBeats: 0.5, technique: 'hammer' },
      { degree: 6 % n, octave: 1, durationBeats: 0.5, technique: 'pick' },
      { degree: 1 % n, octave: 2, durationBeats: 0.5, technique: 'slide_up' },
      { degree: 0, octave: 2, durationBeats: 0.5, technique: 'pull' },
      { degree: (n - 1) % n, octave: 1, durationBeats: 0.5, technique: 'pick' },
      {
        degree: charDeg % n,
        octave: 1,
        durationBeats: 0.5,
        technique: 'hammer',
      },
      { degree: 4 % n, octave: 1, durationBeats: 0.5, technique: 'pull' },
      { degree: 1 % n, octave: 1, durationBeats: 0.5, technique: 'pick' },
      { degree: 2 % n, octave: 1, durationBeats: 1.0, technique: 'pick' },
    ]
  }

  if (archetype === 1) {
    // Ascending 7th Arpeggio into Syncopated High Color Tone (ends on a bright upper 6th/7th!)
    return [
      { degree: 0, octave: 1, durationBeats: 0.5, technique: 'pick' },
      { degree: 2 % n, octave: 1, durationBeats: 0.5, technique: 'hammer' },
      { degree: 4 % n, octave: 1, durationBeats: 0.5, technique: 'pick' },
      { degree: 6 % n, octave: 1, durationBeats: 0.5, technique: 'slide_up' },
      { degree: 0, octave: 2, durationBeats: 0.5, technique: 'pick' },
      { degree: 1 % n, octave: 2, durationBeats: 0.5, technique: 'hammer' },
      { degree: 2 % n, octave: 2, durationBeats: 0.5, technique: 'pull' },
      { degree: 0, octave: 2, durationBeats: 0.5, technique: 'pick' },
      {
        degree: charDeg % n,
        octave: 1,
        durationBeats: 0.5,
        technique: 'slide_up',
      },
      { degree: 6 % n, octave: 1, durationBeats: 0.75, technique: 'pick' },
    ]
  }

  if (archetype === 2) {
    // Syncopated Call-and-Response Motif (dotted rhythms + snappy short resolution!)
    return [
      { degree: 2 % n, octave: 1, durationBeats: 0.25, technique: 'hammer' },
      { degree: 4 % n, octave: 1, durationBeats: 0.75, technique: 'pick' },
      {
        degree: charDeg % n,
        octave: 1,
        durationBeats: 0.25,
        technique: 'hammer',
      },
      { degree: 4 % n, octave: 1, durationBeats: 0.5, technique: 'pull' },
      {
        degree: 2 % n,
        octave: 1,
        durationBeats: 0.75,
        technique: 'slide_down',
      },
      { degree: 0, octave: 2, durationBeats: 0.75, technique: 'pick' },
      { degree: 2 % n, octave: 2, durationBeats: 0.25, technique: 'hammer' },
      { degree: 1 % n, octave: 2, durationBeats: 0.5, technique: 'pull' },
      { degree: charDeg % n, octave: 1, durationBeats: 0.5, technique: 'pick' },
      { degree: 4 % n, octave: 1, durationBeats: 0.5, technique: 'pick' },
    ]
  }

  // Archetype 3: Descending Bluesy Dorian Walk ending in a smooth slide-in to the 3rd
  return [
    {
      degree: (charDeg + 1) % n,
      octave: 2,
      durationBeats: 0.5,
      technique: 'pick',
    },
    { degree: charDeg % n, octave: 2, durationBeats: 0.5, technique: 'pull' },
    { degree: 4 % n, octave: 2, durationBeats: 0.5, technique: 'pick' },
    { degree: 3 % n, octave: 2, durationBeats: 0.5, technique: 'slide_down' },
    { degree: 2 % n, octave: 2, durationBeats: 0.5, technique: 'pull' },
    { degree: 0, octave: 2, durationBeats: 0.5, technique: 'pick' },
    { degree: (n - 1) % n, octave: 1, durationBeats: 0.5, technique: 'pull' },
    { degree: charDeg % n, octave: 1, durationBeats: 0.5, technique: 'pick' },
    { degree: 4 % n, octave: 1, durationBeats: 0.5, technique: 'slide_down' },
    { degree: 2 % n, octave: 1, durationBeats: 0.5, technique: 'slide_up' },
  ]
}

function composeClassicRock(
  n: number,
  charDeg: number,
  rng: () => number,
): LickStepSpec[] {
  const archetype = Math.floor(rng() * 4)

  if (archetype === 0) {
    // Driving Low-String Boogie Swagger Hook ending on a crisp double-hit stab!
    return [
      {
        degree: 0,
        octave: 0,
        durationBeats: 0.5,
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
        degree: (n - 1) % n,
        octave: 0,
        durationBeats: 0.25,
        technique: 'hammer',
        preferredString: 4,
      },
      {
        degree: 0,
        octave: 1,
        durationBeats: 0.5,
        technique: 'pick',
        preferredString: 4,
      },
      {
        degree: 2 % n,
        octave: 1,
        durationBeats: 0.25,
        technique: 'bend_half',
        bendSemitones: 1,
      },
      { degree: 0, octave: 1, durationBeats: 0.25, technique: 'pull' },
      { degree: (n - 1) % n, octave: 0, durationBeats: 0.5, technique: 'pick' },
      { degree: 3 % n, octave: 0, durationBeats: 0.25, technique: 'slide_up' },
      { degree: 4 % n, octave: 0, durationBeats: 0.25, technique: 'pick' },
      { degree: 0, octave: 1, durationBeats: 0.25, technique: 'pick' },
      { degree: 0, octave: 1, durationBeats: 0.5, technique: 'pick' },
    ]
  }

  if (archetype === 1) {
    // Repeating Chuck Berry / Jimmy Page Double-Bend Climax (finishes HIGH!)
    return [
      {
        degree: 3 % n,
        octave: 1,
        durationBeats: 0.5,
        technique: 'bend_full',
        bendSemitones: 2,
      },
      { degree: 0, octave: 2, durationBeats: 0.25, technique: 'pick' },
      { degree: 1 % n, octave: 2, durationBeats: 0.25, technique: 'pick' },
      {
        degree: 3 % n,
        octave: 1,
        durationBeats: 0.5,
        technique: 'bend_full',
        bendSemitones: 2,
      },
      { degree: 0, octave: 2, durationBeats: 0.25, technique: 'pick' },
      { degree: 2 % n, octave: 2, durationBeats: 0.25, technique: 'pull' },
      { degree: 0, octave: 2, durationBeats: 0.25, technique: 'pull' },
      {
        degree: (n - 1) % n,
        octave: 1,
        durationBeats: 0.25,
        technique: 'pick',
      },
      { degree: 0, octave: 2, durationBeats: 0.25, technique: 'hammer' },
      {
        degree: 4 % n,
        octave: 2,
        durationBeats: 0.75,
        technique: 'bend_full',
        bendSemitones: 2,
      },
    ]
  }

  if (archetype === 2) {
    // High Bend Tumble into Low Slide-Down Blues Turnaround (no vibrato!)
    return [
      {
        degree: 4 % n,
        octave: 2,
        durationBeats: 0.5,
        technique: 'bend_full',
        bendSemitones: 2,
      },
      { degree: 3 % n, octave: 2, durationBeats: 0.25, technique: 'pull' },
      { degree: 2 % n, octave: 2, durationBeats: 0.25, technique: 'pull' },
      { degree: 0, octave: 2, durationBeats: 0.25, technique: 'pick' },
      {
        degree: (n - 1) % n,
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
      { degree: 3 % n, octave: 1, durationBeats: 0.25, technique: 'pull' },
      {
        degree: 2 % n,
        octave: 1,
        durationBeats: 0.5,
        technique: 'bend_half',
        bendSemitones: 1,
      },
      { degree: 0, octave: 1, durationBeats: 0.25, technique: 'pick' },
      {
        degree: (n - 1) % n,
        octave: 0,
        durationBeats: 0.25,
        technique: 'slide_down',
      },
      {
        degree: 0,
        octave: 0,
        durationBeats: 0.5,
        technique: 'pick',
        preferredString: 5,
      },
    ]
  }

  // Archetype 3: Singing Southern Mixolydian Lead (earns a warm vibrato on the 3rd/root!)
  return [
    { degree: (n - 1) % n, octave: 0, durationBeats: 0.25, technique: 'pick' },
    { degree: 0, octave: 1, durationBeats: 0.5, technique: 'slide_up' },
    { degree: 1 % n, octave: 1, durationBeats: 0.25, technique: 'hammer' },
    { degree: 2 % n, octave: 1, durationBeats: 0.5, technique: 'pick' },
    {
      degree: charDeg % n,
      octave: 1,
      durationBeats: 0.25,
      technique: 'slide_up',
    },
    { degree: 4 % n, octave: 1, durationBeats: 0.5, technique: 'pick' },
    { degree: 2 % n, octave: 1, durationBeats: 0.25, technique: 'pull' },
    { degree: 1 % n, octave: 1, durationBeats: 0.25, technique: 'slide_down' },
    { degree: 2 % n, octave: 1, durationBeats: 0.5, technique: 'hammer' },
    { degree: 0, octave: 1, durationBeats: 1.0, technique: 'vibrato' },
  ]
}

function composeRock80s(
  n: number,
  charDeg: number,
  rng: () => number,
): LickStepSpec[] {
  const archetype = Math.floor(rng() * 4)

  if (archetype === 0) {
    // Ascending Triplet Legato Flight finishing HIGH on a heroic Lydian/octave bend!
    return [
      { degree: 0, octave: 1, durationBeats: 0.25, technique: 'pick' },
      { degree: 1 % n, octave: 1, durationBeats: 0.25, technique: 'hammer' },
      { degree: 2 % n, octave: 1, durationBeats: 0.25, technique: 'hammer' },
      { degree: 3 % n, octave: 1, durationBeats: 0.25, technique: 'slide_up' },
      { degree: 4 % n, octave: 1, durationBeats: 0.25, technique: 'hammer' },
      { degree: 5 % n, octave: 1, durationBeats: 0.25, technique: 'hammer' },
      {
        degree: 0,
        octave: 2,
        durationBeats: 0.25,
        technique: 'pick',
        minFret: 9,
      },
      {
        degree: 1 % n,
        octave: 2,
        durationBeats: 0.25,
        technique: 'hammer',
        minFret: 10,
      },
      {
        degree: 2 % n,
        octave: 2,
        durationBeats: 0.25,
        technique: 'slide_up',
        minFret: 11,
      },
      {
        degree: charDeg % n,
        octave: 2,
        durationBeats: 1.0,
        technique: 'bend_full',
        bendSemitones: 2,
        minFret: 11,
      },
    ]
  }

  if (archetype === 1) {
    // Neo-Classical Descending 4-Note Sequence ending on a sharp picked low accent!
    return [
      {
        degree: 0,
        octave: 3,
        durationBeats: 0.25,
        technique: 'pick',
        minFret: 12,
      },
      {
        degree: (n - 1) % n,
        octave: 2,
        durationBeats: 0.25,
        technique: 'pull',
        minFret: 11,
      },
      {
        degree: (n - 2) % n,
        octave: 2,
        durationBeats: 0.25,
        technique: 'pull',
        minFret: 10,
      },
      {
        degree: (n - 3) % n,
        octave: 2,
        durationBeats: 0.25,
        technique: 'pick',
        minFret: 9,
      },
      {
        degree: (n - 1) % n,
        octave: 2,
        durationBeats: 0.25,
        technique: 'pick',
      },
      {
        degree: (n - 2) % n,
        octave: 2,
        durationBeats: 0.25,
        technique: 'pull',
      },
      {
        degree: (n - 3) % n,
        octave: 2,
        durationBeats: 0.25,
        technique: 'pull',
      },
      {
        degree: 2 % n,
        octave: 2,
        durationBeats: 0.25,
        technique: 'slide_down',
      },
      { degree: 1 % n, octave: 2, durationBeats: 0.25, technique: 'pull' },
      { degree: 0, octave: 2, durationBeats: 0.25, technique: 'pick' },
      {
        degree: 4 % n,
        octave: 1,
        durationBeats: 0.25,
        technique: 'slide_down',
      },
      { degree: 0, octave: 1, durationBeats: 0.5, technique: 'pick' },
    ]
  }

  if (archetype === 2) {
    // High-Energy Hair-Metal Pedal Hook ending in a staccato power stab!
    return [
      { degree: 4 % n, octave: 1, durationBeats: 0.25, technique: 'pick' },
      { degree: 0, octave: 1, durationBeats: 0.25, technique: 'palm_mute' },
      { degree: 5 % n, octave: 1, durationBeats: 0.25, technique: 'pick' },
      { degree: 0, octave: 1, durationBeats: 0.25, technique: 'palm_mute' },
      {
        degree: charDeg % n,
        octave: 1,
        durationBeats: 0.25,
        technique: 'pick',
      },
      { degree: 0, octave: 1, durationBeats: 0.25, technique: 'palm_mute' },
      { degree: 2 % n, octave: 1, durationBeats: 0.25, technique: 'hammer' },
      { degree: 4 % n, octave: 1, durationBeats: 0.25, technique: 'slide_up' },
      { degree: 0, octave: 2, durationBeats: 0.25, technique: 'pick' },
      { degree: 0, octave: 1, durationBeats: 0.25, technique: 'palm_mute' },
      { degree: 4 % n, octave: 1, durationBeats: 0.5, technique: 'pick' },
    ]
  }

  // Archetype 3: Anthemic Power Ballad Lead (expressive upper-register vibrato on the 5th!)
  return [
    { degree: 0, octave: 1, durationBeats: 0.5, technique: 'pick' },
    { degree: 1 % n, octave: 1, durationBeats: 0.25, technique: 'hammer' },
    { degree: 2 % n, octave: 1, durationBeats: 0.5, technique: 'slide_up' },
    { degree: 4 % n, octave: 1, durationBeats: 0.5, technique: 'pick' },
    {
      degree: charDeg % n,
      octave: 1,
      durationBeats: 0.25,
      technique: 'hammer',
    },
    { degree: 4 % n, octave: 1, durationBeats: 0.5, technique: 'pull' },
    { degree: 0, octave: 2, durationBeats: 0.5, technique: 'slide_up' },
    { degree: 1 % n, octave: 2, durationBeats: 0.25, technique: 'hammer' },
    { degree: 2 % n, octave: 2, durationBeats: 0.5, technique: 'hammer' },
    { degree: 4 % n, octave: 2, durationBeats: 1.25, technique: 'vibrato' },
  ]
}

function composeFunk(
  n: number,
  charDeg: number,
  rng: () => number,
): LickStepSpec[] {
  const archetype = Math.floor(rng() * 4)

  if (archetype === 0) {
    // 16th-Note Scratch & Dorian 6th Pop (snappy, ends on short dead-stop chop!)
    return [
      { degree: 0, octave: 1, durationBeats: 0.25, technique: 'palm_mute' },
      { degree: 0, octave: 1, durationBeats: 0.25, technique: 'pick' },
      { degree: 0, octave: 1, durationBeats: 0.25, technique: 'palm_mute' },
      {
        degree: charDeg % n,
        octave: 1,
        durationBeats: 0.25,
        technique: 'pick',
      },
      { degree: 4 % n, octave: 1, durationBeats: 0.25, technique: 'pull' },
      { degree: 2 % n, octave: 1, durationBeats: 0.5, technique: 'pick' },
      { degree: 0, octave: 1, durationBeats: 0.25, technique: 'palm_mute' },
      {
        degree: (n - 1) % n,
        octave: 0,
        durationBeats: 0.25,
        technique: 'hammer',
      },
      { degree: 0, octave: 1, durationBeats: 0.25, technique: 'pick' },
      {
        degree: charDeg % n,
        octave: 1,
        durationBeats: 0.25,
        technique: 'slide_up',
      },
      { degree: 0, octave: 1, durationBeats: 0.25, technique: 'palm_mute' },
    ]
  }

  if (archetype === 1) {
    // Slap-Style Octave Bounce (ends on high upbeat octave pop!)
    return [
      {
        degree: 0,
        octave: 0,
        durationBeats: 0.25,
        technique: 'pick',
        preferredString: 4,
      },
      {
        degree: 0,
        octave: 1,
        durationBeats: 0.25,
        technique: 'pick',
        preferredString: 2,
      },
      {
        degree: 0,
        octave: 0,
        durationBeats: 0.25,
        technique: 'palm_mute',
        preferredString: 4,
      },
      {
        degree: (n - 1) % n,
        octave: 1,
        durationBeats: 0.25,
        technique: 'hammer',
        preferredString: 2,
      },
      {
        degree: 0,
        octave: 2,
        durationBeats: 0.5,
        technique: 'pick',
        preferredString: 1,
      },
      { degree: 4 % n, octave: 1, durationBeats: 0.25, technique: 'pull' },
      {
        degree: 2 % n,
        octave: 1,
        durationBeats: 0.25,
        technique: 'slide_down',
      },
      { degree: 0, octave: 1, durationBeats: 0.25, technique: 'pick' },
      {
        degree: (n - 1) % n,
        octave: 1,
        durationBeats: 0.25,
        technique: 'hammer',
      },
      { degree: 0, octave: 2, durationBeats: 0.5, technique: 'pick' },
    ]
  }

  if (archetype === 2) {
    // Syncopated Slide-In Pocket Riff (dotted-8th/16th bounce ending on snappy 6th stab!)
    return [
      { degree: 0, octave: 1, durationBeats: 0.25, technique: 'palm_mute' },
      { degree: 1 % n, octave: 1, durationBeats: 0.25, technique: 'slide_up' },
      { degree: 2 % n, octave: 1, durationBeats: 0.5, technique: 'pick' },
      { degree: 0, octave: 1, durationBeats: 0.25, technique: 'palm_mute' },
      { degree: 3 % n, octave: 1, durationBeats: 0.25, technique: 'slide_up' },
      { degree: 4 % n, octave: 1, durationBeats: 0.5, technique: 'pick' },
      { degree: 2 % n, octave: 1, durationBeats: 0.25, technique: 'pull' },
      { degree: 0, octave: 1, durationBeats: 0.5, technique: 'pick' },
      {
        degree: (n - 1) % n,
        octave: 1,
        durationBeats: 0.25,
        technique: 'slide_up',
      },
      { degree: charDeg % n, octave: 1, durationBeats: 0.5, technique: 'pick' },
    ]
  }

  // Archetype 3: Descending Staccato Turnaround ending on a tight palm-muted chop!
  return [
    { degree: 0, octave: 2, durationBeats: 0.25, technique: 'pick' },
    { degree: charDeg % n, octave: 1, durationBeats: 0.25, technique: 'pull' },
    { degree: 4 % n, octave: 1, durationBeats: 0.25, technique: 'pick' },
    { degree: 2 % n, octave: 1, durationBeats: 0.5, technique: 'slide_down' },
    { degree: 0, octave: 1, durationBeats: 0.25, technique: 'palm_mute' },
    { degree: 2 % n, octave: 1, durationBeats: 0.25, technique: 'hammer' },
    { degree: 4 % n, octave: 1, durationBeats: 0.25, technique: 'pick' },
    { degree: 2 % n, octave: 1, durationBeats: 0.25, technique: 'pull' },
    { degree: 0, octave: 1, durationBeats: 0.25, technique: 'pick' },
    { degree: 0, octave: 1, durationBeats: 0.25, technique: 'palm_mute' },
  ]
}

function composeGrungeAlt(
  n: number,
  _charDeg: number,
  rng: () => number,
): LickStepSpec[] {
  const archetype = Math.floor(rng() * 4)

  if (archetype === 0) {
    // Heavy Drop-D Sludge Stomp — raw un-vibratoed low cutoff!
    return [
      {
        degree: 0,
        octave: 0,
        durationBeats: 0.5,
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
        technique: 'bend_half',
        bendSemitones: 1,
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
      {
        degree: 3 % n,
        octave: 0,
        durationBeats: 0.5,
        technique: 'slide_up',
        preferredString: 5,
      },
      {
        degree: 4 % n,
        octave: 0,
        durationBeats: 0.5,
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
        degree: 0,
        octave: 0,
        durationBeats: 0.75,
        technique: 'pick',
        preferredString: 5,
      },
    ]
  }

  if (archetype === 1) {
    // Angular 90s Alt-Rock Hook (wide octave jump + raw staccato finish)
    return [
      {
        degree: 0,
        octave: 0,
        durationBeats: 0.5,
        technique: 'pick',
        preferredString: 5,
      },
      {
        degree: 0,
        octave: 1,
        durationBeats: 0.25,
        technique: 'pick',
        preferredString: 3,
      },
      {
        degree: 3 % n,
        octave: 1,
        durationBeats: 0.5,
        technique: 'slide_up',
        preferredString: 3,
      },
      {
        degree: 2 % n,
        octave: 1,
        durationBeats: 0.25,
        technique: 'pull',
        preferredString: 3,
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
        durationBeats: 0.25,
        technique: 'slide_down',
      },
      { degree: 2 % n, octave: 1, durationBeats: 0.25, technique: 'pull' },
      { degree: 1 % n, octave: 1, durationBeats: 0.25, technique: 'pick' },
      { degree: 0, octave: 1, durationBeats: 0.5, technique: 'pick' },
    ]
  }

  if (archetype === 2) {
    // Brooding Blues-Grunge Walkdown ending on a dragging half-step bend slide-out!
    return [
      { degree: 0, octave: 2, durationBeats: 0.25, technique: 'pick' },
      {
        degree: (n - 1) % n,
        octave: 1,
        durationBeats: 0.25,
        technique: 'pull',
      },
      { degree: 4 % n, octave: 1, durationBeats: 0.5, technique: 'pick' },
      { degree: 3 % n, octave: 1, durationBeats: 0.5, technique: 'slide_down' },
      { degree: 2 % n, octave: 1, durationBeats: 0.5, technique: 'pull' },
      { degree: 0, octave: 1, durationBeats: 0.5, technique: 'pick' },
      {
        degree: (n - 1) % n,
        octave: 0,
        durationBeats: 0.5,
        technique: 'slide_down',
      },
      { degree: 3 % n, octave: 0, durationBeats: 0.5, technique: 'pick' },
      {
        degree: 2 % n,
        octave: 0,
        durationBeats: 0.75,
        technique: 'bend_half',
        bendSemitones: 1,
      },
      {
        degree: 0,
        octave: 0,
        durationBeats: 0.5,
        technique: 'slide_down',
        preferredString: 5,
      },
    ]
  }

  // Archetype 3: Driving Garage-Alt Chorus Hook with singing mid-neck grit
  return [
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
      degree: 0,
      octave: 0,
      durationBeats: 0.25,
      technique: 'pick',
      preferredString: 5,
    },
    { degree: 2 % n, octave: 1, durationBeats: 0.5, technique: 'slide_up' },
    { degree: 4 % n, octave: 1, durationBeats: 0.5, technique: 'pick' },
    {
      degree: 3 % n,
      octave: 1,
      durationBeats: 0.5,
      technique: 'bend_half',
      bendSemitones: 1,
    },
    { degree: 2 % n, octave: 1, durationBeats: 0.25, technique: 'pull' },
    { degree: 0, octave: 1, durationBeats: 0.25, technique: 'pick' },
    { degree: 2 % n, octave: 1, durationBeats: 0.5, technique: 'hammer' },
    { degree: 3 % n, octave: 1, durationBeats: 0.75, technique: 'vibrato' },
  ]
}

function composeNuMetal(
  n: number,
  _charDeg: number,
  rng: () => number,
): LickStepSpec[] {
  const archetype = Math.floor(rng() * 4)

  if (archetype === 0) {
    // Syncopated Phrygian b2 Bounce ending on a dead-stop triple chug!
    return [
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
        durationBeats: 0.5,
        technique: 'palm_mute',
        preferredString: 5,
      },
      {
        degree: 1 % n,
        octave: 0,
        durationBeats: 0.25,
        technique: 'slide_up',
        preferredString: 5,
      },
      {
        degree: 3 % n,
        octave: 0,
        durationBeats: 0.25,
        technique: 'pick',
        preferredString: 5,
      },
      {
        degree: 1 % n,
        octave: 0,
        durationBeats: 0.25,
        technique: 'slide_down',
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
      {
        degree: 0,
        octave: 0,
        durationBeats: 0.25,
        technique: 'palm_mute',
        preferredString: 5,
      },
    ]
  }

  if (archetype === 1) {
    // Low Chug vs Eerie High-Octave Dissonant Jab (ends high & staccato!)
    return [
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
        degree: 1 % n,
        octave: 2,
        durationBeats: 0.5,
        technique: 'pick',
        preferredString: 1,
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
      {
        degree: 4 % n,
        octave: 2,
        durationBeats: 0.25,
        technique: 'slide_down',
        preferredString: 1,
      },
      {
        degree: 3 % n,
        octave: 2,
        durationBeats: 0.25,
        technique: 'pick',
        preferredString: 1,
      },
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
        degree: 1 % n,
        octave: 2,
        durationBeats: 0.5,
        technique: 'pick',
        preferredString: 1,
      },
    ]
  }

  if (archetype === 2) {
    // Heavy Half-Step Stomp Breakdown ending on a menacing b2 -> R pull-off slam!
    return [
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
        durationBeats: 0.5,
        technique: 'pick',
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
        durationBeats: 0.5,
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
        degree: 1 % n,
        octave: 0,
        durationBeats: 0.25,
        technique: 'pick',
        preferredString: 5,
      },
      {
        degree: 0,
        octave: 0,
        durationBeats: 0.75,
        technique: 'pull',
        preferredString: 5,
      },
    ]
  }

  // Archetype 3: Industrial Sliding Creep ending on an abrupt low slide-down
  return [
    {
      degree: 0,
      octave: 0,
      durationBeats: 0.25,
      technique: 'palm_mute',
      preferredString: 5,
    },
    { degree: 0, octave: 1, durationBeats: 0.25, technique: 'pick' },
    { degree: 1 % n, octave: 1, durationBeats: 0.25, technique: 'slide_up' },
    { degree: 0, octave: 1, durationBeats: 0.5, technique: 'pull' },
    {
      degree: 0,
      octave: 0,
      durationBeats: 0.25,
      technique: 'palm_mute',
      preferredString: 5,
    },
    { degree: 3 % n, octave: 1, durationBeats: 0.25, technique: 'slide_up' },
    { degree: 4 % n, octave: 1, durationBeats: 0.25, technique: 'pick' },
    { degree: 1 % n, octave: 1, durationBeats: 0.5, technique: 'slide_down' },
    {
      degree: 1 % n,
      octave: 0,
      durationBeats: 0.25,
      technique: 'pick',
      preferredString: 5,
    },
    {
      degree: 0,
      octave: 0,
      durationBeats: 0.5,
      technique: 'slide_down',
      preferredString: 5,
    },
  ]
}

function composeMotifSteps(
  genre: GenreId,
  scale: ScaleKey,
  rng: () => number,
): LickStepSpec[] {
  const isPent = scale === 'minor_pentatonic' || scale === 'pentatonic'
  const isSixNote = scale === 'blues'
  const n = isPent ? 5 : isSixNote ? 6 : 7
  const charDeg =
    scale === 'phrygian' || scale === 'locrian'
      ? 1
      : scale === 'lydian' || scale === 'blues'
        ? 3
        : scale === 'dorian'
          ? 5
          : n - 1

  let steps: LickStepSpec[]
  switch (genre) {
    case 'metalcore':
      steps = composeMetalcore(n, charDeg, rng)
      break
    case 'jazz':
      steps = composeJazz(n, charDeg, rng)
      break
    case 'funk':
      steps = composeFunk(n, charDeg, rng)
      break
    case 'rock_80s':
      steps = composeRock80s(n, charDeg, rng)
      break
    case 'nu_metal':
      steps = composeNuMetal(n, charDeg, rng)
      break
    case 'grunge_alt':
      steps = composeGrungeAlt(n, charDeg, rng)
      break
    default:
      steps = composeClassicRock(n, charDeg, rng)
      break
  }

  // Subtle melodic variation per roll without ruining the archetype's signature ending
  if (rng() > 0.55 && steps.length >= 6) {
    const mid = Math.floor(steps.length / 2)
    if (steps[mid].technique === 'pick') {
      steps = steps.map((s, idx) =>
        idx === mid ? { ...s, technique: 'slide_up' } : s,
      )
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
 * for any specific genre) using 28 distinct genre blueprints & cadences.
 */
export function generateDailyRiff(options?: {
  dateKey?: string
  genre?: GenreId
  rollIndex?: number
}): DailyRiffBundle {
  const dateKey = options?.dateKey ?? getTodayDateKey()
  const rollIndex = options?.rollIndex ?? 0
  const seed = hashString(
    `fm-daily-riff-v2:${dateKey}:${options?.genre ?? 'auto'}:${rollIndex}`,
  )
  const rng = mulberry32(seed)

  const genre: GenreId =
    options?.genre ??
    pick(
      rng,
      GENRE_PRESETS.map((g) => g.id),
    )
  const dna = GENRE_DNA[genre]
  const scale = pick(rng, dna.scales)
  const recommendedRoot = pick(rng, dna.preferredKeys)
  const bpm =
    dna.bpmRange[0] +
    Math.floor(rng() * (dna.bpmRange[1] - dna.bpmRange[0] + 1))
  const difficulty = pick(rng, dna.difficulties)
  const title = `${pick(rng, dna.adjectives)} ${pick(rng, dna.nouns)}`
  const whyItSounds = pick(rng, dna.whyTemplates)
  const steps = composeMotifSteps(genre, scale, rng)

  const lick: CuratedLickDef = {
    id: `daily-${dateKey}-${genre}-${rollIndex}`,
    title,
    genre,
    scale,
    recommendedTuning: dna.tuning,
    difficulty,
    bpm,
    feel: dna.feel,
    whyItSounds,
    steps,
  }

  return {
    dateKey,
    rollIndex,
    recommendedRoot,
    lick,
  }
}

// ---------- LocalStorage Favorites Persistence ----------

export function loadSavedRiffs(storage?: Storage): SavedRiffRecord[] {
  const target =
    storage ?? (typeof window !== 'undefined' ? window.localStorage : null)
  if (!target) return []
  try {
    const raw = target.getItem(SAVED_RIFFS_STORAGE_KEY)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter(
      (item): item is SavedRiffRecord =>
        typeof item === 'object' &&
        item !== null &&
        typeof (item as SavedRiffRecord).root === 'string' &&
        typeof (item as SavedRiffRecord).tuning === 'string' &&
        typeof (item as SavedRiffRecord).lick?.id === 'string' &&
        Array.isArray((item as SavedRiffRecord).lick?.steps),
    )
  } catch {
    return []
  }
}

export function persistSavedRiffs(
  records: readonly SavedRiffRecord[],
  storage?: Storage,
): void {
  const target =
    storage ?? (typeof window !== 'undefined' ? window.localStorage : null)
  if (!target) return
  try {
    target.setItem(SAVED_RIFFS_STORAGE_KEY, JSON.stringify(records))
  } catch {
    // Ignore storage quota or privacy-mode write failures
  }
}
