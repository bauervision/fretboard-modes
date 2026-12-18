// src/utils/songs.ts
//
// Public-Domain Fingerstyle Guitar Songbook & Right-Hand Pattern Drills.
// All compositions are pre-1925 public-domain Christmas carols, classical
// guitar repertoire, traditional folk songs, or original pedagogical drills.

import type { GuitarToneId } from './audio'
import type {
  ExerciseDifficulty,
  ExerciseFeel,
  GuitarTechnique,
  PickingFinger,
  PolyphonicStepNote,
  ResolvedExercise,
  ResolvedExerciseStep,
  SongCategoryId,
  TimeSignatureId,
} from './exercises'
import type { KeyName } from './keys'
import { getScaleData, getTuningDef, type TuningId } from './music'
import type { ScaleKey } from './scales'

export type SongCategoryDef = {
  id: SongCategoryId
  name: string
  shortName: string
  tagline: string
}

export const SONG_CATEGORIES: readonly SongCategoryDef[] = [
  {
    id: 'christmas',
    name: 'Christmas Classics',
    shortName: 'Christmas',
    tagline: 'Public-domain holiday carols arranged for solo fingerstyle',
  },
  {
    id: 'classical',
    name: 'Classical & Folk',
    shortName: 'Classical',
    tagline: 'Timeless nylon-string repertoire & arpeggio staples',
  },
  {
    id: 'fingerstyle',
    name: 'Fingerstyle Drills',
    shortName: 'Fingerstyle',
    tagline: 'Right-hand p · i · m · a patterns, Travis picking & pinches',
  },
] as const

/** Compact raw note tuple: [stringIdx (0=e..5=E), fret, pickingFinger, sustainBeats?] */
type RawNote = readonly [
  stringIdx: number,
  fret: number,
  finger: PickingFinger,
  sustainBeats?: number,
]

type RawSongStep = {
  /** First note is the primary voice; remaining notes ring simultaneously on the same beat. */
  notes: readonly RawNote[]
  beats: number
  chord?: string
  tech?: GuitarTechnique
}

export type SongDef = {
  id: string
  title: string
  composer: string
  songCategory: SongCategoryId
  difficulty: ExerciseDifficulty
  bpm: number
  feel?: ExerciseFeel
  timeSignature: TimeSignatureId
  root: KeyName
  scale: ScaleKey
  tuning: TuningId
  defaultTone: GuitarToneId
  whyItSounds: string
  steps: readonly RawSongStep[]
}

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

const CHROMATIC_INTERVALS = [
  'R',
  'b2',
  '2',
  'b3',
  '3',
  '4',
  'b5',
  '5',
  'b6',
  '6',
  'b7',
  '7',
] as const

/** Helper to keep song authoring ultra-clean and readable. */
function st(
  beats: number,
  notes: readonly RawNote[],
  chord?: string,
  tech?: GuitarTechnique,
): RawSongStep {
  return { beats, notes, chord, tech }
}

/** Single-note step helper */
function n(
  s: number,
  f: number,
  finger: PickingFinger,
  beats: number,
  chord?: string,
  sustain?: number,
): RawSongStep {
  return st(beats, [[s, f, finger, sustain]], chord)
}

/** Two-note pinch step helper (melody + sustaining bass) */
function p2(
  melS: number,
  melF: number,
  melFinger: PickingFinger,
  bassS: number,
  bassF: number,
  beats: number,
  chord?: string,
  bassSustain?: number,
): RawSongStep {
  return st(
    beats,
    [
      [melS, melF, melFinger],
      [bassS, bassF, 'p', bassSustain ?? Math.max(beats, 2)],
    ],
    chord,
  )
}

/** Three-note pinch step helper */
function p3(
  n1: RawNote,
  n2: RawNote,
  n3: RawNote,
  beats: number,
  chord?: string,
): RawSongStep {
  return st(beats, [n1, n2, n3], chord)
}

export const SONGBOOK_DEFS: readonly SongDef[] = [
  // =========================================================================
  // CHRISTMAS CLASSICS (8 Public-Domain Fingerstyle Arrangements)
  // =========================================================================
  {
    id: 'song-silent-night',
    title: 'Silent Night',
    composer: 'Franz Xaver Gruber (1818)',
    songCategory: 'christmas',
    difficulty: 'beginner',
    bpm: 78,
    timeSignature: '3/4',
    root: 'G',
    scale: 'major',
    tuning: 'standard',
    defaultTone: 'acoustic',
    whyItSounds:
      'Warm 3/4 open-position chord-melody in G Major. Pinch the bass thumb (p) on beat 1 and let it ring across each bar while i, m, and a sing the melody.',
    steps: [
      // Bar 1: G — Si-lent night
      p2(1, 3, 'm', 5, 3, 1.5, 'G', 3),
      n(0, 0, 'a', 0.5),
      n(1, 3, 'm', 1),
      // Bar 2: G — Ho-ly night
      p2(1, 0, 'm', 5, 3, 1, 'G', 3),
      n(2, 0, 'i', 1),
      n(3, 0, 'p', 1),
      // Bar 3: G — All is calm
      p2(1, 3, 'm', 5, 3, 1.5, 'G', 3),
      n(0, 0, 'a', 0.5),
      n(1, 3, 'm', 1),
      // Bar 4: G — All is bright
      p2(1, 0, 'm', 5, 3, 1, 'G', 3),
      n(2, 0, 'i', 1),
      n(3, 0, 'p', 1),
      // Bar 5: D7 — Round yon Vir-gin
      p2(0, 5, 'a', 3, 0, 2, 'D7', 3),
      n(0, 5, 'a', 1),
      // Bar 6: D7 — Mo-ther and Child
      p2(0, 2, 'a', 3, 0, 2, 'D7', 3),
      n(2, 2, 'i', 1),
      // Bar 7: G — Ho-ly In-fant so
      p2(0, 3, 'a', 5, 3, 2, 'G', 3),
      n(0, 3, 'a', 1),
      // Bar 8: G — ten-der and mild
      p2(1, 3, 'm', 5, 3, 2, 'G', 3),
      n(2, 0, 'i', 1),
      // Bar 9: C — Sleep in hea-ven-ly
      p2(0, 0, 'a', 4, 3, 2, 'C', 3),
      n(0, 0, 'a', 1),
      // Bar 10: C — peace
      p2(0, 3, 'a', 4, 3, 1.5, 'C', 3),
      n(0, 2, 'a', 0.5),
      n(0, 0, 'a', 1),
      // Bar 11: G — Sleep in hea-ven-ly
      p2(1, 3, 'm', 5, 3, 1.5, 'G', 3),
      n(0, 0, 'a', 0.5),
      n(1, 3, 'm', 1),
      // Bar 12: G — peace
      p2(1, 0, 'm', 5, 3, 2, 'G', 3),
      n(2, 0, 'i', 1),
      // Bar 13: D7 — Sleep in hea-ven-ly
      p2(0, 5, 'a', 3, 0, 2, 'D7', 3),
      n(0, 5, 'a', 1),
      // Bar 14: D7 — peace
      p2(0, 8, 'a', 3, 0, 1.5, 'D7', 3),
      n(0, 5, 'a', 0.5),
      n(0, 2, 'a', 1),
      // Bar 15: G -> D7 — final cadence
      p2(0, 3, 'a', 5, 3, 1, 'G', 2),
      n(1, 3, 'm', 1),
      p2(1, 1, 'm', 3, 0, 1, 'D7', 2),
      // Bar 16: G — warm final resolution
      p3([2, 0, 'i', 3], [1, 0, 'm', 3], [5, 3, 'p', 3], 3, 'G'),
    ],
  },

  {
    id: 'song-greensleeves',
    title: 'Greensleeves (What Child Is This)',
    composer: 'Traditional English (~1580)',
    songCategory: 'christmas',
    difficulty: 'intermediate',
    bpm: 88,
    timeSignature: '3/4',
    root: 'A',
    scale: 'aeolian',
    tuning: 'standard',
    defaultTone: 'acoustic',
    whyItSounds:
      'Timeless Renaissance fingerstyle in A Minor. Uses expressive Dorian/harmonic-minor raised 7th (G#) on the E7 turnaround over ringing open bass strings.',
    steps: [
      // Bar 1: Am
      p2(1, 1, 'm', 4, 0, 2, 'Am', 3),
      n(1, 3, 'm', 1),
      // Bar 2: G
      p2(0, 0, 'a', 5, 3, 1.5, 'G', 3),
      n(0, 1, 'a', 0.5),
      n(0, 0, 'a', 1),
      // Bar 3: F
      p2(1, 3, 'm', 5, 1, 2, 'F', 3),
      n(1, 0, 'm', 1),
      // Bar 4: Em
      p2(2, 0, 'i', 5, 0, 1.5, 'Em', 3),
      n(2, 2, 'i', 0.5),
      n(1, 0, 'm', 1),
      // Bar 5: Am
      p2(1, 1, 'm', 4, 0, 2, 'Am', 3),
      n(2, 2, 'i', 1),
      // Bar 6: F
      p2(2, 2, 'i', 3, 3, 1.5, 'F', 3),
      n(2, 1, 'i', 0.5),
      n(2, 2, 'i', 1),
      // Bar 7: E7
      p2(1, 0, 'm', 5, 0, 2, 'E7', 3),
      n(2, 1, 'i', 1),
      // Bar 8: E7 -> turnaround
      p2(3, 2, 'i', 5, 0, 2, 'E7', 3),
      n(2, 2, 'i', 1),
      // Bar 9: C — Chorus "This, this is Christ the King"
      p2(0, 3, 'a', 4, 3, 2, 'C', 3),
      n(0, 3, 'a', 1),
      // Bar 10: C
      p2(0, 3, 'a', 4, 3, 1.5, 'C', 3),
      n(0, 2, 'a', 0.5),
      n(0, 0, 'a', 1),
      // Bar 11: G
      p2(1, 3, 'm', 5, 3, 2, 'G', 3),
      n(1, 0, 'm', 1),
      // Bar 12: Em
      p2(2, 0, 'i', 5, 0, 1.5, 'Em', 3),
      n(2, 2, 'i', 0.5),
      n(1, 0, 'm', 1),
      // Bar 13: Am
      p2(1, 1, 'm', 4, 0, 1.5, 'Am', 3),
      n(1, 0, 'm', 0.5),
      n(2, 2, 'i', 1),
      // Bar 14: E7
      p2(2, 1, 'i', 5, 0, 1.5, 'E7', 3),
      n(3, 4, 'i', 0.5),
      n(2, 1, 'i', 1),
      // Bar 15: Am
      p3([2, 2, 'i', 3], [1, 1, 'm', 3], [4, 0, 'p', 3], 3, 'Am'),
    ],
  },

  {
    id: 'song-carol-of-the-bells',
    title: 'Carol of the Bells (Full)',
    composer: 'Mykola Leontovych (1916)',
    songCategory: 'christmas',
    difficulty: 'intermediate',
    bpm: 138,
    timeSignature: '3/4',
    root: 'E',
    scale: 'aeolian',
    tuning: 'standard',
    defaultTone: 'acoustic',
    whyItSounds:
      'Complete 32-bar solo fingerstyle arrangement: Intro ostinato, Andalusian bass descent (Em → D → C → B7), High Bells, 12th-fret "Merry Christmas" climax, ascending melodic-minor bridge runs, and ringing bell finale. Try it on Acoustic OR Metal!',
    steps: [
      // === SECTION 1: Intro Bell Ostinato (Bars 1–4) ===
      // Bar 1: Em
      p2(0, 3, 'a', 5, 0, 1, 'Em', 3),
      n(0, 2, 'm', 0.5),
      n(0, 3, 'a', 0.5),
      n(0, 0, 'm', 1),
      // Bar 2: Em
      p2(0, 3, 'a', 5, 0, 1, 'Em', 3),
      n(0, 2, 'm', 0.5),
      n(0, 3, 'a', 0.5),
      n(0, 0, 'm', 1),
      // Bar 3: Em (add open B inner voice)
      p3([0, 3, 'a', 1], [1, 0, 'm', 2], [5, 0, 'p', 3], 1, 'Em'),
      n(0, 2, 'm', 0.5),
      n(0, 3, 'a', 0.5),
      n(0, 0, 'm', 1),
      // Bar 4: Em
      p3([0, 3, 'a', 1], [1, 0, 'm', 2], [5, 0, 'p', 3], 1, 'Em'),
      n(0, 2, 'm', 0.5),
      n(0, 3, 'a', 0.5),
      n(0, 0, 'm', 1),

      // === SECTION 2: Descending Bass Verse ("All seem to say...") (Bars 5–8) ===
      // Bar 5: Em
      p2(0, 3, 'a', 5, 0, 1, 'Em', 3),
      n(0, 2, 'm', 0.5),
      n(0, 3, 'a', 0.5),
      n(0, 0, 'm', 1),
      // Bar 6: Em/D
      p2(0, 3, 'a', 3, 0, 1, 'Em/D', 3),
      n(0, 2, 'm', 0.5),
      n(0, 3, 'a', 0.5),
      n(0, 0, 'm', 1),
      // Bar 7: Cmaj7
      p2(0, 3, 'a', 4, 3, 1, 'Cmaj7', 3),
      n(0, 2, 'm', 0.5),
      n(0, 3, 'a', 0.5),
      n(0, 0, 'm', 1),
      // Bar 8: B7
      p2(0, 3, 'a', 4, 2, 1, 'B7', 3),
      n(0, 2, 'm', 0.5),
      n(0, 3, 'a', 0.5),
      n(0, 0, 'm', 1),

      // === SECTION 3: High Bell Verse ("Gaily they ring...") (Bars 9–12) ===
      // Bar 9: Em
      p2(0, 7, 'a', 5, 0, 1, 'Em', 3),
      n(0, 5, 'm', 0.5),
      n(0, 7, 'a', 0.5),
      n(0, 3, 'm', 1),
      // Bar 10: Em
      p2(0, 7, 'a', 5, 0, 1, 'Em', 3),
      n(0, 5, 'm', 0.5),
      n(0, 7, 'a', 0.5),
      n(0, 3, 'm', 1),
      // Bar 11: G
      p2(0, 7, 'a', 5, 3, 1, 'G', 3),
      n(0, 5, 'm', 0.5),
      n(0, 7, 'a', 0.5),
      n(0, 3, 'm', 1),
      // Bar 12: Em
      p2(0, 7, 'a', 5, 0, 1, 'Em', 3),
      n(0, 5, 'm', 0.5),
      n(0, 7, 'a', 0.5),
      n(0, 3, 'm', 1),

      // === SECTION 4: Soaring Octave Climax ("Merry, merry Christmas!") (Bars 13–16) ===
      // Bar 13: Em (12th-fret peak)
      p2(0, 12, 'a', 5, 0, 1, 'Em', 3),
      n(0, 12, 'm', 0.5),
      n(0, 12, 'a', 0.5),
      n(0, 10, 'm', 0.5),
      n(0, 8, 'a', 0.5),
      // Bar 14: G
      p2(0, 7, 'a', 5, 3, 1, 'G', 3),
      n(0, 7, 'm', 0.5),
      n(0, 7, 'a', 0.5),
      n(0, 5, 'm', 0.5),
      n(0, 3, 'a', 0.5),
      // Bar 15: Am
      p2(0, 5, 'a', 4, 0, 1, 'Am', 3),
      n(0, 5, 'm', 0.5),
      n(0, 5, 'a', 0.5),
      n(0, 7, 'm', 0.5),
      n(0, 5, 'a', 0.5),
      // Bar 16: Em
      p2(0, 3, 'a', 5, 0, 1, 'Em', 3),
      n(0, 2, 'm', 0.5),
      n(0, 3, 'a', 0.5),
      n(0, 0, 'm', 1),

      // === SECTION 5: Second Climax Repeat (Bars 17–20) ===
      // Bar 17: Em
      p2(0, 12, 'a', 5, 0, 1, 'Em', 3),
      n(0, 12, 'm', 0.5),
      n(0, 12, 'a', 0.5),
      n(0, 10, 'm', 0.5),
      n(0, 8, 'a', 0.5),
      // Bar 18: G
      p2(0, 7, 'a', 5, 3, 1, 'G', 3),
      n(0, 7, 'm', 0.5),
      n(0, 7, 'a', 0.5),
      n(0, 5, 'm', 0.5),
      n(0, 3, 'a', 0.5),
      // Bar 19: Am
      p2(0, 5, 'a', 4, 0, 1, 'Am', 3),
      n(0, 5, 'm', 0.5),
      n(0, 5, 'a', 0.5),
      n(0, 7, 'm', 0.5),
      n(0, 5, 'a', 0.5),
      // Bar 20: Em
      p2(0, 3, 'a', 5, 0, 1, 'Em', 3),
      n(0, 2, 'm', 0.5),
      n(0, 3, 'a', 0.5),
      n(0, 0, 'm', 1),

      // === SECTION 6: Ascending Bridge Runs ("On, on they send...") (Bars 21–24) ===
      // Bar 21: B7 (E melodic minor climb: B-C#-D#-E-F#-G)
      p2(1, 0, 'm', 4, 2, 0.5, 'B7', 3),
      n(1, 2, 'i', 0.5),
      n(1, 4, 'm', 0.5),
      n(0, 0, 'a', 0.5),
      n(0, 2, 'm', 0.5),
      n(0, 3, 'a', 0.5),
      // Bar 22: B7 (peak A-B-A-G)
      p2(0, 5, 'a', 4, 2, 0.5, 'B7', 3),
      n(0, 7, 'm', 0.5),
      n(0, 5, 'a', 1),
      n(0, 3, 'm', 1),
      // Bar 23: B7 (second climb)
      p2(1, 0, 'm', 4, 2, 0.5, 'B7', 3),
      n(1, 2, 'i', 0.5),
      n(1, 4, 'm', 0.5),
      n(0, 0, 'a', 0.5),
      n(0, 2, 'm', 0.5),
      n(0, 3, 'a', 0.5),
      // Bar 24: B7 (peak A-B-A-G)
      p2(0, 5, 'a', 4, 2, 0.5, 'B7', 3),
      n(0, 7, 'm', 0.5),
      n(0, 5, 'a', 1),
      n(0, 3, 'm', 1),

      // === SECTION 7: Full-Voiced Return Descent ("Ding, dong, ding, dong...") (Bars 25–28) ===
      // Bar 25: Em
      p3([0, 3, 'a', 1], [1, 0, 'm', 2], [5, 0, 'p', 3], 1, 'Em'),
      n(0, 2, 'm', 0.5),
      n(0, 3, 'a', 0.5),
      n(0, 0, 'm', 1),
      // Bar 26: Em/D
      p3([0, 3, 'a', 1], [1, 0, 'm', 2], [3, 0, 'p', 3], 1, 'Em/D'),
      n(0, 2, 'm', 0.5),
      n(0, 3, 'a', 0.5),
      n(0, 0, 'm', 1),
      // Bar 27: Cmaj7
      p3([0, 3, 'a', 1], [1, 0, 'm', 2], [4, 3, 'p', 3], 1, 'Cmaj7'),
      n(0, 2, 'm', 0.5),
      n(0, 3, 'a', 0.5),
      n(0, 0, 'm', 1),
      // Bar 28: B7
      p3([0, 3, 'a', 1], [1, 4, 'm', 2], [4, 2, 'p', 3], 1, 'B7'),
      n(0, 2, 'm', 0.5),
      n(0, 3, 'a', 0.5),
      n(0, 0, 'm', 1),

      // === SECTION 8: Dramatic Finale & Ringing Bell Coda (Bars 29–32) ===
      // Bar 29: Em
      p2(0, 7, 'a', 5, 0, 1, 'Em', 3),
      n(0, 5, 'm', 0.5),
      n(0, 7, 'a', 0.5),
      n(0, 3, 'm', 1),
      // Bar 30: Am
      p2(0, 8, 'a', 4, 0, 1, 'Am', 3),
      n(0, 7, 'm', 0.5),
      n(0, 5, 'm', 0.5),
      n(0, 7, 'a', 1),
      // Bar 31: B7
      p2(0, 5, 'a', 4, 2, 1, 'B7', 3),
      n(0, 3, 'm', 0.5),
      n(0, 2, 'm', 0.5),
      p2(1, 4, 'm', 4, 2, 1, undefined, 2),
      // Bar 32: Em — Resonant high bell finale
      p3([0, 12, 'a', 3], [1, 0, 'm', 3], [5, 0, 'p', 3], 3, 'Em'),
    ],
  },

  {
    id: 'song-god-rest-ye',
    title: 'God Rest Ye Merry, Gentlemen',
    composer: 'Traditional English (~1760)',
    songCategory: 'christmas',
    difficulty: 'beginner',
    bpm: 112,
    timeSignature: '4/4',
    root: 'E',
    scale: 'aeolian',
    tuning: 'standard',
    defaultTone: 'acoustic',
    whyItSounds:
      'Driving E-minor English carol that sits cleanly in open frets 0–4. Alternates ringing low E, C, B, and A bass strings underneath a punchy folk melody.',
    steps: [
      // Bar 1: Em
      p2(3, 2, 'i', 5, 0, 1, 'Em', 2),
      n(1, 0, 'm', 1),
      p2(1, 0, 'm', 5, 0, 1, undefined, 2),
      n(2, 2, 'i', 1),
      // Bar 2: C -> B7
      p2(2, 0, 'i', 4, 3, 1, 'C', 2),
      n(3, 4, 'i', 1),
      p2(3, 2, 'i', 4, 2, 1, 'B7', 2),
      n(3, 1, 'i', 1),
      // Bar 3: Em
      p2(3, 2, 'i', 5, 0, 1, 'Em', 2),
      n(3, 4, 'i', 1),
      p2(2, 0, 'i', 5, 0, 1, undefined, 2),
      n(2, 2, 'i', 1),
      // Bar 4: B7
      p2(1, 0, 'm', 4, 2, 3, 'B7', 3),
      n(1, 0, 'm', 1),
      // Bar 5: Am -> Em
      p2(1, 1, 'm', 4, 0, 1, 'Am', 2),
      n(2, 2, 'i', 1),
      p2(1, 0, 'm', 5, 0, 1, 'Em', 2),
      n(1, 1, 'm', 1),
      // Bar 6: G -> B7
      p2(1, 3, 'm', 5, 3, 1, 'G', 2),
      n(0, 0, 'a', 1),
      p2(1, 0, 'm', 4, 2, 1, 'B7', 2),
      n(2, 2, 'i', 1),
      // Bar 7: C -> B7
      p2(2, 0, 'i', 4, 3, 1, 'C', 2),
      n(3, 2, 'i', 1),
      p2(3, 4, 'i', 4, 2, 1, 'B7', 2),
      n(2, 0, 'i', 1),
      // Bar 8: Am -> B7 -> Em cadence
      p2(2, 2, 'i', 4, 0, 1, 'Am', 1.5),
      n(2, 0, 'i', 0.5),
      n(3, 4, 'i', 0.5),
      p3([3, 2, 'i', 2], [2, 0, 'm', 2], [5, 0, 'p', 2], 2, 'Em'),
    ],
  },

  {
    id: 'song-jingle-bells',
    title: 'Jingle Bells',
    composer: 'James Lord Pierpont (1857)',
    songCategory: 'christmas',
    difficulty: 'beginner',
    bpm: 120,
    timeSignature: '4/4',
    root: 'G',
    scale: 'major',
    tuning: 'standard',
    defaultTone: 'acoustic',
    whyItSounds:
      'Cheerful campfire fingerstyle chorus in G Major. Uses alternating G and D thumb bass (Travis-style bounce) while your fingers pop the iconic sleigh-bell melody.',
    steps: [
      // Bar 1: G — Jin-gle bells
      p2(1, 0, 'm', 5, 3, 1, 'G', 2),
      n(1, 0, 'm', 1),
      p2(1, 0, 'm', 3, 0, 2, undefined, 2),
      // Bar 2: G — Jin-gle bells
      p2(1, 0, 'm', 5, 3, 1, 'G', 2),
      n(1, 0, 'm', 1),
      p2(1, 0, 'm', 3, 0, 2, undefined, 2),
      // Bar 3: G — Jin-gle all the
      p2(1, 0, 'm', 5, 3, 1, 'G', 2),
      n(1, 3, 'm', 1),
      p2(2, 0, 'i', 3, 0, 1.5, undefined, 2),
      n(2, 2, 'i', 0.5),
      // Bar 4: G — way!
      p2(1, 0, 'm', 5, 3, 2, 'G', 3),
      n(3, 0, 'p', 1),
      n(2, 0, 'i', 1),
      // Bar 5: C — Oh what fun it
      p2(1, 1, 'm', 4, 3, 1, 'C', 2),
      n(1, 1, 'm', 1),
      p2(1, 1, 'm', 3, 2, 1.5, undefined, 2),
      n(1, 1, 'm', 0.5),
      // Bar 6: G — is to ride in a
      p2(1, 1, 'm', 5, 3, 1, 'G', 2),
      n(1, 0, 'm', 1),
      p2(1, 0, 'm', 3, 0, 1, undefined, 2),
      n(1, 0, 'm', 0.5),
      n(1, 0, 'm', 0.5),
      // Bar 7: D7 — one-horse o-pen
      p2(1, 3, 'm', 3, 0, 1, 'D7', 2),
      n(1, 3, 'm', 1),
      p2(1, 1, 'm', 4, 0, 1, undefined, 2),
      n(2, 2, 'i', 1),
      // Bar 8: G — sleigh!
      p3([2, 0, 'i', 4], [1, 0, 'm', 4], [5, 3, 'p', 4], 4, 'G'),
    ],
  },

  {
    id: 'song-we-wish-you',
    title: 'We Wish You a Merry Christmas',
    composer: 'Traditional English (16th c.)',
    songCategory: 'christmas',
    difficulty: 'beginner',
    bpm: 118,
    timeSignature: '3/4',
    root: 'G',
    scale: 'major',
    tuning: 'standard',
    defaultTone: 'acoustic',
    whyItSounds:
      'Bouncy 3/4 holiday waltz voiced brightly on the top two strings so every open bass note (G, C, A, D, B, E) rings cleanly underneath without collisions.',
    steps: [
      // Bar 1: G — We wish you a mer-ry
      p2(0, 3, 'a', 5, 3, 1, 'G', 3),
      n(0, 3, 'a', 0.5),
      n(0, 5, 'a', 0.5),
      n(0, 3, 'a', 0.5),
      n(0, 2, 'a', 0.5),
      // Bar 2: C — Christ-mas, we
      p2(0, 0, 'a', 4, 3, 1, 'C', 3),
      n(0, 0, 'a', 1),
      n(0, 0, 'a', 1),
      // Bar 3: A7 — wish you a mer-ry
      p2(0, 5, 'a', 4, 0, 1, 'A7', 3),
      n(0, 5, 'a', 0.5),
      n(0, 7, 'a', 0.5),
      n(0, 5, 'a', 0.5),
      n(0, 3, 'a', 0.5),
      // Bar 4: D — Christ-mas, we
      p2(0, 2, 'a', 3, 0, 1, 'D', 3),
      n(1, 3, 'm', 1),
      n(1, 3, 'm', 1),
      // Bar 5: B7 — wish you a mer-ry
      p2(0, 7, 'a', 4, 2, 1, 'B7', 3),
      n(0, 7, 'a', 0.5),
      n(0, 8, 'a', 0.5),
      n(0, 7, 'a', 0.5),
      n(0, 5, 'a', 0.5),
      // Bar 6: Em — Christ-mas and a
      p2(0, 3, 'a', 5, 0, 1, 'Em', 3),
      n(0, 0, 'a', 1),
      n(1, 3, 'm', 0.5),
      n(1, 3, 'm', 0.5),
      // Bar 7: C -> A7 -> D7 — Hap-py New
      p2(0, 0, 'a', 4, 3, 1, 'C', 1.5),
      p2(0, 5, 'a', 4, 0, 1, 'A7', 1.5),
      p2(0, 2, 'a', 3, 0, 1, 'D7', 1.5),
      // Bar 8: G — Year!
      p3([0, 3, 'a', 3], [1, 0, 'm', 3], [5, 3, 'p', 3], 3, 'G'),
    ],
  },

  {
    id: 'song-joy-to-the-world',
    title: 'Joy to the World',
    composer: 'Lowell Mason / G.F. Handel (1839)',
    songCategory: 'christmas',
    difficulty: 'beginner',
    bpm: 108,
    timeSignature: '4/4',
    root: 'G',
    scale: 'major',
    tuning: 'standard',
    defaultTone: 'acoustic',
    whyItSounds:
      'Opens with a radiant descending G Major scale over ringing G, D, and C bass roots — an ideal first chord-melody piece because every note lives in frets 0–3.',
    steps: [
      // Bar 1: G -> D — Joy to the world, the
      p2(0, 3, 'a', 5, 3, 1, 'G', 2),
      n(0, 2, 'a', 0.75),
      n(0, 0, 'a', 0.25),
      p2(1, 3, 'm', 3, 0, 1.5, 'D', 2),
      n(1, 1, 'm', 0.5),
      // Bar 2: G -> D -> G — Lord is come! Let
      p2(1, 0, 'm', 5, 3, 1, 'G', 1.5),
      p2(2, 2, 'i', 3, 0, 1, 'D', 1.5),
      p2(2, 0, 'i', 5, 3, 1.5, 'G', 2),
      n(1, 3, 'm', 0.5),
      // Bar 3: C -> D — earth re-ceive her
      p2(0, 0, 'a', 4, 3, 1.5, 'C', 2),
      n(0, 0, 'a', 0.5),
      p2(0, 2, 'a', 3, 0, 1.5, 'D', 2),
      n(0, 2, 'a', 0.5),
      // Bar 4: G — King! Let ev-ery
      p2(0, 3, 'a', 5, 3, 2.5, 'G', 3),
      n(0, 3, 'a', 0.5),
      n(0, 3, 'a', 0.5),
      n(0, 2, 'a', 0.5),
      // Bar 5: C -> G — heart pre-pare Him
      p2(0, 0, 'a', 4, 3, 0.5, 'C', 2),
      n(1, 3, 'm', 0.5),
      p2(1, 3, 'm', 5, 3, 0.75, 'G', 2),
      n(1, 1, 'm', 0.25),
      n(1, 0, 'm', 1),
      n(0, 3, 'a', 0.5),
      n(0, 2, 'a', 0.5),
      // Bar 6: C -> G — room, and hea-ven and
      p2(0, 0, 'a', 4, 3, 0.5, 'C', 2),
      n(1, 3, 'm', 0.5),
      p2(1, 3, 'm', 5, 3, 0.75, 'G', 2),
      n(1, 1, 'm', 0.25),
      n(1, 0, 'm', 1),
      n(1, 0, 'm', 1),
      // Bar 7: G -> D7 — na-ture sing
      p2(1, 0, 'm', 5, 3, 1, 'G', 2),
      n(1, 0, 'm', 0.5),
      n(1, 1, 'm', 0.5),
      p2(1, 3, 'm', 3, 0, 1.5, 'D7', 2),
      n(1, 1, 'm', 0.5),
      // Bar 8: G -> D7 -> G — final joy resolution
      p2(1, 0, 'm', 5, 3, 1, 'G', 1.5),
      p2(2, 2, 'i', 3, 0, 1, 'D7', 1.5),
      p3([2, 0, 'i', 2], [1, 0, 'm', 2], [5, 3, 'p', 2], 2, 'G'),
    ],
  },

  {
    id: 'song-o-come-all-ye-faithful',
    title: 'O Come, All Ye Faithful',
    composer: 'John Francis Wade (1751)',
    songCategory: 'christmas',
    difficulty: 'beginner',
    bpm: 96,
    timeSignature: '4/4',
    root: 'G',
    scale: 'major',
    tuning: 'standard',
    defaultTone: 'acoustic',
    whyItSounds:
      'Stately hymn-style chord-melody in G Major. Smooth voice-leading between G, D, Em, and C teaches balanced thumb-and-finger chord clarity.',
    steps: [
      // Bar 1: G — O come, all ye
      p2(2, 0, 'i', 5, 3, 2, 'G', 3),
      p2(3, 0, 'i', 5, 3, 1, undefined, 2),
      n(2, 0, 'i', 1),
      // Bar 2: D — faith-ful
      p2(2, 2, 'i', 3, 0, 2, 'D', 3),
      p2(3, 0, 'i', 4, 0, 2, undefined, 2),
      // Bar 3: G -> D -> Em -> C — joy-ful and tri-
      p2(1, 0, 'm', 5, 3, 1, 'G', 1.5),
      p2(2, 2, 'i', 3, 0, 1, 'D', 1.5),
      p2(1, 0, 'm', 5, 0, 1, 'Em', 1.5),
      p2(1, 1, 'm', 4, 3, 1, 'C', 1.5),
      // Bar 4: G -> D — um-phant
      p2(1, 0, 'm', 5, 3, 2, 'G', 2),
      p2(2, 2, 'i', 3, 0, 1, 'D', 2),
      n(2, 0, 'i', 1),
      // Bar 5: G -> D -> C -> G — O come, let us a-
      p2(0, 3, 'a', 5, 3, 1, 'G', 1.5),
      p2(0, 2, 'a', 3, 0, 1, 'D', 1.5),
      p2(0, 0, 'a', 4, 3, 1, 'C', 1.5),
      p2(1, 3, 'm', 5, 3, 1, 'G', 1.5),
      // Bar 6: C -> G -> D — dore Him, O
      p2(1, 1, 'm', 4, 3, 1, 'C', 1.5),
      p2(1, 0, 'm', 5, 3, 1, 'G', 1.5),
      p2(2, 2, 'i', 3, 0, 1, 'D', 1.5),
      n(2, 0, 'i', 1),
      // Bar 7: C -> G -> D7 — Christ the
      p2(1, 1, 'm', 4, 3, 1, 'C', 1.5),
      p2(1, 0, 'm', 5, 3, 1, 'G', 1.5),
      p2(2, 2, 'i', 3, 0, 2, 'D7', 2),
      // Bar 8: G — Lord!
      p3([2, 0, 'i', 4], [1, 0, 'm', 4], [5, 3, 'p', 4], 4, 'G'),
    ],
  },

  {
    id: 'song-o-holy-night',
    title: 'O Holy Night (Full)',
    composer: 'Adolphe Adam (1847)',
    songCategory: 'christmas',
    difficulty: 'intermediate',
    bpm: 72,
    timeSignature: '6/8',
    root: 'C',
    scale: 'major',
    tuning: 'standard',
    defaultTone: 'acoustic',
    whyItSounds:
      'Sweeping 6/8 fingerstyle showpiece in C Major: gentle rolling verse arpeggios, "A thrill of hope", the dramatic "Fall on your knees!" minor turn, and the soaring 12th-fret "O night divine!" climax.',
    steps: [
      // === VERSE: "O holy night, the stars are brightly shining" (Bars 1–4) ===
      // Bar 1: C
      p2(0, 0, 'a', 4, 3, 1, 'C', 3),
      n(2, 0, 'i', 0.5),
      n(0, 0, 'a', 1),
      n(0, 0, 'a', 0.5),
      // Bar 2: C
      p2(0, 3, 'a', 4, 3, 1, 'C', 3),
      n(2, 0, 'i', 0.5),
      n(0, 3, 'a', 1),
      n(0, 3, 'a', 0.5),
      // Bar 3: F
      p2(0, 5, 'a', 5, 1, 1, 'F', 3),
      n(0, 5, 'a', 0.5),
      p2(0, 1, 'a', 3, 3, 1, undefined, 2),
      n(0, 5, 'a', 0.5),
      // Bar 4: C (rolling arpeggio tail)
      p2(0, 3, 'a', 4, 3, 1, 'C', 3),
      n(3, 2, 'p', 0.5),
      n(2, 0, 'i', 0.5),
      n(1, 1, 'm', 0.5),
      n(2, 0, 'i', 0.5),

      // === "It is the night of our dear Savior's birth" (Bars 5–8) ===
      // Bar 5: C
      p2(0, 3, 'a', 4, 3, 1, 'C', 3),
      n(0, 0, 'a', 0.5),
      n(1, 3, 'm', 1),
      n(1, 1, 'm', 0.5),
      // Bar 6: Fmaj7 -> F
      p2(0, 0, 'a', 3, 3, 1, 'Fmaj7', 3),
      n(0, 1, 'a', 0.5),
      p2(0, 3, 'a', 5, 1, 1, 'F', 2),
      n(0, 1, 'a', 0.5),
      // Bar 7: G7
      p2(1, 3, 'm', 5, 3, 1.5, 'G7', 3),
      n(1, 3, 'm', 1),
      n(2, 0, 'i', 0.5),
      // Bar 8: C
      p2(1, 1, 'm', 4, 3, 1, 'C', 3),
      n(3, 2, 'p', 0.5),
      n(2, 0, 'i', 0.5),
      n(1, 1, 'm', 0.5),
      n(0, 0, 'a', 0.5),

      // === "A thrill of hope, the weary world rejoices!" (Bars 9–12) ===
      // Bar 9: G7
      p2(0, 3, 'a', 5, 3, 1, 'G7', 3),
      n(0, 3, 'a', 0.5),
      n(0, 5, 'a', 1),
      n(0, 3, 'a', 0.5),
      // Bar 10: C -> F
      p2(0, 8, 'a', 4, 3, 1, 'C', 2),
      n(0, 3, 'a', 0.5),
      p2(0, 5, 'a', 3, 3, 1, 'F', 2),
      n(0, 3, 'a', 0.5),
      // Bar 11: C -> G7
      p2(0, 0, 'a', 4, 3, 1.5, 'C', 2),
      p2(0, 3, 'a', 5, 3, 1, 'G7', 2),
      n(0, 3, 'a', 0.5),
      // Bar 12: C -> F -> C ("a new and glorious morn!")
      p2(0, 8, 'a', 4, 3, 1, 'C', 2),
      n(0, 3, 'a', 0.5),
      p2(0, 5, 'a', 3, 3, 1, 'F', 2),
      n(0, 3, 'a', 0.5),

      // === CHORUS: "Fall on your knees! O hear the angel voices!" (Bars 13–16) ===
      // Bar 13: Am ("Fall on your")
      p2(0, 5, 'a', 4, 0, 1.5, 'Am', 3),
      n(0, 3, 'a', 1),
      n(0, 5, 'a', 0.5),
      // Bar 14: Em ("knees! O")
      p2(0, 7, 'a', 5, 0, 1.5, 'Em', 3),
      n(1, 0, 'm', 0.5),
      n(0, 7, 'a', 1),
      // Bar 15: Dm ("hear the an-gel")
      p2(0, 5, 'a', 3, 0, 1, 'Dm', 3),
      n(0, 1, 'a', 0.5),
      n(0, 5, 'a', 1),
      n(0, 3, 'a', 0.5),
      // Bar 16: Am ("voi-ces!")
      p2(0, 0, 'a', 4, 0, 1.5, 'Am', 3),
      n(2, 2, 'i', 0.5),
      n(1, 1, 'm', 0.5),
      n(0, 0, 'a', 0.5),

      // === "O night divine! O night when Christ was born!" (Bars 17–20) ===
      // Bar 17: C -> G ("O night di-")
      p2(0, 8, 'a', 4, 3, 1, 'C', 2),
      p2(0, 10, 'a', 5, 3, 1.5, 'G', 2),
      n(0, 3, 'a', 0.5),
      // Bar 18: C ("-vine! O")
      p2(0, 8, 'a', 4, 3, 1.5, 'C', 3),
      n(2, 0, 'i', 0.5),
      n(0, 8, 'a', 1),
      // Bar 19: G -> F ("night when Christ was")
      p2(0, 7, 'a', 5, 3, 1, 'G', 2),
      n(0, 5, 'a', 0.5),
      p2(0, 3, 'a', 4, 3, 1, 'C', 2),
      n(0, 1, 'a', 0.5),
      // Bar 20: G7 -> C ("born! O")
      p2(1, 3, 'm', 5, 3, 1, 'G7', 2),
      p2(1, 1, 'm', 4, 3, 1.5, 'C', 2),
      n(0, 3, 'a', 0.5),

      // === FINALE: Soaring "O night divine! O night, O night divine!" (Bars 21–24) ===
      // Bar 21: G -> C (12th-fret soaring E5!)
      p2(0, 10, 'a', 5, 3, 1, 'G', 2),
      n(0, 10, 'a', 0.5),
      p2(0, 12, 'a', 4, 3, 1.5, 'C', 3),
      // Bar 22: F ("O night, O")
      p2(0, 8, 'a', 5, 1, 1, 'F', 3),
      n(0, 5, 'a', 1.5),
      n(0, 3, 'a', 0.5),
      // Bar 23: C -> G7 ("night di-")
      p2(0, 8, 'a', 4, 3, 1.5, 'C', 2),
      p2(0, 7, 'a', 5, 3, 1.5, 'G7', 2),
      // Bar 24: C ("-vine!" lush ringing chord finale)
      p3([0, 8, 'a', 3], [1, 1, 'm', 3], [4, 3, 'p', 3], 3, 'C'),
    ],
  },

  {
    id: 'song-deck-the-halls',
    title: 'Deck the Halls',
    composer: 'Traditional Welsh (16th c.)',
    songCategory: 'christmas',
    difficulty: 'beginner',
    bpm: 124,
    timeSignature: '4/4',
    root: 'G',
    scale: 'major',
    tuning: 'standard',
    defaultTone: 'acoustic',
    whyItSounds:
      'Upbeat, festive Welsh dance in G Major. Crisply alternating thumb bass drives the bouncy "Fa la la la la" phrasing across open frets 0–4.',
    steps: [
      // Bar 1: G — Deck the halls with
      p2(1, 3, 'm', 5, 3, 1.5, 'G', 2),
      n(1, 1, 'm', 0.5),
      p2(1, 0, 'm', 3, 0, 1, undefined, 2),
      n(2, 2, 'i', 1),
      // Bar 2: G -> D7 -> G — boughs of hol-ly,
      p2(2, 0, 'i', 5, 3, 1, 'G', 1.5),
      p2(2, 2, 'i', 3, 0, 1, 'D7', 1.5),
      p2(1, 0, 'm', 5, 3, 1, 'G', 2),
      n(2, 0, 'i', 1),
      // Bar 3: C -> G -> D7 — fa la la la la, la
      p2(2, 2, 'i', 4, 3, 0.5, 'C', 2),
      n(1, 0, 'm', 0.5),
      n(1, 1, 'm', 0.5),
      n(2, 2, 'i', 0.5),
      p2(1, 0, 'm', 5, 3, 1.5, 'G', 2),
      p2(2, 2, 'i', 3, 0, 0.5, 'D7', 1),
      // Bar 4: G -> D -> G — la la la!
      p2(2, 0, 'i', 5, 3, 1, 'G', 1.5),
      p2(3, 4, 'i', 4, 0, 1, 'D', 1.5),
      p2(2, 0, 'i', 5, 3, 2, 'G', 2),
      // Bar 5: D -> C — Don we now our
      p2(2, 2, 'i', 3, 0, 1.5, 'D', 2),
      n(1, 0, 'm', 0.5),
      p2(1, 1, 'm', 4, 3, 1, 'C', 2),
      n(2, 2, 'i', 1),
      // Bar 6: G -> Em -> D — gay ap-pa-rel,
      p2(1, 0, 'm', 5, 3, 1.5, 'G', 2),
      n(1, 1, 'm', 0.5),
      p2(1, 3, 'm', 5, 0, 1, 'Em', 1.5),
      p2(2, 2, 'i', 3, 0, 1, 'D', 1.5),
      // Bar 7: G -> C -> G -> D7 — Troll the an-cient
      p2(1, 3, 'm', 5, 3, 1.5, 'G', 2),
      p2(1, 1, 'm', 4, 3, 0.5, 'C', 1),
      p2(1, 0, 'm', 5, 3, 1, 'G', 1.5),
      p2(2, 2, 'i', 3, 0, 1, 'D7', 1.5),
      // Bar 8: G -> D7 -> G — Yule-tide ca-rol!
      p2(2, 0, 'i', 5, 3, 1, 'G', 1.5),
      p2(2, 2, 'i', 3, 0, 1, 'D7', 1.5),
      p3([2, 0, 'i', 2], [1, 0, 'm', 2], [5, 3, 'p', 2], 2, 'G'),
    ],
  },

  {
    id: 'song-angels-we-have-heard',
    title: 'Angels We Have Heard on High',
    composer: 'Traditional French (18th c.)',
    songCategory: 'christmas',
    difficulty: 'beginner',
    bpm: 112,
    timeSignature: '4/4',
    root: 'G',
    scale: 'major',
    tuning: 'standard',
    defaultTone: 'acoustic',
    whyItSounds:
      'Features the famous cascading "Glo-o-o-o-ria!" descending sequence over shifting G → Em → Am → D → G bass roots.',
    steps: [
      // Bar 1: G — An-gels we have
      p2(1, 0, 'm', 5, 3, 1, 'G', 2),
      n(1, 0, 'm', 1),
      p2(1, 0, 'm', 3, 0, 1, undefined, 2),
      n(1, 3, 'm', 1),
      // Bar 2: D7 -> G — heard on high,
      p2(1, 3, 'm', 3, 0, 1.5, 'D7', 2),
      n(1, 1, 'm', 0.5),
      p2(1, 0, 'm', 5, 3, 2, 'G', 2),
      // Bar 3: G -> D7 — sweet-ly sing-ing
      p2(1, 0, 'm', 5, 3, 1, 'G', 2),
      n(2, 2, 'i', 1),
      p2(1, 0, 'm', 3, 0, 1, 'D7', 2),
      n(1, 3, 'm', 1),
      // Bar 4: G -> D7 -> G — o'er the plains,
      p2(1, 0, 'm', 5, 3, 1.5, 'G', 1.5),
      p2(2, 2, 'i', 3, 0, 0.5, 'D7', 1),
      p2(2, 0, 'i', 5, 3, 2, 'G', 2),
      // Bar 5: G -> Em — Glo-o-o-o-o-o-
      p2(1, 3, 'm', 5, 3, 1, 'G', 2),
      n(0, 0, 'a', 0.5),
      n(1, 3, 'm', 0.5),
      p2(1, 1, 'm', 5, 0, 0.5, 'Em', 2),
      n(1, 0, 'm', 0.5),
      n(1, 1, 'm', 1),
      // Bar 6: Am -> D — o-o-o-o-o-o-
      p2(1, 3, 'm', 4, 0, 0.5, 'Am', 2),
      n(1, 1, 'm', 0.5),
      n(1, 0, 'm', 0.5),
      n(2, 2, 'i', 0.5),
      p2(1, 0, 'm', 3, 0, 1, 'D', 2),
      n(1, 1, 'm', 0.5),
      n(1, 0, 'm', 0.5),
      // Bar 7: G -> D -> G — o-o-ri-
      p2(2, 2, 'i', 5, 3, 0.5, 'G', 1.5),
      n(2, 0, 'i', 0.5),
      p2(2, 2, 'i', 3, 0, 1.5, 'D', 1.5),
      p2(3, 4, 'i', 4, 0, 0.5, undefined, 1),
      p2(2, 0, 'i', 5, 3, 1, 'G', 1.5),
      // Bar 8: C -> D7 — a,
      p2(2, 0, 'i', 4, 3, 2, 'C', 2),
      p2(2, 2, 'i', 3, 0, 2, 'D7', 2),
      // Bar 9: G -> C -> G -> C — in ex-cel-sis
      p2(1, 0, 'm', 5, 3, 1, 'G', 1.5),
      p2(1, 1, 'm', 4, 3, 1, 'C', 1.5),
      p2(1, 3, 'm', 5, 3, 1, 'G', 1.5),
      p2(1, 1, 'm', 4, 3, 1, 'C', 1.5),
      // Bar 10: G -> D7 — De-o!
      p2(1, 0, 'm', 5, 3, 2, 'G', 2),
      p2(2, 2, 'i', 3, 0, 2, 'D7', 2),
      // Bar 11: C -> D7 -> G -> D7 — in ex-cel-sis
      p2(2, 0, 'i', 4, 3, 1, 'C', 1.5),
      p2(2, 2, 'i', 3, 0, 1, 'D7', 1.5),
      p2(1, 0, 'm', 5, 3, 1, 'G', 1.5),
      p2(2, 2, 'i', 3, 0, 1, 'D7', 1.5),
      // Bar 12: G — De-o!
      p3([2, 0, 'i', 4], [1, 0, 'm', 4], [5, 3, 'p', 4], 4, 'G'),
    ],
  },

  {
    id: 'song-hark-the-herald',
    title: 'Hark! The Herald Angels Sing',
    composer: 'Felix Mendelssohn (1840)',
    songCategory: 'christmas',
    difficulty: 'beginner',
    bpm: 110,
    timeSignature: '4/4',
    root: 'G',
    scale: 'major',
    tuning: 'standard',
    defaultTone: 'acoustic',
    whyItSounds:
      'Triumphant, stately Christmas hymn by Mendelssohn in open G Major. Clean chord-melody pinches make every phrase ring like a brass choir on guitar.',
    steps: [
      // Bar 1: G — Hark! the he-rald
      p2(3, 0, 'i', 5, 3, 1, 'G', 2),
      n(2, 0, 'i', 1),
      p2(2, 0, 'i', 5, 3, 1.5, undefined, 2),
      p2(3, 4, 'i', 4, 0, 0.5, 'D', 1),
      // Bar 2: G -> D7 — an-gels sing,
      p2(2, 0, 'i', 5, 3, 1, 'G', 2),
      n(1, 0, 'm', 1),
      p2(1, 0, 'm', 5, 3, 1, undefined, 1.5),
      p2(2, 2, 'i', 3, 0, 1, 'D7', 1.5),
      // Bar 3: G -> D7 — Glo-ry to the
      p2(1, 3, 'm', 5, 3, 1, 'G', 2),
      n(1, 3, 'm', 1),
      p2(1, 3, 'm', 3, 0, 1.5, 'D7', 2),
      n(1, 1, 'm', 0.5),
      // Bar 4: G -> D -> G — new-born King!
      p2(1, 0, 'm', 5, 3, 1, 'G', 1.5),
      p2(2, 2, 'i', 3, 0, 1, 'D7', 1.5),
      p2(1, 0, 'm', 5, 3, 2, 'G', 2),
      // Bar 5: C -> G — Hark! the he-rald
      p2(0, 0, 'a', 4, 3, 1, 'C', 2),
      n(0, 0, 'a', 1),
      p2(0, 0, 'a', 4, 3, 1, undefined, 1.5),
      p2(1, 3, 'm', 5, 3, 1, 'G', 1.5),
      // Bar 6: C -> G -> Am -> D7 — an-gels sing,
      p2(1, 1, 'm', 4, 3, 1, 'C', 1.5),
      p2(1, 0, 'm', 5, 3, 1, 'G', 1.5),
      p2(1, 1, 'm', 4, 0, 1, 'Am', 1.5),
      p2(2, 2, 'i', 3, 0, 1, 'D7', 1.5),
      // Bar 7: G -> C -> D7 — Glo-ry to the
      p2(1, 3, 'm', 5, 3, 1, 'G', 2),
      n(1, 0, 'm', 0.5),
      n(2, 0, 'i', 0.5),
      p2(2, 0, 'i', 4, 3, 1, 'C', 1.5),
      p2(2, 2, 'i', 3, 0, 1, 'D7', 1.5),
      // Bar 8: G — new-born King!
      p3([2, 0, 'i', 4], [1, 0, 'm', 4], [5, 3, 'p', 4], 4, 'G'),
    ],
  },

  {
    id: 'song-away-in-a-manger',
    title: 'Away in a Manger',
    composer: 'James R. Murray (1887)',
    songCategory: 'christmas',
    difficulty: 'beginner',
    bpm: 92,
    timeSignature: '3/4',
    root: 'G',
    scale: 'major',
    tuning: 'standard',
    defaultTone: 'acoustic',
    whyItSounds:
      'Gentle 3/4 Christmas lullaby in open G Major. Relaxed quarter-note melody over warm ringing G, C, and D7 bass roots — perfect for beginners.',
    steps: [
      // Bar 1: G — A-way in a
      p2(1, 3, 'm', 5, 3, 1, 'G', 3),
      n(1, 3, 'm', 1),
      n(1, 1, 'm', 1),
      // Bar 2: G — man-ger, no
      p2(1, 0, 'm', 5, 3, 1, 'G', 3),
      n(1, 0, 'm', 1),
      n(2, 2, 'i', 1),
      // Bar 3: C -> D — crib for a
      p2(2, 0, 'i', 4, 3, 1, 'C', 2),
      n(2, 0, 'i', 1),
      p2(3, 4, 'i', 4, 0, 1, 'D', 2),
      // Bar 4: C -> G — bed, The
      p2(3, 2, 'i', 4, 3, 2, 'C', 2),
      p2(3, 0, 'i', 5, 3, 1, 'G', 2),
      // Bar 5: D7 — lit-tle Lord
      p2(3, 0, 'i', 4, 0, 1, 'D7', 3),
      n(3, 2, 'i', 1),
      n(3, 0, 'i', 1),
      // Bar 6: D7 — Je-sus laid
      p2(3, 0, 'i', 4, 0, 1, 'D7', 3),
      n(2, 2, 'i', 1),
      p2(3, 4, 'i', 4, 0, 1, undefined, 2),
      // Bar 7: G -> D7 — down His sweet
      p2(2, 0, 'i', 5, 3, 1, 'G', 2),
      n(1, 0, 'm', 1),
      p2(2, 2, 'i', 3, 0, 1, 'D7', 2),
      // Bar 8: G — head.
      p3([2, 0, 'i', 3], [1, 0, 'm', 3], [5, 3, 'p', 3], 3, 'G'),
    ],
  },

  {
    id: 'song-first-noel',
    title: 'The First Noel',
    composer: 'Traditional English (1833)',
    songCategory: 'christmas',
    difficulty: 'beginner',
    bpm: 102,
    timeSignature: '3/4',
    root: 'D',
    scale: 'major',
    tuning: 'standard',
    defaultTone: 'acoustic',
    whyItSounds:
      'Soaring 3/4 carol climbing smoothly up the high e string in D Major over open D, A, and G bass strings.',
    steps: [
      // Bar 1: D — The first No-el, the
      p2(0, 2, 'a', 3, 0, 0.5, 'D', 3),
      n(0, 0, 'a', 0.5),
      p2(1, 3, 'm', 3, 0, 1.5, undefined, 2),
      n(0, 0, 'a', 0.5),
      // Bar 2: A -> D — an-gels did say
      p2(0, 2, 'a', 4, 0, 1, 'A', 2),
      n(0, 3, 'a', 1),
      p2(0, 5, 'a', 3, 0, 1, 'D', 2),
      // Bar 3: G -> D -> A — was to cer-tain poor
      p2(0, 7, 'a', 5, 3, 0.5, 'G', 2),
      n(0, 9, 'a', 0.5),
      p2(0, 10, 'a', 3, 0, 1, 'D', 2),
      p2(0, 9, 'a', 4, 0, 1, 'A', 2),
      // Bar 4: G -> D — shep-herds
      p2(0, 7, 'a', 5, 3, 1, 'G', 2),
      p2(0, 5, 'a', 3, 0, 2, 'D', 2),
      // Bar 5: G -> D -> A — No-el, No-el,
      p2(0, 7, 'a', 5, 3, 0.5, 'G', 2),
      n(0, 9, 'a', 0.5),
      p2(0, 10, 'a', 3, 0, 1, 'D', 2),
      p2(0, 9, 'a', 4, 0, 1, 'A', 2),
      // Bar 6: G -> A -> G — born is the
      p2(0, 7, 'a', 5, 3, 1, 'G', 1.5),
      p2(0, 5, 'a', 4, 0, 1, 'A', 1.5),
      p2(0, 7, 'a', 5, 3, 1, 'G', 1.5),
      // Bar 7: D -> G -> A7 — King of Is-ra-
      p2(0, 5, 'a', 3, 0, 1, 'D', 1.5),
      p2(0, 3, 'a', 5, 3, 1, 'G', 1.5),
      p2(0, 2, 'a', 4, 0, 1, 'A7', 1.5),
      // Bar 8: D — el!
      p3([0, 2, 'a', 3], [1, 3, 'm', 3], [3, 0, 'p', 3], 3, 'D'),
    ],
  },

  {
    id: 'song-o-little-town',
    title: 'O Little Town of Bethlehem',
    composer: 'Lewis Redner (1868)',
    songCategory: 'christmas',
    difficulty: 'beginner',
    bpm: 94,
    timeSignature: '4/4',
    root: 'G',
    scale: 'major',
    tuning: 'standard',
    defaultTone: 'acoustic',
    whyItSounds:
      'Rich romantic chord-melody featuring the signature half-step chromatic dip (B → A# → B) over warm open G, C, Em, and D7 voicings.',
    steps: [
      // Bar 1: G — O lit-tle town of
      p2(1, 0, 'm', 5, 3, 1, 'G', 3),
      n(1, 0, 'm', 1),
      p2(1, 0, 'm', 5, 3, 1, undefined, 2),
      n(2, 3, 'i', 1),
      // Bar 2: G -> C — Beth-le-hem, how
      p2(1, 0, 'm', 5, 3, 1, 'G', 2),
      n(1, 3, 'm', 1),
      p2(1, 1, 'm', 4, 3, 1, 'C', 2),
      n(3, 2, 'p', 1),
      // Bar 3: D7 -> G — still we see thee
      p2(2, 2, 'i', 3, 0, 1, 'D7', 2),
      p2(2, 0, 'i', 5, 3, 1.5, 'G', 2),
      p2(3, 4, 'i', 4, 0, 0.5, 'D', 1),
      n(2, 0, 'i', 0.5),
      n(2, 2, 'i', 0.5),
      // Bar 4: D7 -> G — lie;
      p2(3, 0, 'i', 4, 0, 1, 'D7', 2),
      p2(1, 0, 'm', 5, 3, 3, 'G', 3),
      // Bar 5: Em -> B7 — Yet in thy dark streets
      p2(1, 0, 'm', 5, 0, 1, 'Em', 2),
      n(1, 0, 'm', 1),
      p2(0, 0, 'a', 5, 0, 1, undefined, 2),
      p2(1, 3, 'm', 4, 2, 1, 'B7', 2),
      // Bar 6: C -> Am — shi-neth the ev-er-
      p2(1, 1, 'm', 4, 3, 1, 'C', 2),
      n(1, 0, 'm', 1),
      p2(2, 2, 'i', 4, 0, 1, 'Am', 2),
      n(2, 0, 'i', 1),
      // Bar 7: G -> D7 — last-ing
      p2(1, 0, 'm', 5, 3, 1, 'G', 1.5),
      p2(2, 2, 'i', 3, 0, 1, 'D7', 1.5),
      p2(2, 0, 'i', 5, 3, 1, 'G', 1.5),
      p2(3, 4, 'i', 4, 0, 1, 'D7', 1.5),
      // Bar 8: G — light!
      p3([2, 0, 'i', 4], [1, 0, 'm', 4], [5, 3, 'p', 4], 4, 'G'),
    ],
  },

  {
    id: 'song-midnight-clear',
    title: 'It Came Upon the Midnight Clear',
    composer: 'Richard Storrs Willis (1850)',
    songCategory: 'christmas',
    difficulty: 'beginner',
    bpm: 84,
    timeSignature: '6/8',
    root: 'G',
    scale: 'major',
    tuning: 'standard',
    defaultTone: 'acoustic',
    whyItSounds:
      'Dreamy, swaying 6/8 lullaby in G Major with gentle chord-melody rolls — an effortless companion to Silent Night.',
    steps: [
      // Bar 1: G — It came u-pon the
      p2(1, 0, 'm', 5, 3, 1, 'G', 3),
      n(2, 0, 'i', 0.5),
      n(2, 2, 'i', 1),
      n(2, 0, 'i', 0.5),
      // Bar 2: C -> G — mid-night clear,
      p2(3, 2, 'i', 4, 3, 1, 'C', 2),
      n(2, 0, 'i', 0.5),
      p2(3, 0, 'i', 5, 3, 1.5, 'G', 2),
      // Bar 3: G -> C — That glo-rious song of
      p2(2, 0, 'i', 5, 3, 1, 'G', 2),
      n(2, 2, 'i', 0.5),
      p2(1, 0, 'm', 4, 3, 1, 'C', 2),
      n(1, 1, 'm', 0.5),
      // Bar 4: D7 — old,
      p2(2, 2, 'i', 3, 0, 2.5, 'D7', 3),
      n(3, 0, 'p', 0.5),
      // Bar 5: G — From an-gels bend-ing
      p2(1, 0, 'm', 5, 3, 1, 'G', 3),
      n(2, 0, 'i', 0.5),
      n(2, 2, 'i', 1),
      n(2, 0, 'i', 0.5),
      // Bar 6: C -> Am — near the earth
      p2(3, 2, 'i', 4, 3, 1, 'C', 2),
      n(2, 0, 'i', 0.5),
      p2(1, 1, 'm', 4, 0, 1.5, 'Am', 2),
      // Bar 7: G -> D7 — To touch their harps of
      p2(1, 0, 'm', 5, 3, 1, 'G', 1.5),
      n(2, 2, 'i', 0.5),
      p2(2, 0, 'i', 3, 0, 1, 'D7', 1.5),
      p2(3, 4, 'i', 4, 0, 0.5, undefined, 1),
      // Bar 8: G — gold.
      p3([2, 0, 'i', 3], [1, 0, 'm', 3], [5, 3, 'p', 3], 3, 'G'),
    ],
  },

  {
    id: 'song-good-king-wenceslas',
    title: 'Good King Wenceslas',
    composer: 'Piae Cantiones (1582)',
    songCategory: 'christmas',
    difficulty: 'beginner',
    bpm: 122,
    timeSignature: '4/4',
    root: 'G',
    scale: 'major',
    tuning: 'standard',
    defaultTone: 'acoustic',
    whyItSounds:
      'Punchy medieval folk march with bright high-e melody and sturdy alternating G, C, and D bass roots.',
    steps: [
      // Bar 1: G — Good King Wen-ces-
      p2(0, 3, 'a', 5, 3, 1, 'G', 2),
      n(0, 3, 'a', 1),
      p2(0, 3, 'a', 3, 0, 1, undefined, 2),
      n(0, 5, 'a', 1),
      // Bar 2: G -> D — las looked out
      p2(0, 3, 'a', 5, 3, 1, 'G', 2),
      n(0, 3, 'a', 1),
      p2(1, 3, 'm', 3, 0, 2, 'D', 2),
      // Bar 3: C -> D — On the Feast of
      p2(0, 0, 'a', 4, 3, 1, 'C', 2),
      n(1, 3, 'm', 1),
      p2(0, 0, 'a', 4, 3, 1, 'C', 1.5),
      p2(0, 2, 'a', 3, 0, 1, 'D', 1.5),
      // Bar 4: G — Ste-phen,
      p2(0, 3, 'a', 5, 3, 2, 'G', 2),
      p2(0, 3, 'a', 3, 0, 2, undefined, 2),
      // Bar 5: D -> C -> Em -> D — Bright-ly shone the
      p2(0, 10, 'a', 3, 0, 1, 'D', 1.5),
      p2(0, 8, 'a', 4, 3, 1, 'C', 1.5),
      p2(0, 7, 'a', 5, 0, 1, 'Em', 1.5),
      p2(0, 5, 'a', 3, 0, 1, 'D', 1.5),
      // Bar 6: G — moon that night,
      p2(0, 7, 'a', 5, 3, 1, 'G', 2),
      n(0, 5, 'a', 1),
      p2(0, 3, 'a', 5, 3, 2, undefined, 2),
      // Bar 7: C -> D7 — Though the frost was
      p2(0, 0, 'a', 4, 3, 1, 'C', 2),
      n(1, 3, 'm', 1),
      p2(0, 0, 'a', 4, 3, 1, 'C', 1.5),
      p2(0, 2, 'a', 3, 0, 1, 'D7', 1.5),
      // Bar 8: G — cru-el!
      p3([0, 3, 'a', 4], [1, 0, 'm', 4], [5, 3, 'p', 4], 4, 'G'),
    ],
  },

  {
    id: 'song-up-on-the-housetop',
    title: 'Up on the Housetop',
    composer: 'Benjamin Hanby (1864)',
    songCategory: 'christmas',
    difficulty: 'beginner',
    bpm: 128,
    timeSignature: '4/4',
    root: 'G',
    scale: 'major',
    tuning: 'standard',
    defaultTone: 'acoustic',
    whyItSounds:
      'Bouncy, energetic American holiday favorite ("Ho, ho, ho! Who wouldn\'t go! Click, click, click!") with crisp Travis-style thumb bass.',
    steps: [
      // Bar 1: G — Up on the house-top
      p2(1, 3, 'm', 5, 3, 1, 'G', 2),
      n(1, 3, 'm', 0.5),
      n(0, 0, 'a', 0.5),
      p2(1, 3, 'm', 3, 0, 1, undefined, 2),
      n(1, 0, 'm', 1),
      // Bar 2: G — rein-deer pause,
      p2(2, 0, 'i', 5, 3, 1, 'G', 2),
      n(1, 0, 'm', 1),
      p2(1, 3, 'm', 3, 0, 2, undefined, 2),
      // Bar 3: C -> G — Out jumps good old
      p2(1, 1, 'm', 4, 3, 1, 'C', 2),
      n(1, 1, 'm', 1),
      p2(1, 0, 'm', 5, 3, 1, 'G', 2),
      n(1, 0, 'm', 1),
      // Bar 4: D7 — San-ta Claus!
      p2(2, 2, 'i', 3, 0, 1, 'D7', 2),
      n(1, 3, 'm', 1),
      p2(1, 3, 'm', 4, 0, 2, undefined, 2),
      // Bar 5: C — Ho, ho, ho!
      p2(1, 1, 'm', 4, 3, 1, 'C', 2),
      n(1, 1, 'm', 1),
      p2(0, 0, 'a', 4, 3, 2, undefined, 2),
      // Bar 6: G — Who would-n't go!
      p2(1, 3, 'm', 5, 3, 1, 'G', 2),
      n(1, 3, 'm', 0.5),
      n(1, 0, 'm', 0.5),
      p2(2, 0, 'i', 3, 0, 2, undefined, 2),
      // Bar 7: C -> G -> D7 — Click, click, click!
      p2(1, 1, 'm', 4, 3, 1, 'C', 1.5),
      p2(1, 0, 'm', 5, 3, 1, 'G', 1.5),
      p2(2, 2, 'i', 3, 0, 1, 'D7', 1.5),
      n(1, 3, 'm', 1),
      // Bar 8: G — Down through the chim-ney!
      p3([2, 0, 'i', 4], [1, 0, 'm', 4], [5, 3, 'p', 4], 4, 'G'),
    ],
  },

  {
    id: 'song-jolly-old-st-nick',
    title: 'Jolly Old Saint Nicholas',
    composer: 'Traditional American (1865)',
    songCategory: 'christmas',
    difficulty: 'beginner',
    bpm: 118,
    timeSignature: '4/4',
    root: 'G',
    scale: 'major',
    tuning: 'standard',
    defaultTone: 'acoustic',
    whyItSounds:
      'Cheerful campfire fingerstyle classic sitting completely in frets 0–3 — awesome for practicing clean G → D7 → C chord switches.',
    steps: [
      // Bar 1: G — Jol-ly old Saint
      p2(1, 0, 'm', 5, 3, 1, 'G', 2),
      n(1, 0, 'm', 1),
      p2(1, 0, 'm', 3, 0, 1, undefined, 2),
      n(1, 0, 'm', 1),
      // Bar 2: D7 — Ni-cho-las,
      p2(2, 2, 'i', 3, 0, 1, 'D7', 2),
      n(2, 2, 'i', 1),
      p2(2, 2, 'i', 4, 0, 2, undefined, 2),
      // Bar 3: G — Lean your ear this
      p2(2, 0, 'i', 5, 3, 1, 'G', 2),
      n(2, 0, 'i', 1),
      p2(2, 0, 'i', 3, 0, 1, undefined, 2),
      n(2, 0, 'i', 1),
      // Bar 4: G — way!
      p2(1, 0, 'm', 5, 3, 2, 'G', 3),
      n(3, 0, 'p', 1),
      n(2, 0, 'i', 1),
      // Bar 5: C — Don't you tell a
      p2(1, 1, 'm', 4, 3, 1, 'C', 2),
      n(1, 1, 'm', 1),
      p2(1, 1, 'm', 2, 0, 1, undefined, 2),
      n(1, 1, 'm', 1),
      // Bar 6: G — sin-gle soul
      p2(1, 0, 'm', 5, 3, 1, 'G', 2),
      n(1, 0, 'm', 1),
      p2(1, 0, 'm', 3, 0, 2, undefined, 2),
      // Bar 7: D7 — What I'm going to
      p2(2, 2, 'i', 3, 0, 1, 'D7', 2),
      n(1, 0, 'm', 1),
      p2(2, 2, 'i', 4, 0, 1, undefined, 2),
      n(2, 0, 'i', 1),
      // Bar 8: G — say!
      p3([2, 0, 'i', 4], [1, 0, 'm', 4], [5, 3, 'p', 4], 4, 'G'),
    ],
  },

  {
    id: 'song-sleigh-bell-rockabilly',
    title: 'Sleigh Bell Rockabilly (50s Swing)',
    composer: 'Fretboard Studio Original',
    songCategory: 'christmas',
    difficulty: 'intermediate',
    bpm: 132,
    feel: 'swing',
    timeSignature: '4/4',
    root: 'C',
    scale: 'major',
    tuning: 'standard',
    defaultTone: 'funk',
    whyItSounds:
      'Original 1950s holiday rock-and-roll swing guitar romp! Pairs a swung boogie-woogie walking thumb bass with sparkly double-stop sleigh-bell licks and a classic rockabilly turnaround.',
    steps: [
      // Bar 1: C — Sparkly swung sleigh-bell double-stops over C boogie bass
      p3([0, 0, 'a', 1], [1, 1, 'm', 1], [4, 3, 'p', 1.5], 0.5, 'C'),
      n(0, 3, 'a', 0.5),
      p2(0, 0, 'a', 3, 2, 0.5, undefined, 1),
      n(1, 1, 'm', 0.5),
      p2(0, 3, 'a', 3, 5, 0.5, undefined, 1),
      n(0, 0, 'a', 0.5),
      p2(1, 1, 'm', 3, 2, 1, undefined, 1.5),
      // Bar 2: Cmaj7 -> C6 — Classic 50s descending chime voices
      p3([0, 3, 'a', 1], [1, 0, 'm', 1], [4, 3, 'p', 1.5], 0.5, 'Cmaj7'),
      n(0, 3, 'a', 0.5),
      p2(1, 3, 'm', 3, 2, 0.5, 'C6', 1),
      n(0, 0, 'a', 0.5),
      p2(1, 1, 'm', 3, 5, 0.5, undefined, 1),
      n(0, 3, 'a', 0.5),
      p2(0, 0, 'a', 3, 2, 1, undefined, 1.5),
      // Bar 3: Dm7 -> G7 — Bouncy ii-V rockabilly walkup
      p2(0, 1, 'a', 3, 0, 0.5, 'Dm7', 1.5),
      n(1, 3, 'm', 0.5),
      p2(0, 5, 'a', 4, 0, 0.5, undefined, 1),
      n(0, 3, 'a', 0.5),
      p2(0, 1, 'a', 5, 3, 0.5, 'G7', 1.5),
      n(1, 3, 'm', 0.5),
      p2(1, 0, 'm', 3, 0, 1, undefined, 1.5),
      // Bar 4: C — Chuck-Berry-style chord-melody answer
      p2(0, 3, 'a', 4, 3, 0.5, 'C', 1.5),
      n(0, 5, 'a', 0.5),
      p2(0, 3, 'a', 3, 2, 0.5, undefined, 1),
      n(0, 0, 'a', 0.5),
      p2(1, 1, 'm', 4, 3, 1, undefined, 1.5),
      n(2, 0, 'i', 0.5),
      n(1, 1, 'm', 0.5),
      // Bar 5: F — Bright IV-chord rock-and-roll lift
      p3([0, 1, 'a', 1], [1, 1, 'm', 1], [5, 1, 'p', 1.5], 0.5, 'F'),
      n(0, 5, 'a', 0.5),
      p2(0, 3, 'a', 3, 3, 0.5, undefined, 1),
      n(0, 1, 'a', 0.5),
      p2(1, 1, 'm', 5, 1, 0.5, undefined, 1),
      n(0, 5, 'a', 0.5),
      p2(0, 3, 'a', 3, 3, 1, undefined, 1.5),
      // Bar 6: C -> A7 — Turnaround setup
      p2(0, 0, 'a', 4, 3, 0.5, 'C', 1.5),
      n(0, 3, 'a', 0.5),
      p2(0, 0, 'a', 3, 2, 1, undefined, 1.5),
      p2(0, 5, 'a', 4, 0, 0.5, 'A7', 1.5),
      n(0, 3, 'a', 0.5),
      p2(1, 2, 'm', 3, 2, 1, undefined, 1.5),
      // Bar 7: D7 -> G7 — Classic 50s walking turnaround
      p2(0, 2, 'a', 3, 0, 0.5, 'D7', 1.5),
      n(1, 3, 'm', 0.5),
      p2(0, 5, 'a', 4, 0, 1, undefined, 1.5),
      p2(0, 3, 'a', 5, 3, 0.5, 'G7', 1.5),
      n(0, 1, 'a', 0.5),
      p2(1, 3, 'm', 3, 0, 1, undefined, 1.5),
      // Bar 8: C6 — Swanky 1950s C6 chord-stinger finale!
      p3([0, 0, 'a', 1], [1, 1, 'm', 1], [4, 3, 'p', 1.5], 1, 'C'),
      n(2, 2, 'i', 0.5),
      n(1, 1, 'm', 0.5),
      p3([0, 3, 'a', 2], [1, 1, 'm', 2], [4, 3, 'p', 2], 2, 'C6'),
    ],
  },

  // =========================================================================
  // CLASSICAL & TRADITIONAL FINGERSTYLE (4 Public-Domain Repertoire Pieces)
  // =========================================================================
  {
    id: 'song-spanish-romance',
    title: 'Spanish Romance (Romanza)',
    composer: 'Anonymous (19th Century)',
    songCategory: 'classical',
    difficulty: 'intermediate',
    bpm: 84,
    timeSignature: '3/4',
    root: 'E',
    scale: 'aeolian',
    tuning: 'standard',
    defaultTone: 'acoustic',
    whyItSounds:
      'The quintessential solo fingerstyle guitar piece. Flowing 3/4 triplets (p+a, m, i) suspend a singing high-e melody over shimmering open B and G pedal strings.',
    steps: [
      // Bar 1: Em (7-7-7)
      p2(0, 7, 'a', 5, 0, 1 / 3, 'Em', 3),
      n(1, 0, 'm', 1 / 3),
      n(2, 0, 'i', 1 / 3),
      n(0, 7, 'a', 1 / 3),
      n(1, 0, 'm', 1 / 3),
      n(2, 0, 'i', 1 / 3),
      n(0, 7, 'a', 1 / 3),
      n(1, 0, 'm', 1 / 3),
      n(2, 0, 'i', 1 / 3),
      // Bar 2: Em (7-5-3)
      p2(0, 7, 'a', 5, 0, 1 / 3, 'Em', 3),
      n(1, 0, 'm', 1 / 3),
      n(2, 0, 'i', 1 / 3),
      n(0, 5, 'a', 1 / 3),
      n(1, 0, 'm', 1 / 3),
      n(2, 0, 'i', 1 / 3),
      n(0, 3, 'a', 1 / 3),
      n(1, 0, 'm', 1 / 3),
      n(2, 0, 'i', 1 / 3),
      // Bar 3: Em (3-2-0)
      p2(0, 3, 'a', 5, 0, 1 / 3, 'Em', 3),
      n(1, 0, 'm', 1 / 3),
      n(2, 0, 'i', 1 / 3),
      n(0, 2, 'a', 1 / 3),
      n(1, 0, 'm', 1 / 3),
      n(2, 0, 'i', 1 / 3),
      n(0, 0, 'a', 1 / 3),
      n(1, 0, 'm', 1 / 3),
      n(2, 0, 'i', 1 / 3),
      // Bar 4: Em (0-3-7 climb)
      p2(0, 0, 'a', 5, 0, 1 / 3, 'Em', 3),
      n(1, 0, 'm', 1 / 3),
      n(2, 0, 'i', 1 / 3),
      n(0, 3, 'a', 1 / 3),
      n(1, 0, 'm', 1 / 3),
      n(2, 0, 'i', 1 / 3),
      n(0, 7, 'a', 1 / 3),
      n(1, 0, 'm', 1 / 3),
      n(2, 0, 'i', 1 / 3),
      // Bar 5: Em (12-12-12 octave peak)
      p2(0, 12, 'a', 5, 0, 1 / 3, 'Em', 3),
      n(1, 0, 'm', 1 / 3),
      n(2, 0, 'i', 1 / 3),
      n(0, 12, 'a', 1 / 3),
      n(1, 0, 'm', 1 / 3),
      n(2, 0, 'i', 1 / 3),
      n(0, 12, 'a', 1 / 3),
      n(1, 0, 'm', 1 / 3),
      n(2, 0, 'i', 1 / 3),
      // Bar 6: Am (12-10-8 barre 5)
      p2(0, 12, 'a', 4, 0, 1 / 3, 'Am', 3),
      n(1, 5, 'm', 1 / 3),
      n(2, 5, 'i', 1 / 3),
      n(0, 10, 'a', 1 / 3),
      n(1, 5, 'm', 1 / 3),
      n(2, 5, 'i', 1 / 3),
      n(0, 8, 'a', 1 / 3),
      n(1, 5, 'm', 1 / 3),
      n(2, 5, 'i', 1 / 3),
      // Bar 7: B7 (8-7-7 barre 7)
      p2(0, 8, 'a', 5, 7, 1 / 3, 'B7', 3),
      n(1, 7, 'm', 1 / 3),
      n(2, 8, 'i', 1 / 3),
      n(0, 7, 'a', 1 / 3),
      n(1, 7, 'm', 1 / 3),
      n(2, 8, 'i', 1 / 3),
      n(0, 7, 'a', 1 / 3),
      n(1, 7, 'm', 1 / 3),
      n(2, 8, 'i', 1 / 3),
      // Bar 8: Em resolution
      p2(0, 7, 'a', 5, 0, 1 / 3, 'Em', 3),
      n(1, 0, 'm', 1 / 3),
      n(2, 0, 'i', 1 / 3),
      n(0, 3, 'a', 1 / 3),
      n(1, 0, 'm', 1 / 3),
      n(2, 0, 'i', 1 / 3),
      p3([0, 0, 'a', 2], [1, 0, 'm', 2], [5, 0, 'p', 2], 1, 'Em'),
    ],
  },

  {
    id: 'song-bach-bourree',
    title: 'Bourrée in E Minor (BWV 996)',
    composer: 'J.S. Bach (~1712)',
    songCategory: 'classical',
    difficulty: 'intermediate',
    bpm: 110,
    timeSignature: '4/4',
    root: 'E',
    scale: 'aeolian',
    tuning: 'standard',
    defaultTone: 'acoustic',
    whyItSounds:
      'Masterpiece of two-voice Baroque counterpoint: an independent walking bass (p) weaves in contrary motion against a dancing treble melody (i/m/a).',
    steps: [
      // Bar 1: Em -> B (opening Baroque theme)
      p2(0, 3, 'a', 3, 2, 1, 'Em', 2),
      n(0, 2, 'm', 0.5),
      n(0, 0, 'a', 0.5),
      p2(1, 4, 'm', 4, 2, 1, 'B', 2),
      n(0, 0, 'a', 0.5),
      n(0, 2, 'm', 0.5),
      // Bar 2: G -> A -> Em/G -> D/F#
      p2(1, 0, 'm', 5, 3, 1, 'G', 1.5),
      p2(1, 2, 'm', 4, 0, 0.5, 'A', 1),
      n(1, 4, 'm', 0.5),
      p2(0, 0, 'a', 5, 3, 1, 'Em/G', 1.5),
      p2(1, 3, 'm', 5, 2, 0.5, 'D/F#', 1),
      n(1, 1, 'm', 0.5),
      // Bar 3: G -> D -> B -> Em
      p2(1, 0, 'm', 5, 3, 1, 'G', 1.5),
      p2(2, 2, 'i', 3, 0, 0.5, 'D', 1),
      n(2, 0, 'i', 0.5),
      p2(3, 4, 'i', 4, 2, 1, 'B', 1.5),
      p2(2, 0, 'i', 5, 0, 0.5, 'Em', 1),
      n(2, 2, 'i', 0.5),
      // Bar 4: B7 -> Em cadence
      p2(1, 0, 'm', 4, 2, 1, 'B7', 1.5),
      p2(3, 4, 'i', 4, 2, 1, undefined, 1.5),
      p2(2, 0, 'i', 5, 0, 1, 'Em', 2),
      n(0, 0, 'a', 0.5),
      n(0, 2, 'm', 0.5),
      // Bar 5: Em -> Am — second phrase climb
      p2(0, 3, 'a', 5, 0, 1, 'Em', 2),
      n(0, 2, 'm', 0.5),
      n(0, 3, 'a', 0.5),
      p2(0, 5, 'a', 4, 0, 1, 'Am', 2),
      n(0, 3, 'm', 0.5),
      n(0, 2, 'a', 0.5),
      // Bar 6: D -> G
      p2(0, 0, 'a', 3, 0, 1, 'D', 2),
      n(1, 3, 'm', 0.5),
      n(0, 0, 'a', 0.5),
      p2(0, 2, 'a', 5, 3, 1, 'G', 2),
      n(0, 3, 'm', 0.5),
      n(0, 5, 'a', 0.5),
      // Bar 7: C -> B7
      p2(0, 3, 'a', 4, 3, 1, 'C', 2),
      n(0, 2, 'm', 0.5),
      n(0, 0, 'a', 0.5),
      p2(1, 4, 'm', 4, 2, 1, 'B7', 2),
      n(0, 2, 'a', 1),
      // Bar 8: Em final Baroque cadence
      p3([0, 0, 'a', 4], [1, 0, 'm', 4], [5, 0, 'p', 4], 4, 'Em'),
    ],
  },

  {
    id: 'song-ode-to-joy',
    title: 'Ode to Joy (Symphony No. 9)',
    composer: 'Ludwig van Beethoven (1824)',
    songCategory: 'classical',
    difficulty: 'beginner',
    bpm: 108,
    timeSignature: '4/4',
    root: 'C',
    scale: 'major',
    tuning: 'standard',
    defaultTone: 'acoustic',
    whyItSounds:
      'Accessible open-position fingerstyle in C Major. Pairs Beethoven’s unmistakable stepwise melody with steady C and G thumb bass roots.',
    steps: [
      // Bar 1: C
      p2(0, 0, 'a', 4, 3, 1, 'C', 2),
      n(0, 0, 'a', 1),
      p2(0, 1, 'a', 2, 0, 1, undefined, 2),
      n(0, 3, 'a', 1),
      // Bar 2: G -> C
      p2(0, 3, 'a', 5, 3, 1, 'G', 2),
      n(0, 1, 'a', 1),
      p2(0, 0, 'a', 4, 3, 1, 'C', 1.5),
      p2(1, 3, 'm', 5, 3, 1, 'G', 1.5),
      // Bar 3: C -> G -> C
      p2(1, 1, 'm', 4, 3, 1, 'C', 2),
      n(1, 1, 'm', 1),
      p2(1, 3, 'm', 5, 3, 1, 'G', 1.5),
      p2(0, 0, 'a', 4, 3, 1, 'C', 1.5),
      // Bar 4: C -> G half cadence
      p2(0, 0, 'a', 4, 3, 1.5, 'C', 2),
      p2(1, 3, 'm', 5, 3, 0.5, 'G', 1),
      p2(1, 3, 'm', 5, 3, 2, undefined, 2),
      // Bar 5: C
      p2(0, 0, 'a', 4, 3, 1, 'C', 2),
      n(0, 0, 'a', 1),
      p2(0, 1, 'a', 2, 0, 1, undefined, 2),
      n(0, 3, 'a', 1),
      // Bar 6: G -> C
      p2(0, 3, 'a', 5, 3, 1, 'G', 2),
      n(0, 1, 'a', 1),
      p2(0, 0, 'a', 4, 3, 1, 'C', 1.5),
      p2(1, 3, 'm', 5, 3, 1, 'G', 1.5),
      // Bar 7: C -> G -> C
      p2(1, 1, 'm', 4, 3, 1, 'C', 2),
      n(1, 1, 'm', 1),
      p2(1, 3, 'm', 5, 3, 1, 'G', 1.5),
      p2(0, 0, 'a', 4, 3, 1, 'C', 1.5),
      // Bar 8: G -> C final cadence
      p2(1, 3, 'm', 5, 3, 1.5, 'G', 2),
      n(1, 1, 'm', 0.5),
      p3([1, 1, 'm', 2], [2, 0, 'i', 2], [4, 3, 'p', 2], 2, 'C'),
    ],
  },

  {
    id: 'song-house-rising-sun',
    title: 'House of the Rising Sun',
    composer: 'Traditional American Folk (19th c.)',
    songCategory: 'classical',
    difficulty: 'beginner',
    bpm: 112,
    timeSignature: '6/8',
    root: 'A',
    scale: 'aeolian',
    tuning: 'standard',
    defaultTone: 'acoustic',
    whyItSounds:
      'Hypnotic 6/8 rolling arpeggio (p-i-m-a-m-i) over the classic Am → C → D → F → Am → C → E7 folk progression. Let every chord ring cleanly across the bar.',
    steps: [
      // Bar 1: Am
      n(4, 0, 'p', 0.5, 'Am', 3),
      n(3, 2, 'p', 0.5, undefined, 2.5),
      n(2, 2, 'i', 0.5, undefined, 2),
      n(1, 1, 'm', 0.5, undefined, 1.5),
      n(2, 2, 'i', 0.5),
      n(3, 2, 'p', 0.5),
      // Bar 2: C
      n(4, 3, 'p', 0.5, 'C', 3),
      n(3, 2, 'p', 0.5, undefined, 2.5),
      n(2, 0, 'i', 0.5, undefined, 2),
      n(1, 1, 'm', 0.5, undefined, 1.5),
      n(2, 0, 'i', 0.5),
      n(3, 2, 'p', 0.5),
      // Bar 3: D
      n(3, 0, 'p', 0.5, 'D', 3),
      n(2, 2, 'i', 0.5, undefined, 2.5),
      n(1, 3, 'm', 0.5, undefined, 2),
      n(0, 2, 'a', 0.5, undefined, 1.5),
      n(1, 3, 'm', 0.5),
      n(2, 2, 'i', 0.5),
      // Bar 4: F
      n(3, 3, 'p', 0.5, 'F', 3),
      n(2, 2, 'i', 0.5, undefined, 2.5),
      n(1, 1, 'm', 0.5, undefined, 2),
      n(0, 1, 'a', 0.5, undefined, 1.5),
      n(1, 1, 'm', 0.5),
      n(2, 2, 'i', 0.5),
      // Bar 5: Am
      n(4, 0, 'p', 0.5, 'Am', 3),
      n(3, 2, 'p', 0.5, undefined, 2.5),
      n(2, 2, 'i', 0.5, undefined, 2),
      n(1, 1, 'm', 0.5, undefined, 1.5),
      n(2, 2, 'i', 0.5),
      n(3, 2, 'p', 0.5),
      // Bar 6: C
      n(4, 3, 'p', 0.5, 'C', 3),
      n(3, 2, 'p', 0.5, undefined, 2.5),
      n(2, 0, 'i', 0.5, undefined, 2),
      n(1, 1, 'm', 0.5, undefined, 1.5),
      n(2, 0, 'i', 0.5),
      n(3, 2, 'p', 0.5),
      // Bar 7: E7
      n(5, 0, 'p', 0.5, 'E7', 3),
      n(4, 2, 'p', 0.5, undefined, 2.5),
      n(2, 1, 'i', 0.5, undefined, 2),
      n(1, 0, 'm', 0.5, undefined, 1.5),
      n(2, 1, 'i', 0.5),
      n(3, 2, 'p', 0.5),
      // Bar 8: Am resolve
      p3([0, 0, 'a', 3], [1, 1, 'm', 3], [4, 0, 'p', 3], 3, 'Am'),
    ],
  },

  {
    id: 'song-fur-elise',
    title: 'Für Elise (WoO 59)',
    composer: 'Ludwig van Beethoven (1810)',
    songCategory: 'classical',
    difficulty: 'intermediate',
    bpm: 132,
    timeSignature: '3/4',
    root: 'A',
    scale: 'aeolian',
    tuning: 'standard',
    defaultTone: 'acoustic',
    whyItSounds:
      'Classic open-position A-minor guitar arrangement: alternates open high e (a) and B-string fret 4 (m) for the iconic E–D#–E motif, rolls open Am/E7 arpeggios, and brightens into the C → G → Am → E7 middle section.',
    steps: [
      // === SECTION A: Iconic Opening Theme (Bars 1–8) ===
      // Bar 1: E-D#-E-D#-E-B (opening motif)
      n(0, 0, 'a', 0.5, 'Am'),
      n(1, 4, 'm', 0.5),
      n(0, 0, 'a', 0.5),
      n(1, 4, 'm', 0.5),
      n(0, 0, 'a', 0.5),
      n(1, 0, 'm', 0.5),
      // Bar 2: D-C-A + Am arpeggio lead-in (C-E-A)
      n(1, 3, 'm', 0.5),
      n(1, 1, 'm', 0.5),
      p2(2, 2, 'i', 4, 0, 0.5, 'Am', 1.5),
      n(4, 3, 'p', 0.5),
      n(3, 2, 'p', 0.5),
      n(2, 2, 'i', 0.5),
      // Bar 3: E7 — B + E-G#-B climb
      p2(1, 0, 'm', 5, 0, 0.5, 'E7', 2),
      n(3, 2, 'p', 0.5),
      n(2, 1, 'i', 0.5),
      n(3, 2, 'p', 0.5),
      n(2, 1, 'i', 0.5),
      n(1, 0, 'm', 0.5),
      // Bar 4: Am — C + turnaround pickup (E-D#)
      p2(1, 1, 'm', 4, 0, 0.5, 'Am', 2),
      n(3, 2, 'p', 0.5),
      n(2, 2, 'i', 0.5),
      n(3, 2, 'p', 0.5),
      n(0, 0, 'a', 0.5),
      n(1, 4, 'm', 0.5),
      // Bar 5: Repeat motif (E-D#-E-B-D-C)
      n(0, 0, 'a', 0.5, 'Am'),
      n(1, 4, 'm', 0.5),
      n(0, 0, 'a', 0.5),
      n(1, 0, 'm', 0.5),
      n(1, 3, 'm', 0.5),
      n(1, 1, 'm', 0.5),
      // Bar 6: Am arpeggio (A + C-E-A)
      p2(2, 2, 'i', 4, 0, 0.5, 'Am', 1.5),
      n(3, 2, 'p', 0.5),
      n(2, 2, 'i', 0.5),
      n(4, 3, 'p', 0.5),
      n(3, 2, 'p', 0.5),
      n(2, 2, 'i', 0.5),
      // Bar 7: E7 — 2nd ending (B + E-C-B)
      p2(1, 0, 'm', 5, 0, 0.5, 'E7', 2),
      n(3, 2, 'p', 0.5),
      n(2, 1, 'i', 0.5),
      n(3, 2, 'p', 0.5),
      n(1, 1, 'm', 0.5),
      n(1, 0, 'm', 0.5),
      // Bar 8: Am resolve + rising B-C-D bridge pickup
      p2(2, 2, 'i', 4, 0, 1.5, 'Am', 2),
      n(1, 0, 'm', 0.5),
      n(1, 1, 'm', 0.5),
      n(1, 3, 'm', 0.5),

      // === SECTION B: Bright C → G → Am → E7 Bridge (Bars 9–12) ===
      // Bar 9: C (E4 ringing + G-F-E)
      st(
        0.5,
        [
          [0, 0, 'a', 1.5],
          [4, 3, 'p', 2.5],
        ],
        'C',
      ),
      n(2, 0, 'i', 0.5),
      n(1, 1, 'm', 0.5),
      n(2, 0, 'i', 0.5),
      n(0, 1, 'a', 0.5),
      n(0, 0, 'a', 0.5),
      // Bar 10: G (D4 ringing + F-E-D)
      st(
        0.5,
        [
          [1, 3, 'm', 1.5],
          [5, 3, 'p', 2.5],
        ],
        'G',
      ),
      n(2, 0, 'i', 0.5),
      n(1, 0, 'm', 0.5),
      n(3, 3, 'p', 0.5),
      n(0, 0, 'a', 0.5),
      n(1, 3, 'm', 0.5),
      // Bar 11: Am (C4 ringing + E-D-C)
      st(
        0.5,
        [
          [1, 1, 'm', 1.5],
          [4, 0, 'p', 2.5],
        ],
        'Am',
      ),
      n(3, 2, 'p', 0.5),
      n(2, 2, 'i', 0.5),
      n(3, 2, 'p', 0.5),
      n(1, 3, 'm', 0.5),
      n(1, 1, 'm', 0.5),
      // Bar 12: E7 turnaround back into main motif (E-D#)
      p2(1, 0, 'm', 5, 0, 1, 'E7', 2.5),
      n(3, 2, 'p', 0.5),
      n(0, 0, 'a', 0.5),
      n(0, 0, 'a', 0.5),
      n(1, 4, 'm', 0.5),

      // === SECTION A RETURN & FINALE (Bars 13–16) ===
      // Bar 13: E-D#-E-B-D-C
      n(0, 0, 'a', 0.5, 'Am'),
      n(1, 4, 'm', 0.5),
      n(0, 0, 'a', 0.5),
      n(1, 0, 'm', 0.5),
      n(1, 3, 'm', 0.5),
      n(1, 1, 'm', 0.5),
      // Bar 14: Am arpeggio (A + C-E-A)
      p2(2, 2, 'i', 4, 0, 0.5, 'Am', 1.5),
      n(3, 2, 'p', 0.5),
      n(2, 2, 'i', 0.5),
      n(4, 3, 'p', 0.5),
      n(3, 2, 'p', 0.5),
      n(2, 2, 'i', 0.5),
      // Bar 15: E7 cadence (B + E-C-B)
      p2(1, 0, 'm', 5, 0, 0.5, 'E7', 2),
      n(3, 2, 'p', 0.5),
      n(2, 1, 'i', 0.5),
      n(3, 2, 'p', 0.5),
      n(1, 1, 'm', 0.5),
      n(1, 0, 'm', 0.5),
      // Bar 16: Final resonant Am chord
      p3([2, 2, 'i', 3], [1, 1, 'm', 3], [4, 0, 'p', 3], 3, 'Am'),
    ],
  },

  // =========================================================================
  // FINGERSTYLE RIGHT-HAND PATTERN DRILLS (4 Essential Workouts)
  // =========================================================================
  {
    id: 'drill-fs-pima',
    title: 'P-I-M-A Open Arpeggio Flow',
    composer: 'Fingerstyle Workout',
    songCategory: 'fingerstyle',
    difficulty: 'beginner',
    bpm: 92,
    timeSignature: '4/4',
    root: 'E',
    scale: 'aeolian',
    tuning: 'standard',
    defaultTone: 'acoustic',
    whyItSounds:
      'Foundation right-hand drill: thumb (p) tracks each chord root (E → C → G → D) while i (G), m (B), and a (e) stay parked on the top three strings.',
    steps: [
      // Bar 1: Em (p-i-m-a-m-i-m-i)
      n(5, 0, 'p', 0.5, 'Em', 4),
      n(2, 0, 'i', 0.5, undefined, 2),
      n(1, 0, 'm', 0.5, undefined, 2),
      n(0, 0, 'a', 0.5, undefined, 2),
      n(1, 0, 'm', 0.5, undefined, 1.5),
      n(2, 0, 'i', 0.5, undefined, 1.5),
      n(1, 0, 'm', 0.5, undefined, 1),
      n(2, 0, 'i', 0.5),
      // Bar 2: C
      n(4, 3, 'p', 0.5, 'C', 4),
      n(2, 0, 'i', 0.5, undefined, 2),
      n(1, 1, 'm', 0.5, undefined, 2),
      n(0, 0, 'a', 0.5, undefined, 2),
      n(1, 1, 'm', 0.5, undefined, 1.5),
      n(2, 0, 'i', 0.5, undefined, 1.5),
      n(1, 1, 'm', 0.5, undefined, 1),
      n(2, 0, 'i', 0.5),
      // Bar 3: G
      n(5, 3, 'p', 0.5, 'G', 4),
      n(2, 0, 'i', 0.5, undefined, 2),
      n(1, 0, 'm', 0.5, undefined, 2),
      n(0, 3, 'a', 0.5, undefined, 2),
      n(1, 0, 'm', 0.5, undefined, 1.5),
      n(2, 0, 'i', 0.5, undefined, 1.5),
      n(1, 0, 'm', 0.5, undefined, 1),
      n(2, 0, 'i', 0.5),
      // Bar 4: D
      n(3, 0, 'p', 0.5, 'D', 4),
      n(2, 2, 'i', 0.5, undefined, 2),
      n(1, 3, 'm', 0.5, undefined, 2),
      n(0, 2, 'a', 0.5, undefined, 2),
      n(1, 3, 'm', 0.5, undefined, 1.5),
      n(2, 2, 'i', 0.5, undefined, 1.5),
      n(1, 3, 'm', 0.5, undefined, 1),
      n(2, 2, 'i', 0.5),
    ],
  },

  {
    id: 'drill-fs-travis',
    title: 'Classic Travis Picking',
    composer: 'Fingerstyle Workout',
    songCategory: 'fingerstyle',
    difficulty: 'intermediate',
    bpm: 96,
    timeSignature: '4/4',
    root: 'C',
    scale: 'major',
    tuning: 'standard',
    defaultTone: 'acoustic',
    whyItSounds:
      'Essential alternating-thumb independence: your thumb (p) pumps steady quarter-note bass (root–5th–root–5th) while i & m weave syncopated offbeat treble notes.',
    steps: [
      // Bar 1: C (thumb alternates A:3 <-> D:2)
      p2(1, 1, 'm', 4, 3, 1, 'C', 1.5),
      n(3, 2, 'p', 0.5, undefined, 1),
      n(2, 0, 'i', 0.5),
      n(4, 3, 'p', 0.5, undefined, 1),
      n(1, 1, 'm', 0.5),
      n(3, 2, 'p', 0.5, undefined, 1),
      n(2, 0, 'i', 0.5),
      // Bar 2: G (thumb alternates E:3 <-> D:0)
      p2(1, 0, 'm', 5, 3, 1, 'G', 1.5),
      n(3, 0, 'p', 0.5, undefined, 1),
      n(2, 0, 'i', 0.5),
      n(5, 3, 'p', 0.5, undefined, 1),
      n(1, 0, 'm', 0.5),
      n(3, 0, 'p', 0.5, undefined, 1),
      n(2, 0, 'i', 0.5),
      // Bar 3: Am (thumb alternates A:0 <-> D:2)
      p2(1, 1, 'm', 4, 0, 1, 'Am', 1.5),
      n(3, 2, 'p', 0.5, undefined, 1),
      n(2, 2, 'i', 0.5),
      n(4, 0, 'p', 0.5, undefined, 1),
      n(1, 1, 'm', 0.5),
      n(3, 2, 'p', 0.5, undefined, 1),
      n(2, 2, 'i', 0.5),
      // Bar 4: G -> C turnaround
      p2(0, 3, 'a', 5, 3, 1, 'G', 1.5),
      n(3, 0, 'p', 0.5, undefined, 1),
      n(2, 0, 'i', 0.5),
      p3([1, 1, 'm', 2], [2, 0, 'i', 2], [4, 3, 'p', 2], 2, 'C'),
    ],
  },

  {
    id: 'drill-fs-pinch-roll',
    title: 'Pinch & Roll Progression',
    composer: 'Fingerstyle Workout',
    songCategory: 'fingerstyle',
    difficulty: 'beginner',
    bpm: 86,
    timeSignature: '4/4',
    root: 'A',
    scale: 'aeolian',
    tuning: 'standard',
    defaultTone: 'acoustic',
    whyItSounds:
      'Builds simultaneous bass+melody pinches (p+a and p+m) followed by flowing inner-string rolls across Am → F → C → G — the core feel of solo chord-melody.',
    steps: [
      // Bar 1: Am
      p2(0, 0, 'a', 4, 0, 1, 'Am', 3),
      n(2, 2, 'i', 0.5),
      n(1, 1, 'm', 0.5),
      p2(1, 1, 'm', 3, 2, 1, undefined, 2),
      n(2, 2, 'i', 0.5),
      n(0, 0, 'a', 0.5),
      // Bar 2: Fmaj7
      p2(0, 0, 'a', 3, 3, 1, 'Fmaj7', 3),
      n(2, 2, 'i', 0.5),
      n(1, 1, 'm', 0.5),
      p2(1, 1, 'm', 3, 3, 1, undefined, 2),
      n(2, 2, 'i', 0.5),
      n(0, 0, 'a', 0.5),
      // Bar 3: C
      p2(0, 0, 'a', 4, 3, 1, 'C', 3),
      n(2, 0, 'i', 0.5),
      n(1, 1, 'm', 0.5),
      p2(1, 1, 'm', 3, 2, 1, undefined, 2),
      n(2, 0, 'i', 0.5),
      n(0, 0, 'a', 0.5),
      // Bar 4: G
      p2(0, 3, 'a', 5, 3, 1, 'G', 3),
      n(2, 0, 'i', 0.5),
      n(1, 0, 'm', 0.5),
      p2(1, 0, 'm', 3, 0, 1, undefined, 2),
      n(2, 0, 'i', 0.5),
      n(0, 3, 'a', 0.5),
    ],
  },

  {
    id: 'drill-fs-waltz',
    title: '3/4 Fingerstyle Waltz',
    composer: 'Fingerstyle Workout',
    songCategory: 'fingerstyle',
    difficulty: 'beginner',
    bpm: 104,
    timeSignature: '3/4',
    root: 'G',
    scale: 'major',
    tuning: 'standard',
    defaultTone: 'acoustic',
    whyItSounds:
      'Classic boom-chick-chick waltz accompaniment: thumb (p) anchors beat 1 while i and m pluck crisp two-note harmony dyads on beats 2 and 3.',
    steps: [
      // Bar 1: G
      n(5, 3, 'p', 1, 'G', 3),
      st(1, [
        [1, 0, 'm'],
        [2, 0, 'i'],
      ]),
      st(1, [
        [1, 0, 'm'],
        [2, 0, 'i'],
      ]),
      // Bar 2: Em
      n(5, 0, 'p', 1, 'Em', 3),
      st(1, [
        [1, 0, 'm'],
        [2, 0, 'i'],
      ]),
      st(1, [
        [1, 0, 'm'],
        [2, 0, 'i'],
      ]),
      // Bar 3: C
      n(4, 3, 'p', 1, 'C', 3),
      st(1, [
        [1, 1, 'm'],
        [2, 0, 'i'],
      ]),
      st(1, [
        [1, 1, 'm'],
        [2, 0, 'i'],
      ]),
      // Bar 4: D7
      n(3, 0, 'p', 1, 'D7', 3),
      st(1, [
        [1, 1, 'm'],
        [2, 2, 'i'],
      ]),
      st(1, [
        [1, 1, 'm'],
        [2, 2, 'i'],
      ]),
    ],
  },
] as const

function resolveSingleNote(
  raw: RawNote,
  displayOpenMidis: readonly number[],
  scaleData: ReturnType<typeof getScaleData>,
  rootChroma: number,
): PolyphonicStepNote {
  const [stringIdx, fret, finger, sustainBeats] = raw
  const midi = displayOpenMidis[stringIdx] + fret
  const chroma = ((midi % 12) + 12) % 12
  const inScale = scaleData.byChroma.get(chroma)
  const semitoneFromRoot = (((chroma - rootChroma) % 12) + 12) % 12

  return {
    stringIdx,
    fret,
    midi,
    note: inScale?.note ?? CHROMATIC_SHARP[chroma],
    interval: inScale?.interval ?? CHROMATIC_INTERVALS[semitoneFromRoot],
    isRoot: inScale?.isRoot ?? semitoneFromRoot === 0,
    isCharacteristic: inScale?.isCharacteristic ?? false,
    finger,
    sustainBeats,
  }
}

export function resolveSongExercise(def: SongDef): ResolvedExercise {
  const tuningDef = getTuningDef(def.tuning)
  const displayOpenMidis = tuningDef.midiLowToHigh.slice().reverse()
  const scaleData = getScaleData(def.root, def.scale)
  let rootChroma = 0
  for (const [c, info] of scaleData.byChroma.entries()) {
    if (info.isRoot) {
      rootChroma = c
      break
    }
  }

  const steps: ResolvedExerciseStep[] = def.steps.map((rawStep, idx) => {
    const resolvedNotes = rawStep.notes.map((rn) =>
      resolveSingleNote(rn, displayOpenMidis, scaleData, rootChroma),
    )
    const primary = resolvedNotes[0]
    const extraNotes =
      resolvedNotes.length > 1 ? resolvedNotes.slice(1) : undefined

    return {
      index: idx,
      stringIdx: primary.stringIdx,
      fret: primary.fret,
      midi: primary.midi,
      note: primary.note,
      interval: primary.interval,
      isRoot: primary.isRoot,
      isCharacteristic: primary.isCharacteristic,
      durationBeats: rawStep.beats,
      technique: rawStep.tech ?? 'pick',
      finger: primary.finger,
      sustainBeats: primary.sustainBeats,
      chordLabel: rawStep.chord,
      extraNotes,
    }
  })

  return {
    id: def.id,
    title: def.title,
    kind: 'song',
    songCategory: def.songCategory,
    composer: def.composer,
    timeSignature: def.timeSignature,
    polyphonic: true,
    defaultTone: def.defaultTone,
    difficulty: def.difficulty,
    bpm: def.bpm,
    feel: def.feel ?? 'straight',
    root: def.root,
    scale: def.scale,
    tuning: def.tuning,
    whyItSounds: def.whyItSounds,
    steps,
  }
}

export const RESOLVED_SONGS: readonly ResolvedExercise[] =
  SONGBOOK_DEFS.map(resolveSongExercise)

export function getSongsForCategory(
  category: SongCategoryId,
): readonly ResolvedExercise[] {
  return RESOLVED_SONGS.filter((s) => s.songCategory === category)
}

export function getSongById(id: string): ResolvedExercise | undefined {
  return RESOLVED_SONGS.find((s) => s.id === id)
}

export function getBeatsPerMeasure(timeSignature?: TimeSignatureId): number {
  if (timeSignature === '3/4' || timeSignature === '6/8') return 3
  return 4
}
