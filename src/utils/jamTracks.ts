// src/utils/jamTracks.ts
//
// Virtual Drummer Jam Track Engine + 7 Multi-Section Genre Song Arrangements.
// Plays full songs (Intro -> Verse -> Pre-Chorus -> Chorus -> Breakdown/Solo -> Outro)
// with slow-building intros, A/B bar variations, authentic transition drum fills,
// 5-4-3-2-1 visual & audible stick count-in, and optional key/scale-locked bass pulse.

import {
  drumEngine,
  type BassStyle,
  type DrumHit,
  type DrumVoice,
} from './drums'
import type { GenreId } from './genres'
import type { KeyName } from './keys'
import { getScaleData, type TuningId } from './music'
import type { ScaleKey } from './scales'

export type JamSectionRole =
  'intro' | 'verse' | 'prechorus' | 'chorus' | 'breakdown' | 'solo' | 'outro'

export type BarGrid = ReadonlyArray<readonly DrumHit[]>

export type JamSectionDef = {
  id: string
  name: string
  shortName: string
  role: JamSectionRole
  bars: number
  /** Short guitarist cue displayed in the teleprompter */
  cue: string
  /** Optional explicit per-bar patterns for gradual builds (e.g. slow-building Intro) */
  buildBars?: readonly BarGrid[]
  /** Primary groove bar */
  grooveA: BarGrid
  /** Alternate bar variation for musical breathing */
  grooveB?: BarGrid
  /** Optional mid-section turnaround bar (bar 4 of an 8-bar section) */
  midFill?: BarGrid
  /** Transition drum fill played on the final bar before changing sections */
  transitionFill: BarGrid
  /** Impact cymbal automatically layered on Bar 1 beat 1 when entering this section */
  entryAccent?: DrumVoice | null
  /** 0-indexed scale degrees per bar for the optional key-locked bass pulse */
  chordDegrees: readonly number[]
  /** 16-step (or 12-step for swing) bass rhythm string: X/x=root, 5=fifth, o=octave */
  bassPattern: string
}

export type JamSongDef = {
  genreId: GenreId
  title: string
  defaultBpm: number
  minBpm: number
  maxBpm: number
  feel: 'straight' | 'swing'
  stepsPerBar: 16 | 12
  bassStyle: BassStyle
  sections: readonly JamSectionDef[]
}

export type JamPlaybackStatus = 'idle' | 'countdown' | 'playing' | 'paused'

export type JamPlaybackSnapshot = {
  status: JamPlaybackStatus
  countdownNumber: number | null
  genreId: GenreId
  bpm: number
  sectionIndex: number
  sectionId: string
  sectionName: string
  sectionRole: JamSectionRole
  sectionCue: string
  barInSection: number
  totalBarsInSection: number
  beatInBar: number
  barsRemainingInSection: number
  isFillBar: boolean
  nextSectionIndex: number | null
  nextSectionName: string | null
  nextSectionRole: JamSectionRole | null
  queuedSectionIndex: number | null
  currentBassNote: string | null
  currentBassInterval: string | null
  loopSection: boolean
  loopSong: boolean
  bassEnabled: boolean
}

export type JamHarmonyConfig = {
  root: KeyName
  scale: ScaleKey
  tuning: TuningId
}

// ---------- Compact, Auditable Drum Bar Builder ----------

type TrackSpec = Partial<Record<DrumVoice, string>>

const VELOCITY_MAP: Readonly<Record<string, number>> = {
  X: 1.0,
  x: 0.82,
  o: 0.6,
  g: 0.32,
}

function buildBar(steps: 16 | 12, tracks: TrackSpec): BarGrid {
  const grid: DrumHit[][] = Array.from({ length: steps }, () => [])
  for (const [voiceKey, pattern] of Object.entries(tracks)) {
    if (!pattern) continue
    const voice = voiceKey as DrumVoice
    const clean = pattern.replace(/\s+/g, '')
    for (let i = 0; i < steps && i < clean.length; i++) {
      const ch = clean[i]
      const vel = VELOCITY_MAP[ch]
      if (vel !== undefined) {
        grid[i].push({ voice, velocity: vel })
      }
    }
  }
  return grid
}

const bar16 = (tracks: TrackSpec): BarGrid => buildBar(16, tracks)
const bar12 = (tracks: TrackSpec): BarGrid => buildBar(12, tracks)

// ---------- Bass Note Resolution (Locked to Current Key & Scale) ----------

export type ResolvedBassPitch = {
  midi: number
  fifthMidi: number
  octaveMidi: number
  noteName: string
  intervalLabel: string
}

export function resolveBassPitchForDegree(
  root: KeyName,
  scale: ScaleKey,
  tuning: TuningId,
  degreeIndex: number,
): ResolvedBassPitch {
  const scaleData = getScaleData(root, scale)
  const count = Math.max(1, scaleData.chromas.length)
  const safeIdx = ((degreeIndex % count) + count) % count
  const targetChroma = scaleData.chromas[safeIdx] ?? 0
  const noteName = scaleData.notes[safeIdx] ?? root
  const intervalLabel = scaleData.intervals[safeIdx] ?? 'R'

  // Anchor bass warmly in E1..D#2 (MIDI 28..39 -> lifted to 33..45 for laptop/studio speakers)
  // Drop D allows reaching low D2 (MIDI 38); standard anchors comfortably in E2..Eb3 (36..47)
  const floorMidi = tuning === 'drop_d' ? 38 : 40
  let midi = 36 + targetChroma
  while (midi < floorMidi - 4) midi += 12
  while (midi > floorMidi + 11) midi -= 12

  return {
    midi,
    fifthMidi: midi + 7,
    octaveMidi: midi + 12,
    noteName,
    intervalLabel,
  }
}

// ---------- 7 Genre Multi-Section Song Arrangements ----------

const METALCORE_SONG: JamSongDef = {
  genreId: 'metalcore',
  title: 'Metalcore Jam',
  defaultBpm: 130,
  minBpm: 80,
  maxBpm: 200,
  feel: 'straight',
  stepsPerBar: 16,
  bassStyle: 'pick_metal',
  sections: [
    {
      id: 'mc-intro',
      name: 'Intro',
      shortName: 'Intro',
      role: 'intro',
      bars: 4,
      cue: 'Slow build · pedal low root & swell in',
      entryAccent: null,
      buildBars: [
        bar16({
          hihat_closed: 'o...o...o...o...',
          kick: 'X...............',
        }),
        bar16({
          hihat_closed: 'o.o.o.o.o.o.o.o.',
          kick: 'X.......x.......',
          snare: '............g...',
        }),
        bar16({
          hihat_open: 'o.o.o.o.o.o.o.o.',
          kick: 'X.xX....X.xX....',
          snare: '....o.......X...',
        }),
      ],
      grooveA: bar16({
        hihat_open: 'o.o.o.o.o.o.o.o.',
        kick: 'X.xX....X.xX....',
        snare: '....o.......X...',
      }),
      transitionFill: bar16({
        hihat_open: 'o.o.o.o.........',
        kick: 'X.xX..xX....X..X',
        snare: '....X...x.x.....',
        tom_hi: '..........xx....',
        tom_mid: '............xx..',
        tom_lo: '..............xX',
      }),
      chordDegrees: [0, 0, 0, 0],
      bassPattern: 'X.......x.......',
    },
    {
      id: 'mc-verse',
      name: 'Verse',
      shortName: 'Verse',
      role: 'verse',
      bars: 8,
      cue: 'Tight palm-mute gallop · double-kick pocket',
      entryAccent: 'crash',
      grooveA: bar16({
        hihat_open: 'o.o.o.o.o.o.o.o.',
        snare: '....X.......X...',
        kick: 'X.xX..xXXx..x.xX',
      }),
      grooveB: bar16({
        hihat_open: 'o.o.o.o.o.o.o.o.',
        snare: '....X.......X..g',
        kick: 'X.xX..xXX.xX..x.',
      }),
      midFill: bar16({
        hihat_open: 'o.o.o.o.o.o.....',
        snare: '....X.......X.x.',
        kick: 'X.xX..xXX.xX...X',
        tom_lo: '..............x.',
      }),
      transitionFill: bar16({
        hihat_open: 'o.o.o.o.........',
        snare: '....X...x.x.X...',
        kick: 'X.xX..xX.....x.X',
        tom_hi: '.........x......',
        tom_mid: '.............xx.',
        tom_lo: '...............X',
      }),
      chordDegrees: [0, 0, 5, 6, 0, 0, 5, 6],
      bassPattern: 'X.xx..xxX.xx..xx',
    },
    {
      id: 'mc-pre',
      name: 'Pre-Chorus',
      shortName: 'Pre',
      role: 'prechorus',
      bars: 4,
      cue: 'Ride bell tension climb · lift into chorus',
      entryAccent: 'crash',
      grooveA: bar16({
        ride_bell: 'X.x.X.x.X.x.X.x.',
        snare: '....X.......X...',
        kick: 'X..x..X.X..x..X.',
      }),
      grooveB: bar16({
        ride_bell: 'X.x.X.x.X.x.X.x.',
        snare: '....X.......X..x',
        kick: 'X..x..X.X.xX..X.',
      }),
      transitionFill: bar16({
        ride_bell: 'X.x.X.x.........',
        snare: '....X...x.x.xXxX',
        kick: 'X..x..X.X...X.X.',
        crash: '........o...X...',
      }),
      chordDegrees: [5, 5, 6, 6],
      bassPattern: 'X..x..x.X..x..x.',
    },
    {
      id: 'mc-chorus',
      name: 'Chorus',
      shortName: 'Chorus',
      role: 'chorus',
      bars: 8,
      cue: 'Wide soaring chords & melodies · big crash wash',
      entryAccent: 'crash',
      grooveA: bar16({
        crash: 'o...o...o...o...',
        snare: '....X.......X...',
        kick: 'X.xX..xXX.xX..xX',
      }),
      grooveB: bar16({
        crash: 'o...o...o...o...',
        hihat_open: '..o...o...o...o.',
        snare: '....X.......X...',
        kick: 'X.xX..xXXx..x.xX',
      }),
      midFill: bar16({
        crash: 'o...o...o.......',
        snare: '....X.......X.x.',
        kick: 'X.xX..xXX.xX....',
        tom_hi: '.............x..',
        tom_lo: '..............xX',
      }),
      transitionFill: bar16({
        crash: 'X...o...........',
        snare: '....X...X...X...',
        kick: 'X.xX..xX..xX..xX',
        tom_hi: '.........xx.....',
        tom_mid: '...........x....',
        tom_lo: '.............xXX',
      }),
      chordDegrees: [0, 5, 2, 6, 0, 5, 2, 6],
      bassPattern: 'X.x.x.x.X.x.x.x.',
    },
    {
      id: 'mc-breakdown',
      name: 'Breakdown',
      shortName: 'Brkdn',
      role: 'breakdown',
      bars: 4,
      cue: 'HALF-TIME DROP · heavy chugs on the china!',
      entryAccent: 'china',
      grooveA: bar16({
        china: 'X...x...X...x...',
        snare: '........X.......',
        kick: 'X.xX..X...xX..x.',
      }),
      grooveB: bar16({
        china: 'X...x...X...x...',
        snare: '........X.......',
        kick: 'X..XX.X...x.XX..',
      }),
      transitionFill: bar16({
        china: 'X...x...X.......',
        snare: '........X.xx....',
        kick: 'X.xX..X.......XX',
        tom_hi: '............x...',
        tom_mid: '.............x..',
        tom_lo: '..............xx',
      }),
      chordDegrees: [0, 0, 0, 5],
      bassPattern: 'X.xX..X...xX..x.',
    },
    {
      id: 'mc-solo',
      name: 'Chorus / Solo',
      shortName: 'Solo',
      role: 'solo',
      bars: 8,
      cue: 'Full-throttle shred chorus · rip up the neck',
      entryAccent: 'crash',
      grooveA: bar16({
        crash: 'o...o...o...o...',
        ride_bell: '..x...x...x...x.',
        snare: '....X.......X...',
        kick: 'XxXXx.xXXxXXx.xX',
      }),
      grooveB: bar16({
        crash: 'o...o...o...o...',
        snare: '....X.......X..g',
        kick: 'X.xX..xXX.xX.xxX',
      }),
      midFill: bar16({
        crash: 'o...o...o.......',
        snare: '....X.....x.X...',
        kick: 'X.xX..xXX.....xX',
        tom_hi: '............x...',
        tom_lo: '.............xx.',
      }),
      transitionFill: bar16({
        crash: 'X...o...........',
        snare: '....X...x.x.x.x.',
        kick: 'X.xX..xX........',
        tom_hi: '.........x......',
        tom_mid: '...........x....',
        tom_lo: '.............xXX',
      }),
      chordDegrees: [0, 5, 2, 6, 0, 5, 3, 6],
      bassPattern: 'X.x.x.x.X.x.5.x.',
    },
    {
      id: 'mc-outro',
      name: 'Outro',
      shortName: 'Outro',
      role: 'outro',
      bars: 4,
      cue: 'Heavy half-time ring-out · big final crash',
      entryAccent: 'china',
      grooveA: bar16({
        china: 'X...o...X...o...',
        snare: '........X.......',
        kick: 'X..x..X...x.....',
      }),
      grooveB: bar16({
        china: 'X...o...X...o...',
        snare: '........X.......',
        kick: 'X.x...X...x..x..',
      }),
      transitionFill: bar16({
        china: 'X...o...........',
        snare: '........X...x...',
        kick: 'X..x..X.......X.',
        tom_hi: '..........x.....',
        tom_mid: '...........x....',
        tom_lo: '.............xX.',
      }),
      chordDegrees: [0, 5, 6, 0],
      bassPattern: 'X.......x.......',
    },
  ],
}

const CLASSIC_ROCK_SONG: JamSongDef = {
  genreId: 'classic_rock',
  title: 'Classic Rock Jam',
  defaultBpm: 114,
  minBpm: 72,
  maxBpm: 176,
  feel: 'straight',
  stepsPerBar: 16,
  bassStyle: 'finger_rock',
  sections: [
    {
      id: 'cr-intro',
      name: 'Intro',
      shortName: 'Intro',
      role: 'intro',
      bars: 4,
      cue: 'Easy rock swagger · let the beat build in',
      entryAccent: null,
      buildBars: [
        bar16({
          hihat_closed: 'x...o...x...o...',
          kick: 'X...............',
        }),
        bar16({
          hihat_closed: 'x.o.x.o.x.o.x.o.',
          kick: 'X.......x.......',
        }),
        bar16({
          hihat_closed: 'x.o.x.o.x.o.x.o.',
          kick: 'X.....x.X.x.....',
          snare: '....o.......X...',
        }),
      ],
      grooveA: bar16({
        hihat_closed: 'x.o.x.o.x.o.x.o.',
        kick: 'X.....x.X.x.....',
        snare: '....X.......X...',
      }),
      transitionFill: bar16({
        hihat_closed: 'x.o.x.o.........',
        kick: 'X.....x.X.......',
        snare: '....X...x.x.x...',
        tom_hi: '............x...',
        tom_mid: '.............x..',
        tom_lo: '..............xX',
      }),
      chordDegrees: [0, 0, 6, 0],
      bassPattern: 'X.......x...5...',
    },
    {
      id: 'cr-verse',
      name: 'Verse',
      shortName: 'Verse',
      role: 'verse',
      bars: 8,
      cue: 'Driving Mixolydian pocket · riff around b7',
      entryAccent: 'crash',
      grooveA: bar16({
        hihat_closed: 'x.o.x.o.x.o.x.o.',
        snare: '....X.......X...',
        kick: 'X.....x.X.x.....',
      }),
      grooveB: bar16({
        hihat_closed: 'x.o.x.o.x.o.x...',
        hihat_open: '..............o.',
        snare: '....X.......X...',
        kick: 'X.....x.X.x...x.',
      }),
      midFill: bar16({
        hihat_closed: 'x.o.x.o.x.o.....',
        snare: '....X.......X.x.',
        kick: 'X.....x.X.x.....',
        tom_lo: '...............x',
      }),
      transitionFill: bar16({
        hihat_closed: 'x.o.x.o.........',
        snare: '....X...x..xX...',
        kick: 'X.....x.X.....x.',
        tom_hi: '...........x....',
        tom_mid: '.............x..',
        tom_lo: '..............xX',
      }),
      chordDegrees: [0, 0, 6, 3, 0, 0, 6, 4],
      bassPattern: 'X.x.x.x.X.x.5.x.',
    },
    {
      id: 'cr-pre',
      name: 'Pre-Chorus',
      shortName: 'Pre',
      role: 'prechorus',
      bars: 4,
      cue: 'Quarter-note lift · build tension to chorus',
      entryAccent: 'crash',
      grooveA: bar16({
        hihat_open: 'o...o...o...o...',
        snare: '....X.......X...',
        kick: 'X.x...x.X.x...x.',
      }),
      transitionFill: bar16({
        hihat_open: 'o...o...........',
        snare: '....X...x.x.X.xX',
        kick: 'X.x...x.X...X...',
      }),
      chordDegrees: [3, 3, 4, 4],
      bassPattern: 'X.x.x.x.X.x.x.x.',
    },
    {
      id: 'cr-chorus',
      name: 'Chorus',
      shortName: 'Chorus',
      role: 'chorus',
      bars: 8,
      cue: 'Big open-hat anthem · bold power chords & hooks',
      entryAccent: 'crash',
      grooveA: bar16({
        hihat_open: 'o.o.o.o.o.o.o.o.',
        snare: '....X.......X...',
        kick: 'X.....x.X.x...x.',
      }),
      grooveB: bar16({
        hihat_open: 'o.o.o.o.o.o.o.o.',
        snare: '....X.......X..g',
        kick: 'X..x..x.X.x.....',
      }),
      midFill: bar16({
        hihat_open: 'o.o.o.o.o.o.....',
        snare: '....X.......X.x.',
        kick: 'X.....x.X.x.....',
        tom_mid: '..............x.',
        tom_lo: '...............X',
      }),
      transitionFill: bar16({
        hihat_open: 'o.o.o.o.........',
        snare: '....X...x.x.....',
        kick: 'X.....x.X.....X.',
        tom_hi: '..........xx....',
        tom_mid: '............xx..',
        tom_lo: '..............xX',
      }),
      chordDegrees: [0, 3, 6, 4, 0, 3, 6, 4],
      bassPattern: 'X.x.x.x.X.x.5.x.',
    },
    {
      id: 'cr-solo',
      name: 'Guitar Solo',
      shortName: 'Solo',
      role: 'solo',
      bars: 8,
      cue: 'Ride cymbal groove · open space for bends & licks',
      entryAccent: 'crash',
      grooveA: bar16({
        ride: 'x.o.x.o.x.o.x.o.',
        snare: '....X.......X...',
        kick: 'X.....x.X.x...x.',
      }),
      grooveB: bar16({
        ride: 'x.o.x.o.x.o.x.o.',
        ride_bell: '....o.......o...',
        snare: '....X.......X...',
        kick: 'X..x..x.X.x.....',
      }),
      midFill: bar16({
        ride: 'x.o.x.o.x.o.....',
        snare: '....X.......x.x.',
        kick: 'X.....x.X.x.....',
        tom_lo: '...............X',
      }),
      transitionFill: bar16({
        ride: 'x.o.x.o.........',
        snare: '....X...x.x.X...',
        kick: 'X.....x.X.....X.',
        tom_hi: '...........x....',
        tom_mid: '.............x..',
        tom_lo: '..............xX',
      }),
      chordDegrees: [0, 6, 3, 0, 0, 6, 3, 4],
      bassPattern: 'X.x.x.x.X.x.5.x.',
    },
    {
      id: 'cr-outro',
      name: 'Outro',
      shortName: 'Outro',
      role: 'outro',
      bars: 4,
      cue: 'Big classic rock turnaround & crash finish',
      entryAccent: 'crash',
      grooveA: bar16({
        crash: 'o...o...o...o...',
        snare: '....X.......X...',
        kick: 'X.....x.X.x.....',
      }),
      transitionFill: bar16({
        crash: 'o...o...........',
        snare: '....X...x.x.....',
        kick: 'X.....x.X.....X.',
        tom_hi: '..........x.....',
        tom_mid: '............x...',
        tom_lo: '..............xX',
      }),
      chordDegrees: [6, 3, 4, 0],
      bassPattern: 'X.x.x.x.X...5...',
    },
  ],
}

const ROCK_80S_SONG: JamSongDef = {
  genreId: 'rock_80s',
  title: '80s Arena Rock Jam',
  defaultBpm: 126,
  minBpm: 84,
  maxBpm: 184,
  feel: 'straight',
  stepsPerBar: 16,
  bassStyle: 'pick_metal',
  sections: [
    {
      id: 'r80-intro',
      name: 'Intro',
      shortName: 'Intro',
      role: 'intro',
      bars: 4,
      cue: 'Stadium floor-tom rumble · build the swell',
      entryAccent: null,
      buildBars: [
        bar16({
          tom_lo: 'x...o...x...o...',
          kick: 'X...............',
        }),
        bar16({
          tom_lo: 'x.o.x.o.x.o.x.o.',
          kick: 'X.......X.......',
        }),
        bar16({
          hihat_closed: 'x.o.x.o.x.o.x.o.',
          tom_lo: 'X...X...X...X...',
          kick: 'X..x..x.X..x..x.',
          snare: '....o.......X...',
        }),
      ],
      grooveA: bar16({
        hihat_closed: 'x.o.x.o.x.o.x.o.',
        kick: 'X..x..x.X.x...x.',
        snare: '....X.......X...',
      }),
      transitionFill: bar16({
        hihat_closed: 'x.o.x.o.........',
        snare: '....X...X.......',
        kick: 'X..x..x.X.....X.',
        tom_hi: '..........xx....',
        tom_mid: '............xx..',
        tom_lo: '..............xX',
      }),
      chordDegrees: [0, 0, 1, 0],
      bassPattern: 'X.x.x.x.X.x.x.x.',
    },
    {
      id: 'r80-verse',
      name: 'Verse',
      shortName: 'Verse',
      role: 'verse',
      bars: 8,
      cue: 'Bright Lydian #4 lift · tight 8th-note pulse',
      entryAccent: 'crash',
      grooveA: bar16({
        hihat_closed: 'x.o.x.o.x.o.x.o.',
        snare: '....X.......X...',
        kick: 'X..x...xX.x....x',
      }),
      grooveB: bar16({
        hihat_closed: 'x.o.x.o.x.o.x...',
        hihat_open: '..............o.',
        snare: '....X.......X...',
        kick: 'X..x...xX.x...x.',
      }),
      midFill: bar16({
        hihat_closed: 'x.o.x.o.x.o.....',
        snare: '....X.......X.x.',
        kick: 'X..x...xX.x.....',
        tom_lo: '...............X',
      }),
      transitionFill: bar16({
        hihat_closed: 'x.o.x.o.........',
        snare: '....X...x.x.X...',
        kick: 'X..x...xX.....x.',
        tom_hi: '...........x....',
        tom_mid: '.............xx.',
        tom_lo: '...............X',
      }),
      chordDegrees: [0, 0, 1, 1, 0, 0, 1, 4],
      bassPattern: 'X.x.x.x.X.x.x.x.',
    },
    {
      id: 'r80-pre',
      name: 'Pre-Chorus',
      shortName: 'Pre',
      role: 'prechorus',
      bars: 4,
      cue: 'Climbing arena toms · big lift to chorus',
      entryAccent: 'crash',
      grooveA: bar16({
        ride_bell: 'x.o.x.o.x.o.x.o.',
        snare: '....X.......X...',
        kick: 'X.x...x.X.x...x.',
      }),
      transitionFill: bar16({
        ride_bell: 'x.o.x.o.........',
        snare: '....X...X.x.X.xX',
        kick: 'X.x...x.X...X...',
      }),
      chordDegrees: [5, 5, 1, 4],
      bassPattern: 'X.x.x.x.X.x.5.x.',
    },
    {
      id: 'r80-chorus',
      name: 'Chorus',
      shortName: 'Chorus',
      role: 'chorus',
      bars: 8,
      cue: 'Heroic stadium chorus · soaring bends & wide voicings',
      entryAccent: 'crash',
      grooveA: bar16({
        crash: 'o...o...o...o...',
        hihat_open: '..o...o...o...o.',
        snare: '....X.......X...',
        kick: 'X..x...xX.x...x.',
      }),
      grooveB: bar16({
        crash: 'o...o...o...o...',
        hihat_open: '..o...o...o...o.',
        snare: '....X.......X..g',
        kick: 'X.x...x.X.x..x..',
      }),
      midFill: bar16({
        crash: 'o...o...o.......',
        snare: '....X.......X...',
        kick: 'X..x...xX.x.....',
        tom_hi: '.............x..',
        tom_mid: '..............x.',
        tom_lo: '...............X',
      }),
      transitionFill: bar16({
        crash: 'X...o...........',
        snare: '....X...x.x.x...',
        kick: 'X..x...xX.....X.',
        tom_hi: '...........x....',
        tom_mid: '............xx..',
        tom_lo: '..............xX',
      }),
      chordDegrees: [0, 4, 5, 1, 0, 4, 5, 1],
      bassPattern: 'X.x.x.x.X.x.x.x.',
    },
    {
      id: 'r80-solo',
      name: 'Shred Solo',
      shortName: 'Solo',
      role: 'solo',
      bars: 8,
      cue: 'High-energy shred pocket · let those Lydian runs fly',
      entryAccent: 'crash',
      grooveA: bar16({
        ride_bell: 'x.x.x.x.x.x.x.x.',
        snare: '....X.......X...',
        kick: 'X.xX..x.X.xX..x.',
      }),
      grooveB: bar16({
        ride_bell: 'x.x.x.x.x.x.x.x.',
        snare: '....X.......X..x',
        kick: 'X.xX..x.X.x...x.',
      }),
      midFill: bar16({
        ride_bell: 'x.x.x.x.x.x.....',
        snare: '....X.......X.x.',
        kick: 'X.xX..x.X.x.....',
        tom_lo: '...............X',
      }),
      transitionFill: bar16({
        ride_bell: 'x.x.x.x.........',
        snare: '....X...x.x.....',
        kick: 'X.xX..x.X.....XX',
        tom_hi: '..........xx....',
        tom_mid: '............xx..',
        tom_lo: '..............xX',
      }),
      chordDegrees: [0, 1, 5, 4, 0, 1, 5, 4],
      bassPattern: 'X.x.x.x.X.x.o.x.',
    },
    {
      id: 'r80-outro',
      name: 'Outro',
      shortName: 'Outro',
      role: 'outro',
      bars: 4,
      cue: 'Big arena finale · hold the glowing root & #4',
      entryAccent: 'crash',
      grooveA: bar16({
        crash: 'o...o...o...o...',
        snare: '....X.......X...',
        kick: 'X..x...xX.x.....',
      }),
      transitionFill: bar16({
        crash: 'X...o...........',
        snare: '....X...x.x.....',
        kick: 'X..x...xX.....X.',
        tom_hi: '..........x.....',
        tom_mid: '............x...',
        tom_lo: '..............xX',
      }),
      chordDegrees: [1, 4, 1, 0],
      bassPattern: 'X.x.x.x.X.......',
    },
  ],
}

const FUNK_SONG: JamSongDef = {
  genreId: 'funk',
  title: 'Funk Pocket Jam',
  defaultBpm: 104,
  minBpm: 72,
  maxBpm: 144,
  feel: 'straight',
  stepsPerBar: 16,
  bassStyle: 'funk_slap',
  sections: [
    {
      id: 'fk-intro',
      name: 'Intro',
      shortName: 'Intro',
      role: 'intro',
      bars: 4,
      cue: 'Crisp 16th hi-hat pocket · scratch & ease in',
      entryAccent: null,
      buildBars: [
        bar16({
          hihat_closed: 'x.g.o.g.x.g.o.g.',
          kick: 'X...............',
        }),
        bar16({
          hihat_closed: 'xgogxgogxgogxgog',
          kick: 'X.........x.....',
        }),
        bar16({
          hihat_closed: 'xgogxgogxgogxgo.',
          hihat_open: '...............o',
          kick: 'X.........x....x',
          snare: '....o..g.g..X...',
        }),
      ],
      grooveA: bar16({
        hihat_closed: 'xgogxgogxgogxgo.',
        hihat_open: '...............o',
        kick: 'X.........x....x',
        snare: '....X..g.g..X...',
      }),
      transitionFill: bar16({
        hihat_closed: 'xgogxgog........',
        snare: '....X..g.gx.X.x.',
        kick: 'X.........x....x',
        tom_hi: '.............x..',
        tom_lo: '...............x',
      }),
      chordDegrees: [0, 0, 0, 3],
      bassPattern: 'X.....o...x..5..',
    },
    {
      id: 'fk-verse',
      name: 'Verse Groove',
      shortName: 'Verse',
      role: 'verse',
      bars: 8,
      cue: 'Tight 16th pocket · Dorian 6th chord stabs',
      entryAccent: 'crash',
      grooveA: bar16({
        hihat_closed: 'xgogxgogxgogxg.g',
        hihat_open: '..............o.',
        snare: '....X..g.g..X...',
        kick: 'X.........x....x',
      }),
      grooveB: bar16({
        hihat_closed: 'xgogxgogxgogxg.g',
        hihat_open: '..............o.',
        snare: '....X..g.g..X..g',
        kick: 'X..x......x.....',
      }),
      midFill: bar16({
        hihat_closed: 'xgogxgogxgo.....',
        snare: '....X..g.g..X.xx',
        kick: 'X.........x.....',
      }),
      transitionFill: bar16({
        hihat_closed: 'xgogxgog........',
        snare: '....X..g.gx.X.x.',
        kick: 'X.........x....X',
        tom_hi: '.............x..',
        tom_mid: '..............x.',
      }),
      chordDegrees: [0, 3, 0, 3, 0, 3, 0, 3],
      bassPattern: 'X..x..o...x..5.x',
    },
    {
      id: 'fk-pre',
      name: 'Pre-Chorus',
      shortName: 'Pre',
      role: 'prechorus',
      bars: 4,
      cue: 'Syncopated pushes · build energy on the upbeat',
      entryAccent: 'crash',
      grooveA: bar16({
        hihat_closed: 'xgo.xgo.xgo.xgo.',
        hihat_open: '...o...o...o...o',
        snare: '....X..g....X..g',
        kick: 'X..x..x...x...x.',
      }),
      transitionFill: bar16({
        hihat_closed: 'xgo.xgo.........',
        snare: '....X...x.xxX.xX',
        kick: 'X..x..x.X.......',
      }),
      chordDegrees: [5, 5, 6, 4],
      bassPattern: 'X..x..x...o..5..',
    },
    {
      id: 'fk-chorus',
      name: 'Chorus',
      shortName: 'Chorus',
      role: 'chorus',
      bars: 8,
      cue: 'Bouncy ride-bell funk · big syncopated leads',
      entryAccent: 'crash',
      grooveA: bar16({
        ride_bell: 'x.o.x.o.x.o.x.o.',
        hihat_pedal: '....o.......o...',
        snare: '....X..g.g..X...',
        kick: 'X..x......x.x..x',
      }),
      grooveB: bar16({
        ride_bell: 'x.o.x.o.x.o.x.o.',
        hihat_pedal: '....o.......o...',
        snare: '....X..g.g..X..g',
        kick: 'X.....x...x....x',
      }),
      midFill: bar16({
        ride_bell: 'x.o.x.o.x.o.....',
        snare: '....X..g.g..X.xx',
        kick: 'X..x......x.....',
      }),
      transitionFill: bar16({
        ride_bell: 'x.o.x.o.........',
        snare: '....X..gx.x.X...',
        kick: 'X..x......x...x.',
        tom_hi: '.............x..',
        tom_mid: '..............x.',
        tom_lo: '...............X',
      }),
      chordDegrees: [0, 3, 6, 3, 0, 3, 5, 4],
      bassPattern: 'X..x..o...x.5..x',
    },
    {
      id: 'fk-breakdown',
      name: 'Breakdown Vamp',
      shortName: 'Vamp',
      role: 'breakdown',
      bars: 4,
      cue: 'Stripped bass & snare pocket · percussive chops!',
      entryAccent: null,
      grooveA: bar16({
        hihat_closed: 'x...o...x...o...',
        snare: '....X.......X..g',
        kick: 'X.........x.....',
      }),
      transitionFill: bar16({
        hihat_closed: 'x...o...........',
        snare: '....X...g.x.x.xX',
        kick: 'X.........x...x.',
      }),
      chordDegrees: [0, 0, 0, 3],
      bassPattern: 'X.....o...x.....',
    },
    {
      id: 'fk-outro',
      name: 'Outro',
      shortName: 'Outro',
      role: 'outro',
      bars: 4,
      cue: 'Pocket turnaround · lock in & ride out',
      entryAccent: 'crash',
      grooveA: bar16({
        hihat_closed: 'xgogxgogxgogxg.g',
        hihat_open: '..............o.',
        snare: '....X..g.g..X...',
        kick: 'X.........x....x',
      }),
      transitionFill: bar16({
        hihat_closed: 'xgogxgog........',
        snare: '....X..g.g..X...',
        kick: 'X.........x...X.',
        tom_hi: '.............x..',
        tom_lo: '..............xX',
      }),
      chordDegrees: [3, 6, 4, 0],
      bassPattern: 'X..x..o...x..5..',
    },
  ],
}

const JAZZ_SONG: JamSongDef = {
  genreId: 'jazz',
  title: 'Jazz Swing Jam',
  defaultBpm: 118,
  minBpm: 72,
  maxBpm: 196,
  feel: 'swing',
  stepsPerBar: 12,
  bassStyle: 'jazz_upright',
  sections: [
    {
      id: 'jz-intro',
      name: 'Intro',
      shortName: 'Intro',
      role: 'intro',
      bars: 4,
      cue: 'Feather-light swing ride · ease into the pocket',
      entryAccent: null,
      buildBars: [
        bar12({
          ride: 'o..o.....o..',
          hihat_pedal: '...o.....o..',
        }),
        bar12({
          ride: 'x..x.o x..x.o',
          hihat_pedal: '...o.....o..',
        }),
        bar12({
          ride: 'x..x.o x..x.o',
          hihat_pedal: '...x.....x..',
          kick: 'g.....g.....',
        }),
      ],
      grooveA: bar12({
        ride: 'x..x.ox..x.o',
        hihat_pedal: '...x.....x..',
        kick: 'g.....g.....',
        snare: '........g...',
      }),
      transitionFill: bar12({
        ride: 'x..x.o......',
        hihat_pedal: '...x.....x..',
        snare: '......g.o.x.',
        tom_hi: '.........o..',
        tom_lo: '...........x',
      }),
      chordDegrees: [0, 3, 0, 4],
      bassPattern: 'X..x..5..x..',
    },
    {
      id: 'jz-head',
      name: 'Head / Verse',
      shortName: 'Head',
      role: 'verse',
      bars: 8,
      cue: 'Classic Dorian swing · outline min7 & natural 6th',
      entryAccent: 'crash',
      grooveA: bar12({
        ride: 'x..x.ox..x.o',
        hihat_pedal: '...x.....x..',
        kick: 'g.....g.....',
        snare: '........g...',
      }),
      grooveB: bar12({
        ride: 'x..x.ox..x.o',
        hihat_pedal: '...x.....x..',
        kick: 'g.........g.',
        snare: '.....g....g.',
      }),
      midFill: bar12({
        ride: 'x..x.ox.....',
        hihat_pedal: '...x.....x..',
        snare: '........o.x.',
        tom_lo: '...........o',
      }),
      transitionFill: bar12({
        ride: 'x..x.o......',
        hihat_pedal: '...x.....x..',
        snare: '......o.x...',
        tom_hi: '.........x..',
        tom_lo: '..........ox',
      }),
      chordDegrees: [0, 0, 3, 3, 0, 5, 1, 4],
      bassPattern: 'X..x..5..x..',
    },
    {
      id: 'jz-bridge',
      name: 'Bridge',
      shortName: 'Bridge',
      role: 'chorus',
      bars: 8,
      cue: 'Ride bell lift · active comping & harmonic motion',
      entryAccent: 'crash',
      grooveA: bar12({
        ride: 'x..x.ox..x.o',
        ride_bell: 'o.....o.....',
        hihat_pedal: '...x.....x..',
        kick: 'o.....g.....',
        snare: '..g.....o...',
      }),
      grooveB: bar12({
        ride: 'x..x.ox..x.o',
        ride_bell: '...o.....o..',
        hihat_pedal: '...x.....x..',
        kick: 'g.....o.....',
        snare: '.....o....g.',
      }),
      midFill: bar12({
        ride: 'x..x.ox.....',
        hihat_pedal: '...x.....x..',
        snare: '.......go.x.',
      }),
      transitionFill: bar12({
        ride: 'x..x.o......',
        hihat_pedal: '...x.....x..',
        snare: '......o..x..',
        tom_hi: '........x...',
        tom_mid: '..........x.',
        tom_lo: '...........x',
      }),
      chordDegrees: [3, 6, 2, 5, 1, 4, 0, 4],
      bassPattern: 'X..5..x..o..',
    },
    {
      id: 'jz-solo',
      name: 'Solo Chorus',
      shortName: 'Solo',
      role: 'solo',
      bars: 8,
      cue: 'Wide-open swing pocket · stretch out & improvise',
      entryAccent: 'crash',
      grooveA: bar12({
        ride: 'x..x.ox..x.o',
        hihat_pedal: '...x.....x..',
        kick: 'g.....g.....',
        snare: '.....g..g...',
      }),
      grooveB: bar12({
        ride: 'x..x.ox..x.o',
        hihat_pedal: '...x.....x..',
        kick: 'g.........g.',
        snare: '..g.......g.',
      }),
      transitionFill: bar12({
        ride: 'x..x.o......',
        hihat_pedal: '...x.....x..',
        snare: '......g.o...',
        tom_hi: '.........o..',
        tom_lo: '..........ox',
      }),
      chordDegrees: [0, 3, 0, 3, 1, 4, 0, 4],
      bassPattern: 'X..x..5..x..',
    },
    {
      id: 'jz-outro',
      name: 'Outro',
      shortName: 'Outro',
      role: 'outro',
      bars: 4,
      cue: 'Smooth jazz turnaround · land cleanly on root',
      entryAccent: null,
      grooveA: bar12({
        ride: 'x..x.ox..x.o',
        hihat_pedal: '...x.....x..',
        kick: 'g...........',
      }),
      transitionFill: bar12({
        ride: 'x..x.o......',
        hihat_pedal: '...x.....x..',
        snare: '......g.o...',
        tom_lo: '..........x.',
      }),
      chordDegrees: [1, 4, 0, 0],
      bassPattern: 'X..5..x.....',
    },
  ],
}

const GRUNGE_ALT_SONG: JamSongDef = {
  genreId: 'grunge_alt',
  title: 'Grunge / Alt Jam',
  defaultBpm: 102,
  minBpm: 68,
  maxBpm: 152,
  feel: 'straight',
  stepsPerBar: 16,
  bassStyle: 'finger_rock',
  sections: [
    {
      id: 'gr-intro',
      name: 'Intro',
      shortName: 'Intro',
      role: 'intro',
      bars: 4,
      cue: 'Brooding Drop D rumble · dark tom build-in',
      entryAccent: null,
      buildBars: [
        bar16({
          tom_lo: 'o.......o.......',
          kick: 'X...............',
        }),
        bar16({
          tom_lo: 'o...o...o...o...',
          kick: 'X.......x.......',
        }),
        bar16({
          hihat_open: 'o...o...o...o...',
          kick: 'X..x....X..x....',
          snare: '....o.......X...',
        }),
      ],
      grooveA: bar16({
        hihat_open: 'o...o...o...o...',
        kick: 'X..x....X..x....',
        snare: '....X.......X...',
      }),
      transitionFill: bar16({
        hihat_open: 'o...o...........',
        snare: '....X...X.x.....',
        kick: 'X..x....X.....X.',
        tom_hi: '...........x....',
        tom_mid: '............x...',
        tom_lo: '..............xX',
      }),
      chordDegrees: [0, 0, 0, 2],
      bassPattern: 'X..x....x.......',
    },
    {
      id: 'gr-verse',
      name: 'Verse',
      shortName: 'Verse',
      role: 'verse',
      bars: 8,
      cue: 'Swampy blues-grunge pocket · gritty b5 bends',
      entryAccent: 'crash',
      grooveA: bar16({
        hihat_closed: 'x.o.x.o.x.o.x.o.',
        snare: '....X.......X...',
        kick: 'X..x..x...x.....',
      }),
      grooveB: bar16({
        hihat_closed: 'x.o.x.o.x.o.x...',
        hihat_open: '..............o.',
        snare: '....X..g....X...',
        kick: 'X..x..x...x...x.',
      }),
      midFill: bar16({
        hihat_closed: 'x.o.x.o.x.o.....',
        snare: '....X.......X.x.',
        kick: 'X..x..x...x.....',
        tom_lo: '...............X',
      }),
      transitionFill: bar16({
        hihat_closed: 'x.o.x.o.........',
        snare: '....X...x.x.X...',
        kick: 'X..x..x.X.....x.',
        tom_mid: '.............xx.',
        tom_lo: '...............X',
      }),
      chordDegrees: [0, 0, 1, 2, 0, 0, 3, 2],
      bassPattern: 'X..x..x...x...x.',
    },
    {
      id: 'gr-pre',
      name: 'Pre-Chorus',
      shortName: 'Pre',
      role: 'prechorus',
      bars: 4,
      cue: 'Tense snare build · crank the distortion',
      entryAccent: 'crash',
      grooveA: bar16({
        hihat_open: 'o...o...o...o...',
        snare: '....X.......X..x',
        kick: 'X.x...x.X.x...x.',
      }),
      transitionFill: bar16({
        hihat_open: 'o...o...........',
        snare: '....X...x.x.X.xX',
        kick: 'X.x...x.X...X...',
      }),
      chordDegrees: [2, 2, 4, 4],
      bassPattern: 'X.x...x.X.x...x.',
    },
    {
      id: 'gr-chorus',
      name: 'Chorus',
      shortName: 'Chorus',
      role: 'chorus',
      bars: 8,
      cue: 'Sludgy wide crash wash · giant power chords',
      entryAccent: 'crash',
      grooveA: bar16({
        crash: 'o...o...o...o...',
        hihat_open: '..o...o...o...o.',
        snare: '....X.......X...',
        kick: 'X..x..x.X.x...x.',
      }),
      grooveB: bar16({
        crash: 'o...o...o...o...',
        snare: '....X.......X..g',
        kick: 'X.x...x.X..x..x.',
      }),
      midFill: bar16({
        crash: 'o...o...o.......',
        snare: '....X.......X.x.',
        kick: 'X..x..x.X.x.....',
        tom_lo: '..............xX',
      }),
      transitionFill: bar16({
        crash: 'X...o...........',
        snare: '....X...X...X...',
        kick: 'X..x..x...x...xX',
        tom_mid: '..........xx....',
        tom_lo: '..............xx',
      }),
      chordDegrees: [0, 1, 2, 4, 0, 1, 2, 4],
      bassPattern: 'X..x..x.X.x...x.',
    },
    {
      id: 'gr-bridge',
      name: 'Heavy Bridge',
      shortName: 'Bridge',
      role: 'breakdown',
      bars: 4,
      cue: 'Half-time sludge stomp · heavy bent notes',
      entryAccent: 'china',
      grooveA: bar16({
        china: 'X...o...X...o...',
        snare: '........X.......',
        kick: 'X.xX..X...xX....',
      }),
      transitionFill: bar16({
        china: 'X...o...X.......',
        snare: '........X.x.....',
        kick: 'X.xX..X.......XX',
        tom_hi: '...........x....',
        tom_mid: '............x...',
        tom_lo: '..............xx',
      }),
      chordDegrees: [0, 3, 2, 0],
      bassPattern: 'X.xX..X...xX....',
    },
    {
      id: 'gr-outro',
      name: 'Outro',
      shortName: 'Outro',
      role: 'outro',
      bars: 4,
      cue: 'Sludgy fade-out groove · heavy Drop D ring',
      entryAccent: 'crash',
      grooveA: bar16({
        crash: 'o...o...o...o...',
        snare: '....X.......X...',
        kick: 'X..x..x...x.....',
      }),
      transitionFill: bar16({
        crash: 'X...o...........',
        snare: '....X...x.x.....',
        kick: 'X..x..x.......X.',
        tom_mid: '............x...',
        tom_lo: '..............xX',
      }),
      chordDegrees: [2, 1, 0, 0],
      bassPattern: 'X..x....x.......',
    },
  ],
}

const NU_METAL_SONG: JamSongDef = {
  genreId: 'nu_metal',
  title: 'Nu Metal Bounce Jam',
  defaultBpm: 108,
  minBpm: 76,
  maxBpm: 156,
  feel: 'straight',
  stepsPerBar: 16,
  bassStyle: 'pick_metal',
  sections: [
    {
      id: 'nm-intro',
      name: 'Intro',
      shortName: 'Intro',
      role: 'intro',
      bars: 4,
      cue: 'Dark Phrygian tension · sparse bouncy pulse',
      entryAccent: null,
      buildBars: [
        bar16({
          hihat_closed: 'x...o...x...o...',
          kick: 'X..x............',
        }),
        bar16({
          hihat_closed: 'x.o.x.o.x.o.x.o.',
          kick: 'X..x......x.....',
        }),
        bar16({
          hihat_closed: 'x.o.x.o.x.o.x...',
          hihat_open: '......o.......o.',
          kick: 'X..x..x...xx....',
          snare: '....o....g..X...',
        }),
      ],
      grooveA: bar16({
        hihat_closed: 'x.o.x...x.o.x...',
        hihat_open: '......o.......o.',
        kick: 'X..x..x...xx....',
        snare: '....X....g..X...',
      }),
      transitionFill: bar16({
        hihat_closed: 'x.o.x.o.........',
        snare: '....X....g..X.x.',
        kick: 'X..x..x...xx...X',
        tom_hi: '...........x....',
        tom_lo: '..............x.',
      }),
      chordDegrees: [0, 0, 1, 0],
      bassPattern: 'X..x..x...xx....',
    },
    {
      id: 'nm-verse',
      name: 'Verse',
      shortName: 'Verse',
      role: 'verse',
      bars: 8,
      cue: 'Syncopated Drop D bounce · hammer that dark b2',
      entryAccent: 'crash',
      grooveA: bar16({
        hihat_closed: 'x.o.x...x.o.x...',
        hihat_open: '......o.......o.',
        snare: '....X....g..X...',
        kick: 'X..x..x...xx....',
      }),
      grooveB: bar16({
        hihat_closed: 'x.o.x...x.o.x...',
        hihat_open: '......o.......o.',
        snare: '....X....g..X..g',
        kick: 'X..x..x..x.x....',
      }),
      midFill: bar16({
        hihat_closed: 'x.o.x...x.o.....',
        snare: '....X....g..X.xx',
        kick: 'X..x..x...xx....',
      }),
      transitionFill: bar16({
        hihat_closed: 'x.o.x.o.........',
        snare: '....X...x.x.X...',
        kick: 'X..x..x...x...xX',
        tom_hi: '...........x....',
        tom_mid: '.............x..',
        tom_lo: '..............x.',
      }),
      chordDegrees: [0, 1, 0, 1, 0, 1, 5, 1],
      bassPattern: 'X..x..x...xx....',
    },
    {
      id: 'nm-pre',
      name: 'Pre-Chorus',
      shortName: 'Pre',
      role: 'prechorus',
      bars: 4,
      cue: 'China stabs & syncopation · wind up the drop',
      entryAccent: 'china',
      grooveA: bar16({
        china: 'X.....o.X.....o.',
        snare: '....X.......X...',
        kick: 'X..x..x.X..x..x.',
      }),
      transitionFill: bar16({
        china: 'X.....o.........',
        snare: '....X...x.x.X.xX',
        kick: 'X..x..x.X...X...',
      }),
      chordDegrees: [5, 5, 1, 1],
      bassPattern: 'X..x..x.X..x..x.',
    },
    {
      id: 'nm-chorus',
      name: 'Chorus',
      shortName: 'Chorus',
      role: 'chorus',
      bars: 8,
      cue: 'Massive bounce chorus · huge open-hat groove',
      entryAccent: 'crash',
      grooveA: bar16({
        crash: 'o...o...o...o...',
        hihat_open: '..o...o...o...o.',
        snare: '....X....g..X...',
        kick: 'X..x..x...xx..x.',
      }),
      grooveB: bar16({
        crash: 'o...o...o...o...',
        hihat_open: '..o...o...o...o.',
        snare: '....X.......X..g',
        kick: 'X..x..x.X.x...x.',
      }),
      midFill: bar16({
        crash: 'o...o...o.......',
        snare: '....X.......X.x.',
        kick: 'X..x..x...xx....',
        tom_lo: '..............xX',
      }),
      transitionFill: bar16({
        crash: 'X...o...........',
        snare: '....X...x.x.....',
        kick: 'X..x..x...x...XX',
        tom_hi: '..........xx....',
        tom_mid: '............xx..',
        tom_lo: '..............xX',
      }),
      chordDegrees: [0, 1, 5, 6, 0, 1, 5, 1],
      bassPattern: 'X..x..x...xx..x.',
    },
    {
      id: 'nm-breakdown',
      name: 'Breakdown',
      shortName: 'Brkdn',
      role: 'breakdown',
      bars: 4,
      cue: 'HALF-TIME STOMP · crushing low-D chugs on china',
      entryAccent: 'china',
      grooveA: bar16({
        china: 'X...x...X...x...',
        snare: '........X.......',
        kick: 'X..x..X...xx..x.',
      }),
      transitionFill: bar16({
        china: 'X...x...X.......',
        snare: '........X.xx....',
        kick: 'X..x..X.......XX',
        tom_hi: '............x...',
        tom_mid: '.............x..',
        tom_lo: '..............xx',
      }),
      chordDegrees: [0, 1, 0, 1],
      bassPattern: 'X..x..X...xx..x.',
    },
    {
      id: 'nm-outro',
      name: 'Outro',
      shortName: 'Outro',
      role: 'outro',
      bars: 4,
      cue: 'Bouncy sign-off · land on the Phrygian root',
      entryAccent: 'crash',
      grooveA: bar16({
        china: 'X...o...X...o...',
        snare: '....X....g..X...',
        kick: 'X..x..x...xx....',
      }),
      transitionFill: bar16({
        china: 'X...o...........',
        snare: '....X...x.x.....',
        kick: 'X..x..x.......X.',
        tom_mid: '............x...',
        tom_lo: '..............xX',
      }),
      chordDegrees: [5, 1, 0, 0],
      bassPattern: 'X..x..x...x.....',
    },
  ],
}

export const JAM_SONGS: readonly JamSongDef[] = [
  METALCORE_SONG,
  CLASSIC_ROCK_SONG,
  ROCK_80S_SONG,
  FUNK_SONG,
  JAZZ_SONG,
  GRUNGE_ALT_SONG,
  NU_METAL_SONG,
] as const

export function getJamSong(genreId: GenreId): JamSongDef {
  return JAM_SONGS.find((s) => s.genreId === genreId) ?? METALCORE_SONG
}

export function getSectionBarPattern(
  section: JamSectionDef,
  barIdxInSection: number,
  isFinalBar: boolean,
): BarGrid {
  if (isFinalBar) {
    return section.transitionFill
  }
  if (section.buildBars && barIdxInSection < section.buildBars.length) {
    return section.buildBars[barIdxInSection]
  }
  if (
    section.midFill &&
    section.bars >= 8 &&
    barIdxInSection === Math.floor(section.bars / 2) - 1
  ) {
    return section.midFill
  }
  if (section.grooveB && barIdxInSection % 2 === 1) {
    return section.grooveB
  }
  return section.grooveA
}

// ---------- Lookahead Sample-Accurate Virtual Drummer Engine ----------

type SnapshotListener = (snapshot: JamPlaybackSnapshot) => void

export class VirtualDrummerEngine {
  private genreId: GenreId = 'metalcore'
  private bpm: number = METALCORE_SONG.defaultBpm
  private harmony: JamHarmonyConfig = {
    root: 'E',
    scale: 'aeolian',
    tuning: 'drop_d',
  }
  private bassEnabled = true
  private loopSection = false
  private loopSong = true

  private status: JamPlaybackStatus = 'idle'
  private countdownRemaining = 0
  private sectionIndex = 0
  private barIdxInSection = 0
  private stepIdxInBar = 0
  private queuedSectionIndex: number | null = null

  private nextEventTime = 0
  private schedulerId: number | null = null
  private pendingUiTimers = new Set<number>()
  private listeners = new Set<SnapshotListener>()
  private lastSnapshot: JamPlaybackSnapshot

  constructor() {
    this.lastSnapshot = this.buildSnapshot({
      status: 'idle',
      countdownNumber: null,
      sectionIndex: 0,
      barIdxInSection: 0,
      beatInBar: 1,
    })
  }

  subscribe(listener: SnapshotListener): () => void {
    this.listeners.add(listener)
    listener(this.lastSnapshot)
    return () => {
      this.listeners.delete(listener)
    }
  }

  getSnapshot(): JamPlaybackSnapshot {
    return this.lastSnapshot
  }

  setGenre(genreId: GenreId, useDefaultBpm = true): void {
    const song = getJamSong(genreId)
    this.genreId = song.genreId
    drumEngine.setKitProfileForGenre(song.genreId)
    if (useDefaultBpm) {
      this.bpm = song.defaultBpm
    }
    this.sectionIndex = 0
    this.barIdxInSection = 0
    this.stepIdxInBar = 0
    this.queuedSectionIndex = null

    if (this.status === 'playing' || this.status === 'countdown') {
      this.start()
      return
    }
    this.status = 'idle'
    this.emitImmediate(
      this.buildSnapshot({
        status: 'idle',
        countdownNumber: null,
        sectionIndex: 0,
        barIdxInSection: 0,
        beatInBar: 1,
      }),
    )
  }

  /**
   * Loads a complete jam session (genre + custom varied BPM, e.g. from Daily Jam
   * or daytime rotation) cleanly from section 0.
   */
  loadSession(genreId: GenreId, bpm: number): void {
    const song = getJamSong(genreId)
    this.genreId = song.genreId
    drumEngine.setKitProfileForGenre(song.genreId)
    this.bpm = Math.round(Math.max(song.minBpm, Math.min(song.maxBpm, bpm)))
    this.sectionIndex = 0
    this.barIdxInSection = 0
    this.stepIdxInBar = 0
    this.queuedSectionIndex = null
    this.loopSection = false

    if (this.status === 'playing' || this.status === 'countdown') {
      this.start()
      return
    }
    this.status = 'idle'
    this.emitImmediate(
      this.buildSnapshot({
        status: 'idle',
        countdownNumber: null,
        sectionIndex: 0,
        barIdxInSection: 0,
        beatInBar: 1,
      }),
    )
  }

  setBpm(nextBpm: number): void {
    const song = getJamSong(this.genreId)
    const clamped = Math.round(
      Math.max(song.minBpm, Math.min(song.maxBpm, nextBpm)),
    )
    this.bpm = clamped
    this.emitImmediate({
      ...this.lastSnapshot,
      bpm: this.bpm,
    })
  }

  setHarmony(harmony: JamHarmonyConfig): void {
    this.harmony = harmony
    if (this.status === 'idle' || this.status === 'paused') {
      this.emitImmediate(
        this.buildSnapshot({
          status: this.status,
          countdownNumber: null,
          sectionIndex: this.sectionIndex,
          barIdxInSection: this.barIdxInSection,
          beatInBar: 1,
        }),
      )
    }
  }

  setBassEnabled(enabled: boolean): void {
    this.bassEnabled = enabled
    this.emitImmediate({
      ...this.lastSnapshot,
      bassEnabled: this.bassEnabled,
    })
  }

  setLoopSection(enabled: boolean): void {
    this.loopSection = enabled
    const nextInfo = this.computeNextSectionInfo(
      this.lastSnapshot.sectionIndex,
      this.queuedSectionIndex,
    )
    const isQueuedJump =
      this.queuedSectionIndex !== null &&
      this.queuedSectionIndex !== this.lastSnapshot.sectionIndex
    const isFillBar =
      this.lastSnapshot.status === 'playing' &&
      this.lastSnapshot.barsRemainingInSection === 1 &&
      (!this.loopSection || isQueuedJump)
    this.emitImmediate({
      ...this.lastSnapshot,
      loopSection: this.loopSection,
      isFillBar,
      ...nextInfo,
    })
  }

  setLoopSong(enabled: boolean): void {
    this.loopSong = enabled
    const nextInfo = this.computeNextSectionInfo(
      this.lastSnapshot.sectionIndex,
      this.queuedSectionIndex,
    )
    this.emitImmediate({
      ...this.lastSnapshot,
      loopSong: this.loopSong,
      ...nextInfo,
    })
  }

  selectSection(index: number): void {
    const song = getJamSong(this.genreId)
    if (index < 0 || index >= song.sections.length) return

    if (this.status === 'idle' || this.status === 'paused') {
      this.sectionIndex = index
      this.barIdxInSection = 0
      this.stepIdxInBar = 0
      this.queuedSectionIndex = null
      this.emitImmediate(
        this.buildSnapshot({
          status: this.status,
          countdownNumber: null,
          sectionIndex: index,
          barIdxInSection: 0,
          beatInBar: 1,
        }),
      )
      return
    }

    // While playing: queue clean jump at the next bar boundary!
    this.queuedSectionIndex = index
    const nextInfo = this.computeNextSectionInfo(
      this.lastSnapshot.sectionIndex,
      this.queuedSectionIndex,
    )
    const isJumping = index !== this.lastSnapshot.sectionIndex
    this.emitImmediate({
      ...this.lastSnapshot,
      queuedSectionIndex: index,
      barsRemainingInSection: isJumping
        ? 1
        : this.lastSnapshot.barsRemainingInSection,
      isFillBar:
        this.lastSnapshot.status === 'playing' && isJumping
          ? true
          : this.lastSnapshot.isFillBar,
      ...nextInfo,
    })
  }

  start(): void {
    this.stopSchedulerOnly()
    // Ensure standalone 1-bar loop isn't colliding on the same kit
    drumEngine.stop()
    drumEngine.setKitProfileForGenre(this.genreId)
    void drumEngine.preloadSamples()

    const ctx = drumEngine.getAudioContext()
    if (!ctx) return

    this.status = 'countdown'
    this.countdownRemaining = 5
    this.barIdxInSection = 0
    this.stepIdxInBar = 0
    this.queuedSectionIndex = null
    this.nextEventTime = ctx.currentTime + 0.06

    this.schedulerId = window.setInterval(() => this.schedulerTick(), 25)
    this.schedulerTick()
  }

  /**
   * Pauses playback immediately while preserving the current section and bar
   * so resume() picks up cleanly right where you left off.
   */
  pause(): void {
    if (this.status === 'countdown') {
      this.stop()
      return
    }
    if (this.status !== 'playing') return

    // Preserve the visible bar currently shown to the player (not a lookahead-ahead bar)
    const visibleSectionIdx = this.lastSnapshot.sectionIndex
    const visibleBarIdx = Math.max(0, this.lastSnapshot.barInSection - 1)

    this.stopSchedulerOnly()
    this.status = 'paused'
    this.sectionIndex = visibleSectionIdx
    this.barIdxInSection = visibleBarIdx
    this.stepIdxInBar = 0

    this.emitImmediate(
      this.buildSnapshot({
        status: 'paused',
        countdownNumber: null,
        sectionIndex: this.sectionIndex,
        barIdxInSection: this.barIdxInSection,
        beatInBar: 1,
      }),
    )
  }

  /**
   * Resumes cleanly from beat 1 of the paused section & bar without restarting
   * the whole song.
   */
  resume(): void {
    if (this.status !== 'paused') {
      if (this.status === 'idle') this.start()
      return
    }

    this.stopSchedulerOnly()
    drumEngine.stop()
    drumEngine.setKitProfileForGenre(this.genreId)
    void drumEngine.preloadSamples()

    const ctx = drumEngine.getAudioContext()
    if (!ctx) return

    this.status = 'playing'
    this.stepIdxInBar = 0
    this.nextEventTime = ctx.currentTime + 0.05

    this.schedulerId = window.setInterval(() => this.schedulerTick(), 25)
    this.schedulerTick()
  }

  togglePauseResume(): void {
    if (this.status === 'playing' || this.status === 'countdown') {
      this.pause()
    } else if (this.status === 'paused') {
      this.resume()
    } else {
      this.start()
    }
  }

  stop(): void {
    this.stopSchedulerOnly()
    this.status = 'idle'
    this.countdownRemaining = 0
    this.sectionIndex = 0
    this.barIdxInSection = 0
    this.stepIdxInBar = 0
    this.queuedSectionIndex = null

    this.emitImmediate(
      this.buildSnapshot({
        status: 'idle',
        countdownNumber: null,
        sectionIndex: 0,
        barIdxInSection: 0,
        beatInBar: 1,
      }),
    )
  }

  private stopSchedulerOnly(): void {
    if (this.schedulerId !== null) {
      window.clearInterval(this.schedulerId)
      this.schedulerId = null
    }
    for (const id of this.pendingUiTimers) {
      window.clearTimeout(id)
    }
    this.pendingUiTimers.clear()
  }

  private schedulerTick(): void {
    const ctx = drumEngine.getAudioContext()
    if (!ctx || this.status === 'idle') return

    const lookaheadSec = 0.13
    while (this.nextEventTime < ctx.currentTime + lookaheadSec) {
      if (this.status === 'countdown') {
        this.scheduleCountdownBeat(ctx, this.nextEventTime)
      } else if (this.status === 'playing') {
        const keepGoing = this.scheduleSongStep(ctx, this.nextEventTime)
        if (!keepGoing) {
          this.scheduleUiUpdate(ctx, this.nextEventTime, () => {
            this.stop()
          })
          return
        }
      } else {
        return
      }
    }
  }

  private scheduleCountdownBeat(ctx: AudioContext, when: number): void {
    const count = this.countdownRemaining
    // 5 = soft ready stick click, 4 = accented bar start, 3 & 2 = steady, 1 = crisp pickup!
    const vel =
      count === 5 ? 0.56 : count === 4 ? 0.94 : count === 1 ? 1.0 : 0.76
    drumEngine.triggerHit('stick', vel, when)

    const snap = this.buildSnapshot({
      status: 'countdown',
      countdownNumber: count,
      sectionIndex: this.sectionIndex,
      barIdxInSection: 0,
      beatInBar: Math.max(1, 5 - count),
    })
    this.scheduleUiUpdate(ctx, when, () => this.emitImmediate(snap))

    const beatSec = 60 / this.bpm
    this.nextEventTime += beatSec
    this.countdownRemaining -= 1

    if (this.countdownRemaining <= 0) {
      this.status = 'playing'
      this.barIdxInSection = 0
      this.stepIdxInBar = 0
    }
  }

  private scheduleSongStep(ctx: AudioContext, when: number): boolean {
    const song = getJamSong(this.genreId)
    const section = song.sections[this.sectionIndex] ?? song.sections[0]
    const stepsPerBar = song.stepsPerBar
    const stepsPerBeat = stepsPerBar / 4
    const stepSec = 60 / this.bpm / stepsPerBeat

    const isQueuedJumpThisBar =
      this.queuedSectionIndex !== null &&
      this.queuedSectionIndex !== this.sectionIndex
    const isFinalBar =
      isQueuedJumpThisBar || this.barIdxInSection === section.bars - 1

    const barGrid = getSectionBarPattern(
      section,
      this.barIdxInSection,
      isFinalBar && !this.loopSection,
    )
    const hits = barGrid[this.stepIdxInBar] ?? []

    // Fire drum hits for this step
    let alreadyHasAccentCymbal = false
    for (const hit of hits) {
      if (hit.voice === 'crash' || hit.voice === 'china') {
        alreadyHasAccentCymbal = true
      }
      drumEngine.triggerHit(hit.voice, hit.velocity, when)
    }

    // Automatic section-entry impact crash/china on Bar 1 Beat 1
    if (
      this.barIdxInSection === 0 &&
      this.stepIdxInBar === 0 &&
      section.entryAccent &&
      !alreadyHasAccentCymbal
    ) {
      drumEngine.triggerHit(section.entryAccent, 0.92, when)
    }

    // Optional Key & Scale-Locked Bass/Root pulse
    const bassClean = section.bassPattern.replace(/\s+/g, '')
    const bassChar = bassClean[this.stepIdxInBar] ?? '.'
    const degree =
      section.chordDegrees[
        this.barIdxInSection % Math.max(1, section.chordDegrees.length)
      ] ?? 0
    const bassPitch = resolveBassPitchForDegree(
      this.harmony.root,
      this.harmony.scale,
      this.harmony.tuning,
      degree,
    )

    if (this.bassEnabled && bassChar !== '.' && bassChar !== '-') {
      const pitchMidi =
        bassChar === '5'
          ? bassPitch.fifthMidi
          : bassChar === 'o'
            ? bassPitch.octaveMidi
            : bassPitch.midi
      const vel = bassChar === 'X' ? 0.92 : bassChar === 'o' ? 0.8 : 0.74

      // Compute note duration until next bass strike in bar so notes ring naturally
      let sustainSteps = 1
      for (let ahead = this.stepIdxInBar + 1; ahead < stepsPerBar; ahead++) {
        const nextCh = bassClean[ahead] ?? '.'
        if (nextCh !== '.' && nextCh !== '-') break
        sustainSteps++
      }
      const noteDur = Math.max(0.12, sustainSteps * stepSec * 0.92)
      drumEngine.triggerBassNote(pitchMidi, noteDur, vel, song.bassStyle, when)
    }

    // Emit UI snapshot cleanly on every beat downbeat (4 times per bar)
    if (this.stepIdxInBar % stepsPerBeat === 0) {
      const beatInBar = Math.floor(this.stepIdxInBar / stepsPerBeat) + 1
      const snap = this.buildSnapshot({
        status: 'playing',
        countdownNumber: null,
        sectionIndex: this.sectionIndex,
        barIdxInSection: this.barIdxInSection,
        beatInBar,
        bassNote: bassPitch.noteName,
        bassInterval: bassPitch.intervalLabel,
        queuedOverride: this.queuedSectionIndex,
      })
      this.scheduleUiUpdate(ctx, when, () => this.emitImmediate(snap))
    }

    // Advance step / bar / section cursor
    this.nextEventTime += stepSec
    this.stepIdxInBar += 1

    if (this.stepIdxInBar >= stepsPerBar) {
      this.stepIdxInBar = 0

      if (this.queuedSectionIndex !== null) {
        this.sectionIndex = this.queuedSectionIndex
        this.queuedSectionIndex = null
        this.barIdxInSection = 0
        return true
      }

      this.barIdxInSection += 1
      if (this.barIdxInSection >= section.bars) {
        this.barIdxInSection = 0
        if (!this.loopSection) {
          const nextIdx = this.sectionIndex + 1
          if (nextIdx >= song.sections.length) {
            if (this.loopSong) {
              // Loop back smoothly to the Verse (or Intro if only 1 section)
              this.sectionIndex = song.sections.length > 1 ? 1 : 0
            } else {
              return false
            }
          } else {
            this.sectionIndex = nextIdx
          }
        }
      }
    }

    return true
  }

  private scheduleUiUpdate(
    ctx: AudioContext,
    when: number,
    fn: () => void,
  ): void {
    const delayMs = Math.max(0, Math.round((when - ctx.currentTime) * 1000))
    const id = window.setTimeout(() => {
      this.pendingUiTimers.delete(id)
      fn()
    }, delayMs)
    this.pendingUiTimers.add(id)
  }

  private computeNextSectionInfo(
    currentIdx: number,
    queuedIdx: number | null,
  ): {
    nextSectionIndex: number | null
    nextSectionName: string | null
    nextSectionRole: JamSectionRole | null
  } {
    const song = getJamSong(this.genreId)
    if (queuedIdx !== null && song.sections[queuedIdx]) {
      const s = song.sections[queuedIdx]
      return {
        nextSectionIndex: queuedIdx,
        nextSectionName: s.name,
        nextSectionRole: s.role,
      }
    }
    if (this.loopSection) {
      const s = song.sections[currentIdx] ?? song.sections[0]
      return {
        nextSectionIndex: currentIdx,
        nextSectionName: `${s.name} (Loop)`,
        nextSectionRole: s.role,
      }
    }
    const nextIdx = currentIdx + 1
    if (nextIdx < song.sections.length) {
      const s = song.sections[nextIdx]
      return {
        nextSectionIndex: nextIdx,
        nextSectionName: s.name,
        nextSectionRole: s.role,
      }
    }
    if (this.loopSong) {
      const targetIdx = song.sections.length > 1 ? 1 : 0
      const s = song.sections[targetIdx]
      return {
        nextSectionIndex: targetIdx,
        nextSectionName: `${s.name} (Loop)`,
        nextSectionRole: s.role,
      }
    }
    return {
      nextSectionIndex: null,
      nextSectionName: 'End',
      nextSectionRole: null,
    }
  }

  private buildSnapshot(params: {
    status: JamPlaybackStatus
    countdownNumber: number | null
    sectionIndex: number
    barIdxInSection: number
    beatInBar: number
    bassNote?: string
    bassInterval?: string
    queuedOverride?: number | null
  }): JamPlaybackSnapshot {
    const song = getJamSong(this.genreId)
    const section = song.sections[params.sectionIndex] ?? song.sections[0]
    const queued =
      params.queuedOverride !== undefined
        ? params.queuedOverride
        : this.queuedSectionIndex
    const barInSection = params.barIdxInSection + 1
    const isQueuedJump = queued !== null && queued !== params.sectionIndex
    const barsRemaining = isQueuedJump
      ? 1
      : Math.max(1, section.bars - params.barIdxInSection)
    const isFillBar =
      params.status === 'playing' &&
      barsRemaining === 1 &&
      (!this.loopSection || isQueuedJump)

    const degree =
      section.chordDegrees[
        params.barIdxInSection % Math.max(1, section.chordDegrees.length)
      ] ?? 0
    const defaultBass = resolveBassPitchForDegree(
      this.harmony.root,
      this.harmony.scale,
      this.harmony.tuning,
      degree,
    )

    const nextInfo = this.computeNextSectionInfo(params.sectionIndex, queued)

    return {
      status: params.status,
      countdownNumber: params.countdownNumber,
      genreId: this.genreId,
      bpm: this.bpm,
      sectionIndex: params.sectionIndex,
      sectionId: section.id,
      sectionName: section.name,
      sectionRole: section.role,
      sectionCue: section.cue,
      barInSection,
      totalBarsInSection: section.bars,
      beatInBar: params.beatInBar,
      barsRemainingInSection: barsRemaining,
      isFillBar,
      ...nextInfo,
      queuedSectionIndex: queued,
      currentBassNote: params.bassNote ?? defaultBass.noteName,
      currentBassInterval: params.bassInterval ?? defaultBass.intervalLabel,
      loopSection: this.loopSection,
      loopSong: this.loopSong,
      bassEnabled: this.bassEnabled,
    }
  }

  private emitImmediate(snap: JamPlaybackSnapshot): void {
    this.lastSnapshot = snap
    for (const listener of this.listeners) {
      listener(snap)
    }
  }
}

export const jamDrummer = new VirtualDrummerEngine()
