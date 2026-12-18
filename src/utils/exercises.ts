// src/utils/exercises.ts

import type { GuitarToneId } from './audio'
import type { GenreId } from './genres'
import { getScaleData, getTuningDef, type TuningId } from './music'
import {
  computeLinkedPositionBoxes,
  computePatternPositions,
  type PositionSpan,
} from './patterns'
import type { ScaleKey } from './scales'

export type ExerciseKind = 'drill' | 'lick' | 'song'
export type ExerciseDifficulty = 'beginner' | 'intermediate' | 'shred'
export type ExerciseFeel = 'straight' | 'swing'
export type PickingFinger = 'p' | 'i' | 'm' | 'a'
export type SongCategoryId = 'christmas' | 'classical' | 'fingerstyle'
export type TimeSignatureId = '4/4' | '3/4' | '6/8'

export type TechniqueCategoryId =
  | 'sweep_picking'
  | 'arpeggios'
  | 'legato'
  | 'picking_speed'
  | 'string_skipping'
  | 'modal_mastery'

export type TechniqueCategoryDef = {
  id: TechniqueCategoryId
  name: string
  shortName: string
}

export const TECHNIQUE_CATEGORIES: readonly TechniqueCategoryDef[] = [
  { id: 'sweep_picking', name: 'Sweep Picking', shortName: 'Sweep Picking' },
  { id: 'arpeggios', name: 'Arpeggios & Climbs', shortName: 'Arpeggios' },
  { id: 'legato', name: 'Legato (H / P)', shortName: 'Legato' },
  {
    id: 'picking_speed',
    name: 'Speed & Picking',
    shortName: 'Speed & Picking',
  },
  {
    id: 'string_skipping',
    name: 'String Skipping',
    shortName: 'String Skipping',
  },
  { id: 'modal_mastery', name: 'Modal & Neck', shortName: 'Modal & Neck' },
] as const

export type PickStroke = 'down' | 'up' | 'sweep_down' | 'sweep_up'

export type GuitarTechnique =
  | 'pick'
  | 'hammer'
  | 'pull'
  | 'slide_up'
  | 'slide_down'
  | 'bend_half'
  | 'bend_full'
  | 'release'
  | 'vibrato'
  | 'palm_mute'

export type PolyphonicStepNote = {
  /** Display string index: 0 = high e (1st), 5 = low 6th (E or D) */
  stringIdx: number
  fret: number
  midi: number
  note: string
  interval: string
  isRoot: boolean
  isCharacteristic: boolean
  finger?: PickingFinger
  /** Optional sustain override in beats (e.g. let thumb bass ring under melody) */
  sustainBeats?: number
}

export type ResolvedExerciseStep = {
  index: number
  /** Display string index: 0 = high e (1st), 5 = low 6th (E or D) */
  stringIdx: number
  fret: number
  midi: number
  note: string
  interval: string
  isRoot: boolean
  isCharacteristic: boolean
  durationBeats: number
  technique: GuitarTechnique
  bendSemitones?: number
  pickStroke?: PickStroke
  /** Right-hand fingerstyle picking finger (p = thumb, i = index, m = middle, a = ring) */
  finger?: PickingFinger
  /** Optional sustain override in beats for ringing open/bass fingerstyle notes */
  sustainBeats?: number
  /** Chord name displayed above the TAB staff on chord changes (e.g. "Em", "G", "D7") */
  chordLabel?: string
  /** Additional simultaneous notes plucked on the same beat (fingerstyle pinches / chord-melody) */
  extraNotes?: readonly PolyphonicStepNote[]
}

export type ResolvedExercise = {
  id: string
  title: string
  kind: ExerciseKind
  genre?: GenreId
  techniqueCategory?: TechniqueCategoryId
  songCategory?: SongCategoryId
  composer?: string
  timeSignature?: TimeSignatureId
  polyphonic?: boolean
  defaultTone?: GuitarToneId
  difficulty: ExerciseDifficulty
  bpm: number
  feel: ExerciseFeel
  root: string
  scale: ScaleKey
  tuning: TuningId
  whyItSounds: string
  steps: ResolvedExerciseStep[]
}

export const TECHNIQUE_BADGE: Readonly<Record<GuitarTechnique, string>> = {
  pick: '',
  hammer: 'h',
  pull: 'p',
  slide_up: '/',
  slide_down: '\\',
  bend_half: '½b',
  bend_full: 'fb',
  release: 'r',
  vibrato: '~',
  palm_mute: 'PM',
}

export const TECHNIQUE_LABEL: Readonly<Record<GuitarTechnique, string>> = {
  pick: 'Picked',
  hammer: 'Hammer-on',
  pull: 'Pull-off',
  slide_up: 'Slide up',
  slide_down: 'Slide down',
  bend_half: '½-step bend',
  bend_full: 'Full-step bend',
  release: 'Bend release',
  vibrato: 'Vibrato',
  palm_mute: 'Palm mute',
}

export type LickStepSpec = {
  /** Scale degree index (0 = root, 1 = 2nd, etc.; can exceed scale length to wrap octaves) */
  degree: number
  /** Additional octave shift relative to the lick's anchor root */
  octave?: number
  /** Preferred display string (0 = high e ... 5 = low 6th) for ergonomic neck placement */
  preferredString?: number
  /** Optional minimum fret hint to steer diagonal neck climbs up the fretboard */
  minFret?: number
  durationBeats: number
  technique?: GuitarTechnique
  bendSemitones?: number
  pickStroke?: PickStroke
}

export type CuratedLickDef = {
  id: string
  title: string
  genre: GenreId
  difficulty: ExerciseDifficulty
  scale: ScaleKey
  recommendedTuning: TuningId
  bpm: number
  feel: ExerciseFeel
  whyItSounds: string
  /** Preferred anchor string for degree 0, octave 0 (default 5 = low 6th string) */
  anchorString?: number
  steps: readonly LickStepSpec[]
}

function buildStep(
  index: number,
  stringIdx: number,
  fret: number,
  openMidi: number,
  scaleByChroma: ReturnType<typeof getScaleData>['byChroma'],
  durationBeats: number,
  technique: GuitarTechnique = 'pick',
  bendSemitones?: number,
  pickStroke?: PickStroke,
): ResolvedExerciseStep {
  const midi = openMidi + fret
  const chroma = ((midi % 12) + 12) % 12
  const tone = scaleByChroma.get(chroma)

  return {
    index,
    stringIdx,
    fret,
    midi,
    note: tone?.note ?? '?',
    interval: tone?.interval ?? '',
    isRoot: tone?.isRoot ?? false,
    isCharacteristic: tone?.isCharacteristic ?? false,
    durationBeats,
    technique,
    bendSemitones,
    pickStroke,
  }
}

function findPlayablePositionsForMidi(
  midi: number,
  displayOpenMidis: readonly number[],
  maxFret: number,
): Array<{ stringIdx: number; fret: number }> {
  const out: Array<{ stringIdx: number; fret: number }> = []
  for (let s = 0; s < displayOpenMidis.length; s++) {
    const fret = midi - displayOpenMidis[s]
    if (fret >= 0 && fret <= maxFret) {
      out.push({ stringIdx: s, fret })
    }
  }
  return out
}

/**
 * Resolve any curated lick definition into concrete playable (string, fret) steps
 * for ANY key, tuning (Standard or Drop D), and neck length.
 */
export function resolveCuratedLick(
  lick: CuratedLickDef,
  options: {
    root: string
    tuning: TuningId
    frets: number
    offset?: number
    span?: PositionSpan
  },
): ResolvedExercise {
  const { root, tuning, frets, offset = 0, span = 'full' } = options
  const scaleData = getScaleData(root, lick.scale)
  const tuningDef = getTuningDef(tuning)
  const displayOpenMidis = tuningDef.midiLowToHigh.slice().reverse()

  const chromas = scaleData.chromas
  const n = Math.max(1, chromas.length)

  const rootChroma = chromas[0] ?? 0
  const degreeSemis = chromas.map((c) => (((c - rootChroma) % 12) + 12) % 12)

  const relativeSemis = lick.steps.map((spec) => {
    const octFromDeg = Math.floor(spec.degree / n)
    const degMod = ((spec.degree % n) + n) % n
    const oct = (spec.octave ?? 0) + octFromDeg
    return oct * 12 + (degreeSemis[degMod] ?? 0)
  })

  // Optional shape/position constraint when span is 1..4 positions
  const spanWindow =
    span !== 'full'
      ? computeLinkedPositionBoxes({
          root,
          scale: lick.scale,
          tuning,
          frets,
          offset,
          span,
        })
      : null

  const shapeCellSet = new Set<string>()
  let clusterMinMidi = Number.POSITIVE_INFINITY
  let clusterMaxMidi = Number.NEGATIVE_INFINITY
  if (spanWindow) {
    spanWindow.fretsByDisplayString.forEach((sf, sIdx) => {
      const openM = displayOpenMidis[sIdx]
      for (const f of sf) {
        shapeCellSet.add(`${sIdx}-${f}`)
        const m = openM + f
        if (m < clusterMinMidi) clusterMinMidi = m
        if (m > clusterMaxMidi) clusterMaxMidi = m
      }
    })
  }

  const anchorStr = span === 'full' ? 5 : (lick.anchorString ?? 5)
  const anchorOpenMidi = displayOpenMidis[anchorStr] ?? displayOpenMidis[5]
  const baseFretOnAnchor =
    (((rootChroma - (anchorOpenMidi % 12)) % 12) + 12) % 12

  const minNeckMidi = Math.min(...displayOpenMidis)
  const maxNeckMidi = Math.max(...displayOpenMidis) + frets

  let anchorRootMidi = anchorOpenMidi + baseFretOnAnchor
  const candidateAnchorMidis = [
    anchorRootMidi - 12,
    anchorRootMidi,
    anchorRootMidi + 12,
    anchorRootMidi + 24,
  ]

  let bestAnchor = anchorRootMidi
  let bestScore = Number.NEGATIVE_INFINITY

  for (const cand of candidateAnchorMidis) {
    const midis = relativeSemis.map((r) => cand + r)
    const minM = Math.min(...midis)
    const maxM = Math.max(...midis)
    const inRangeCount = midis.filter(
      (m) => m >= minNeckMidi && m <= maxNeckMidi,
    ).length

    let score = inRangeCount * 1000
    if (spanWindow && clusterMinMidi <= clusterMaxMidi) {
      const inClusterCount = midis.filter(
        (m) => m >= clusterMinMidi && m <= clusterMaxMidi,
      ).length
      score += inClusterCount * 220
    } else {
      if (minM >= minNeckMidi && maxM <= maxNeckMidi) score += 500
      const anchorFret = cand - anchorOpenMidi
      // In Full Neck mode, strongly prefer anchoring near the low neck (frets 0..5)
      if (anchorFret >= 0 && anchorFret <= 5) score += 160
      else if (anchorFret >= 0 && anchorFret <= 9) score += 80
      else if (anchorFret >= 0 && anchorFret <= 12) score += 40
      if (maxM <= maxNeckMidi - 2) score += 30
    }

    if (score > bestScore) {
      bestScore = score
      bestAnchor = cand
    }
  }
  anchorRootMidi = bestAnchor

  const resolvedSteps: ResolvedExerciseStep[] = []
  let prevFret: number | null = null
  let prevString: number | null = null

  // For multi-position spans (2..4 Pos) AND Full Neck, guide the lick smoothly
  // from the low target fret up through the high target fret around its climax so
  // switching 1 Pos -> 2 Pos -> 3 Pos -> 4 Pos -> Full Neck always visibly spans
  // the exact chosen fretboard region!
  const isGuidedSpan = span !== '1'
  const effectiveMinFret = spanWindow ? spanWindow.minFret : 0
  const effectiveMaxFret = spanWindow ? spanWindow.maxFret : frets

  let peakStepIdx = Math.max(1, Math.floor(lick.steps.length * 0.7))
  if (isGuidedSpan) {
    let maxRel = Number.NEGATIVE_INFINITY
    relativeSemis.forEach((r, idx) => {
      if (r >= maxRel) {
        maxRel = r
        peakStepIdx = idx
      }
    })
    if (peakStepIdx < 2) {
      peakStepIdx = Math.max(2, Math.floor(lick.steps.length * 0.72))
    }
  }

  for (let i = 0; i < lick.steps.length; i++) {
    const spec = lick.steps[i]
    let targetMidi = anchorRootMidi + relativeSemis[i]

    let guidedTargetFret: number | null = null
    if (isGuidedSpan) {
      const progress =
        i <= peakStepIdx
          ? peakStepIdx > 0
            ? i / peakStepIdx
            : 0
          : Math.max(
              0.15,
              1 -
                ((i - peakStepIdx) /
                  Math.max(1, lick.steps.length - 1 - peakStepIdx)) *
                  0.7,
            )
      const lowTarget = Math.min(effectiveMaxFret, effectiveMinFret + 1)
      const highTarget = Math.max(
        lowTarget,
        span === 'full' ? Math.max(15, frets - 1) : effectiveMaxFret,
      )
      guidedTargetFret = lowTarget + progress * (highTarget - lowTarget)
    }

    if (spanWindow && clusterMinMidi <= clusterMaxMidi) {
      while (targetMidi > clusterMaxMidi && targetMidi - 12 >= clusterMinMidi) {
        targetMidi -= 12
      }
      while (targetMidi < clusterMinMidi && targetMidi + 12 <= clusterMaxMidi) {
        targetMidi += 12
      }
    }

    while (targetMidi > maxNeckMidi && targetMidi - 12 >= minNeckMidi) {
      targetMidi -= 12
    }
    while (targetMidi < minNeckMidi && targetMidi + 12 <= maxNeckMidi) {
      targetMidi += 12
    }

    // Collect playable candidates; when climbing across 2..4 Pos or Full Neck,
    // allow clean octave transposition (+12 / +24 / -12) when needed to hit the
    // target neck zone while preserving exact scale degree & interval!
    let candidates = findPlayablePositionsForMidi(
      targetMidi,
      displayOpenMidis,
      frets,
    )
    if (
      isGuidedSpan &&
      guidedTargetFret !== null &&
      spec.technique !== 'palm_mute'
    ) {
      const hasNearTarget = candidates.some(
        (c) =>
          c.fret >= effectiveMinFret &&
          c.fret <= effectiveMaxFret &&
          Math.abs(c.fret - guidedTargetFret!) <= 2,
      )
      if (!hasNearTarget) {
        const octaveShifts =
          guidedTargetFret > effectiveMinFret + 5 ? [12, 24, -12] : [-12, 12]
        for (const shift of octaveShifts) {
          const shiftedMidi = targetMidi + shift
          if (shiftedMidi < minNeckMidi || shiftedMidi > maxNeckMidi) continue
          const alt = findPlayablePositionsForMidi(
            shiftedMidi,
            displayOpenMidis,
            frets,
          ).filter(
            (c) =>
              c.fret >= effectiveMinFret &&
              c.fret <= effectiveMaxFret &&
              Math.abs(c.fret - guidedTargetFret!) <= 3,
          )
          if (alt.length > 0) {
            candidates = alt
            break
          }
        }
      }
    }

    let chosen = candidates[0] ?? { stringIdx: 5, fret: 0 }
    if (candidates.length > 1) {
      let bestCandScore = Number.POSITIVE_INFINITY
      for (const c of candidates) {
        let penalty = 0

        if (spanWindow) {
          const inWindow =
            c.fret >= spanWindow.minFret && c.fret <= spanWindow.maxFret
          const inShape = shapeCellSet.has(`${c.stringIdx}-${c.fret}`)
          if (inShape) {
            penalty -= isGuidedSpan ? 30 : 45
          } else if (inWindow) {
            penalty -= isGuidedSpan ? 22 : 0
          } else {
            if (c.fret < spanWindow.minFret) {
              penalty += (spanWindow.minFret - c.fret) * 35
            } else {
              penalty += (c.fret - spanWindow.maxFret) * 35
            }
          }
        } else {
          if (typeof spec.preferredString === 'number') {
            penalty += Math.abs(c.stringIdx - spec.preferredString) * 4
          }

          if (typeof spec.minFret === 'number' && c.fret < spec.minFret) {
            penalty += (spec.minFret - c.fret) * 4
          }
        }

        if (guidedTargetFret !== null) {
          penalty += Math.abs(c.fret - guidedTargetFret) * 7.0
        }

        const isBend =
          spec.technique === 'bend_half' || spec.technique === 'bend_full'
        if (isBend && c.fret < 2) {
          penalty += 100
        }

        const sameStringTech =
          spec.technique === 'hammer' ||
          spec.technique === 'pull' ||
          spec.technique === 'slide_up' ||
          spec.technique === 'slide_down'
        if (
          sameStringTech &&
          prevString !== null &&
          c.stringIdx !== prevString
        ) {
          penalty += 14
        }

        if (prevFret !== null) {
          penalty += Math.abs(c.fret - prevFret) * (isGuidedSpan ? 0.7 : 1.4)
        }
        if (prevString !== null) {
          penalty += Math.abs(c.stringIdx - prevString) * 1.1
        }

        if (c.fret > 19) penalty += (c.fret - 19) * 2

        if (penalty < bestCandScore) {
          bestCandScore = penalty
          chosen = c
        }
      }
    }

    resolvedSteps.push(
      buildStep(
        i,
        chosen.stringIdx,
        chosen.fret,
        displayOpenMidis[chosen.stringIdx],
        scaleData.byChroma,
        spec.durationBeats,
        spec.technique ?? 'pick',
        spec.bendSemitones,
        spec.pickStroke,
      ),
    )

    prevFret = chosen.fret
    prevString = chosen.stringIdx
  }

  return {
    id: lick.id,
    title: lick.title,
    kind: 'lick',
    genre: lick.genre,
    difficulty: lick.difficulty,
    bpm: lick.bpm,
    feel: lick.feel,
    root,
    scale: lick.scale,
    tuning,
    whyItSounds: lick.whyItSounds,
    steps: resolvedSteps,
  }
}

type BoxNote = {
  stringIdx: number
  fret: number
  midi: number
}

function extractSpanBoxNotesAscending(
  root: string,
  scale: ScaleKey,
  tuning: TuningId,
  frets: number,
  offset: number,
  span: PositionSpan,
): { notes: BoxNote[]; minFret: number; maxFret: number } {
  const tuningDef = getTuningDef(tuning)
  const displayOpenMidis = tuningDef.midiLowToHigh.slice().reverse()

  if (span === '1') {
    const pattern = computePatternPositions({
      root,
      scale,
      tuning,
      frets,
      offset,
    })

    const lowToHigh = pattern.fretsByDisplayString.slice().reverse()
    const notes: BoxNote[] = []

    const firstStringFrets = lowToHigh[0] ?? []
    const anchorMin = firstStringFrets[0] ?? 0
    const clusterMax = anchorMin + 8

    for (let lowIdx = 0; lowIdx < lowToHigh.length; lowIdx++) {
      const displayIdx = 5 - lowIdx
      const openMidi = displayOpenMidis[displayIdx]
      const sf = lowToHigh[lowIdx] ?? []
      const inCluster = sf.filter((f) => f >= anchorMin - 3 && f <= clusterMax)
      const useFrets = inCluster.length > 0 ? inCluster : sf.slice(0, 3)

      for (const fret of useFrets) {
        notes.push({
          stringIdx: displayIdx,
          fret,
          midi: openMidi + fret,
        })
      }
    }

    const sorted = notes.sort((a, b) => a.midi - b.midi)
    const minFret =
      sorted.length > 0 ? Math.min(...sorted.map((n) => n.fret)) : 0
    const maxFret =
      sorted.length > 0 ? Math.max(...sorted.map((n) => n.fret)) : frets
    return { notes: sorted, minFret, maxFret }
  }

  // Multi-position diagonal linked path across 2, 3, 4 positions or Full Neck!
  const linked = computeLinkedPositionBoxes({
    root,
    scale,
    tuning,
    frets,
    offset,
    span,
  })
  const boxes = linked.boxesLowToHigh
  const boxCount = Math.max(1, boxes.length)
  const notes: BoxNote[] = []
  let prevMidi = -1

  for (let lowIdx = 0; lowIdx < 6; lowIdx++) {
    const displayIdx = 5 - lowIdx
    const openMidi = displayOpenMidis[displayIdx]
    const targetBoxIdx =
      boxCount <= 1 ? 0 : Math.round((lowIdx * (boxCount - 1)) / 5)

    // Combine current target box + next box on shift strings for smooth diagonal slide
    const candidateFrets = new Set<number>(boxes[targetBoxIdx]?.[lowIdx] ?? [])
    if (lowIdx === 5 && span === 'full') {
      // On the high e string in Full Neck mode, climb all the way up the neck!
      for (const b of boxes.slice(targetBoxIdx)) {
        for (const f of b[lowIdx] ?? []) candidateFrets.add(f)
      }
    }

    const sortedFrets = Array.from(candidateFrets)
      .filter((f) => f >= 0 && f <= frets && openMidi + f > prevMidi)
      .sort((a, b) => a - b)

    const limitPerStr =
      lowIdx === 5 && span === 'full' ? 6 : span === 'full' ? 4 : 3
    const chosen = sortedFrets.slice(0, limitPerStr)
    for (const fret of chosen) {
      const midi = openMidi + fret
      notes.push({ stringIdx: displayIdx, fret, midi })
      prevMidi = midi
    }
  }

  // Fallback if sparse on short neck
  if (notes.length < 6) {
    return extractSpanBoxNotesAscending(root, scale, tuning, frets, offset, '1')
  }

  const minFret = Math.min(...notes.map((n) => n.fret))
  const maxFret = Math.max(...notes.map((n) => n.fret))
  return { notes, minFret, maxFret }
}

/**
 * Find the closest in-range fret on a specific display string matching targetChroma
 * near a preferred hand center fret.
 */
function findFretOnStringNear(
  openMidi: number,
  targetChroma: number,
  centerFret: number,
  maxFret: number,
  minFret = 0,
): number | null {
  let bestFret: number | null = null
  let bestDist = Number.POSITIVE_INFINITY
  for (let f = minFret; f <= maxFret; f++) {
    if ((openMidi + f) % 12 === targetChroma) {
      const dist = Math.abs(f - centerFret)
      if (dist < bestDist) {
        bestDist = dist
        bestFret = f
      }
    }
  }
  return bestFret
}

/**
 * Pick modal chord tone chromas (Root, 3rd, 5th, 7th) directly from the active scale
 * so sweep picking & arpeggios automatically match Major, Minor, Dominant, Diminished,
 * Pentatonic, Blues, or Whole Tone!
 */
function getModalArpeggioChromas(chromas: readonly number[]): {
  root: number
  third: number
  fifth: number
  seventh: number
} {
  const n = chromas.length
  const root = chromas[0] ?? 0
  if (n >= 7) {
    return {
      root,
      third: chromas[2],
      fifth: chromas[4],
      seventh: chromas[6],
    }
  }
  if (n === 6) {
    // Blues (R, b3, 4, b5, 5, b7) or Whole Tone (R, 2, 3, #4, #5, b7)
    const hasPerfectFifth = chromas.some(
      (c) => (((c - root) % 12) + 12) % 12 === 7,
    )
    const third = hasPerfectFifth ? chromas[1] : chromas[2]
    const fifth = hasPerfectFifth ? chromas[4] : chromas[4]
    const seventh = chromas[5]
    return { root, third, fifth, seventh }
  }
  if (n === 5) {
    // Major Pentatonic (R, 2, 3, 5, 6) or Minor Pentatonic (R, b3, 4, 5, b7)
    const isMinorPent = chromas.some((c) => (((c - root) % 12) + 12) % 12 === 3)
    return isMinorPent
      ? { root, third: chromas[1], fifth: chromas[3], seventh: chromas[4] }
      : { root, third: chromas[2], fifth: chromas[3], seventh: chromas[4] }
  }
  return { root, third: root, fifth: root, seventh: root }
}

function buildSweepTriad3String(
  displayOpenMidis: readonly number[],
  chord: { root: number; third: number; fifth: number },
  frets: number,
  scaleByChroma: ReturnType<typeof getScaleData>['byChroma'],
  centerFret: number,
  span: PositionSpan,
): ResolvedExerciseStep[] {
  // 3-string sweep across G(2) -> B(1) -> e(0); chains ascending inversions when span > 1!
  const inversions: ReadonlyArray<readonly [number, number, number]> = [
    [chord.fifth, chord.root, chord.third],
    [chord.root, chord.third, chord.fifth],
    [chord.third, chord.fifth, chord.root],
  ]
  const invCount =
    span === '1'
      ? 1
      : span === '2'
        ? 2
        : span === '3'
          ? 3
          : Math.min(3, Math.max(2, Math.floor(frets / 6)))

  const seq: Array<{
    s: number
    f: number
    dur: number
    tech: GuitarTechnique
    stroke?: PickStroke
  }> = []

  const cycles = invCount === 1 ? 2 : invCount
  for (let c = 0; c < cycles; c++) {
    const [gChroma, bChroma, eChroma] =
      inversions[invCount === 1 ? 0 : c % inversions.length]
    const targetCenter =
      invCount === 1
        ? Math.min(frets - 3, Math.max(2, centerFret))
        : span === 'full'
          ? Math.min(
              frets - 3,
              Math.max(
                2,
                3 + c * Math.floor((frets - 6) / Math.max(1, cycles - 1)),
              ),
            )
          : Math.min(frets - 3, Math.max(2, centerFret + c * 4))

    const fB = findFretOnStringNear(
      displayOpenMidis[1],
      bChroma,
      targetCenter,
      frets,
      1,
    )
    if (fB === null) continue
    const fG = findFretOnStringNear(displayOpenMidis[2], gChroma, fB, frets, 0)
    const fE1 = findFretOnStringNear(displayOpenMidis[0], eChroma, fB, frets, 0)
    if (fG === null || fE1 === null) continue

    const highMidi1 = displayOpenMidis[0] + fE1
    let fE2 = fE1
    for (let f = fE1 + 1; f <= frets; f++) {
      const ch = (displayOpenMidis[0] + f) % 12
      if (ch === chord.root || ch === chord.third || ch === chord.fifth) {
        if (displayOpenMidis[0] + f > highMidi1) {
          fE2 = f
          break
        }
      }
    }

    const isLast = c === cycles - 1
    seq.push(
      {
        s: 2,
        f: fG,
        dur: 0.333,
        tech: c > 0 && invCount > 1 ? 'slide_up' : 'pick',
        stroke: 'sweep_down',
      },
      { s: 1, f: fB, dur: 0.333, tech: 'pick', stroke: 'sweep_down' },
      { s: 0, f: fE1, dur: 0.333, tech: 'pick', stroke: 'sweep_down' },
      ...(fE2 !== fE1
        ? [
            { s: 0, f: fE2, dur: 0.333, tech: 'hammer' as GuitarTechnique },
            { s: 0, f: fE1, dur: 0.333, tech: 'pull' as GuitarTechnique },
          ]
        : []),
      {
        s: 1,
        f: fB,
        dur: isLast ? 1 : 0.333,
        tech: isLast ? 'vibrato' : 'pick',
        stroke: isLast ? 'up' : 'sweep_up',
      },
      ...(!isLast
        ? [
            {
              s: 2,
              f: fG,
              dur: 0.333,
              tech: 'pick' as GuitarTechnique,
              stroke: 'sweep_up' as PickStroke,
            },
          ]
        : []),
    )
  }

  return seq.map((item, idx) =>
    buildStep(
      idx,
      item.s,
      item.f,
      displayOpenMidis[item.s],
      scaleByChroma,
      item.dur,
      item.tech,
      undefined,
      item.stroke,
    ),
  )
}

function buildSweep5String(
  displayOpenMidis: readonly number[],
  chord: { root: number; third: number; fifth: number },
  frets: number,
  scaleByChroma: ReturnType<typeof getScaleData>['byChroma'],
  centerFret: number,
  span: PositionSpan,
): ResolvedExerciseStep[] {
  // Classic 5-string CAGED sweep (A -> D -> G -> B -> e and back); chains 2nd shape up the neck when span > 1!
  const shapeCount = span === '1' ? 1 : 2
  const seq: Array<{
    s: number
    f: number
    dur: number
    tech: GuitarTechnique
    stroke?: PickStroke
  }> = []

  for (let c = 0; c < shapeCount; c++) {
    const targetCenter = Math.min(
      frets - 3,
      Math.max(2, centerFret + c * (span === 'full' ? 7 : 5)),
    )
    const aChroma = c === 0 ? chord.root : chord.third
    const dChroma = c === 0 ? chord.fifth : chord.root
    const gChroma = c === 0 ? chord.root : chord.fifth
    const bChroma = c === 0 ? chord.third : chord.root
    const eChroma = c === 0 ? chord.fifth : chord.third

    const fA1 = findFretOnStringNear(
      displayOpenMidis[4],
      aChroma,
      targetCenter,
      frets,
      1,
    )
    if (fA1 === null) continue
    const fD = findFretOnStringNear(displayOpenMidis[3], dChroma, fA1, frets, 0)
    const fG = findFretOnStringNear(displayOpenMidis[2], gChroma, fA1, frets, 0)
    const fB = findFretOnStringNear(displayOpenMidis[1], bChroma, fA1, frets, 0)
    const fE1 = findFretOnStringNear(
      displayOpenMidis[0],
      eChroma,
      fA1,
      frets,
      0,
    )
    if (fD === null || fG === null || fB === null || fE1 === null) continue

    let fE2: number | null = null
    for (let f = fE1 + 1; f <= frets; f++) {
      const ch = (displayOpenMidis[0] + f) % 12
      if (ch === chord.root || ch === chord.third || ch === chord.fifth) {
        fE2 = f
        break
      }
    }

    const isLast = c === shapeCount - 1
    seq.push(
      {
        s: 4,
        f: fA1,
        dur: 0.25,
        tech: c > 0 ? 'slide_up' : 'pick',
        stroke: 'sweep_down',
      },
      { s: 3, f: fD, dur: 0.25, tech: 'pick', stroke: 'sweep_down' },
      { s: 2, f: fG, dur: 0.25, tech: 'pick', stroke: 'sweep_down' },
      { s: 1, f: fB, dur: 0.25, tech: 'pick', stroke: 'sweep_down' },
      { s: 0, f: fE1, dur: 0.25, tech: 'pick', stroke: 'sweep_down' },
      ...(fE2 !== null
        ? [
            { s: 0, f: fE2, dur: 0.25, tech: 'hammer' as GuitarTechnique },
            { s: 0, f: fE1, dur: 0.25, tech: 'pull' as GuitarTechnique },
          ]
        : []),
      { s: 1, f: fB, dur: 0.25, tech: 'pick', stroke: 'sweep_up' },
      { s: 2, f: fG, dur: 0.25, tech: 'pick', stroke: 'sweep_up' },
      { s: 3, f: fD, dur: 0.25, tech: 'pick', stroke: 'sweep_up' },
      {
        s: 4,
        f: fA1,
        dur: isLast ? 1 : 0.25,
        tech: isLast ? 'vibrato' : 'pick',
        stroke: isLast ? 'up' : 'sweep_up',
      },
    )
  }

  return seq.map((item, idx) =>
    buildStep(
      idx,
      item.s,
      item.f,
      displayOpenMidis[item.s],
      scaleByChroma,
      item.dur,
      item.tech,
      undefined,
      item.stroke,
    ),
  )
}

function buildSweep7th4String(
  displayOpenMidis: readonly number[],
  chord: { root: number; third: number; fifth: number; seventh: number },
  frets: number,
  scaleByChroma: ReturnType<typeof getScaleData>['byChroma'],
  centerFret: number,
  span: PositionSpan,
): ResolvedExerciseStep[] {
  // 4-string modal 7th chord sweep across D(3) -> G(2) -> B(1) -> e(0)
  const shapeCount = span === '1' ? 1 : 2
  const seq: Array<{
    s: number
    f: number
    dur: number
    tech: GuitarTechnique
    stroke?: PickStroke
  }> = []

  for (let c = 0; c < shapeCount; c++) {
    const targetCenter = Math.min(
      frets - 3,
      Math.max(2, centerFret + c * (span === 'full' ? 6 : 4)),
    )
    const dChroma = c === 0 ? chord.root : chord.fifth
    const gChroma = c === 0 ? chord.third : chord.seventh
    const bChroma = c === 0 ? chord.fifth : chord.root
    const eChroma = c === 0 ? chord.seventh : chord.third

    const fD = findFretOnStringNear(
      displayOpenMidis[3],
      dChroma,
      targetCenter,
      frets,
      1,
    )
    if (fD === null) continue
    const fG = findFretOnStringNear(displayOpenMidis[2], gChroma, fD, frets, 0)
    const fB = findFretOnStringNear(displayOpenMidis[1], bChroma, fD, frets, 0)
    const fE1 = findFretOnStringNear(displayOpenMidis[0], eChroma, fD, frets, 0)
    if (fG === null || fB === null || fE1 === null) continue

    let fE2: number | null = null
    for (let f = fE1 + 1; f <= frets; f++) {
      const ch = (displayOpenMidis[0] + f) % 12
      if (ch === chord.root || ch === chord.fifth) {
        fE2 = f
        break
      }
    }

    const isLast = c === shapeCount - 1
    seq.push(
      {
        s: 3,
        f: fD,
        dur: 0.25,
        tech: c > 0 ? 'slide_up' : 'pick',
        stroke: 'sweep_down',
      },
      { s: 2, f: fG, dur: 0.25, tech: 'pick', stroke: 'sweep_down' },
      { s: 1, f: fB, dur: 0.25, tech: 'pick', stroke: 'sweep_down' },
      { s: 0, f: fE1, dur: 0.25, tech: 'pick', stroke: 'sweep_down' },
      ...(fE2 !== null
        ? [
            { s: 0, f: fE2, dur: 0.5, tech: 'hammer' as GuitarTechnique },
            { s: 0, f: fE1, dur: 0.25, tech: 'pull' as GuitarTechnique },
          ]
        : []),
      { s: 1, f: fB, dur: 0.25, tech: 'pick', stroke: 'sweep_up' },
      { s: 2, f: fG, dur: 0.25, tech: 'pick', stroke: 'sweep_up' },
      {
        s: 3,
        f: fD,
        dur: isLast ? 1 : 0.25,
        tech: isLast ? 'vibrato' : 'pick',
        stroke: isLast ? 'up' : 'sweep_up',
      },
    )
  }

  return seq.map((item, idx) =>
    buildStep(
      idx,
      item.s,
      item.f,
      displayOpenMidis[item.s],
      scaleByChroma,
      item.dur,
      item.tech,
      undefined,
      item.stroke,
    ),
  )
}

/**
 * Procedurally generates 20 playable technique exercises across 6 technique categories
 * (Sweep Picking, Arpeggios, Legato, Speed & Picking, String Skipping, Modal & Neck)
 * tailored to ANY Key, Scale/Mode, Position, Span (1/2/3/4 Pos or Full Neck),
 * and Standard or Drop D tuning.
 */
export function generateProceduralDrills(options: {
  root: string
  scale: ScaleKey
  tuning: TuningId
  frets: number
  offset: number
  span?: PositionSpan
}): ResolvedExercise[] {
  const { root, scale, tuning, frets, offset, span = '1' } = options
  const scaleData = getScaleData(root, scale)
  const tuningDef = getTuningDef(tuning)
  const displayOpenMidis = tuningDef.midiLowToHigh.slice().reverse()
  const scaleChromaSet = new Set(scaleData.chromas)
  const chord = getModalArpeggioChromas(scaleData.chromas)

  const {
    notes: boxNotes,
    minFret: spanMinFret,
    maxFret: spanMaxFret,
  } = extractSpanBoxNotesAscending(root, scale, tuning, frets, offset, span)
  const primaryBoxCenter = Math.round(
    (spanMinFret + Math.min(spanMaxFret, spanMinFret + 6)) / 2,
  )

  const makeSteps = (
    seq: Array<{
      note: BoxNote
      duration?: number
      technique?: GuitarTechnique
      pickStroke?: PickStroke
    }>,
  ): ResolvedExerciseStep[] =>
    seq.map((item, idx) =>
      buildStep(
        idx,
        item.note.stringIdx,
        item.note.fret,
        displayOpenMidis[item.note.stringIdx],
        scaleData.byChroma,
        item.duration ?? 0.5,
        item.technique ?? 'pick',
        undefined,
        item.pickStroke,
      ),
    )

  const drills: ResolvedExercise[] = []

  // ==================== 1. SWEEP PICKING (3) ====================
  const sweep3Steps = buildSweepTriad3String(
    displayOpenMidis,
    chord,
    frets,
    scaleData.byChroma,
    primaryBoxCenter,
    span,
  )
  if (sweep3Steps.length >= 6) {
    drills.push({
      id: 'drill-sweep-3-string',
      title: '3-String Triad Sweep (G–B–e)',
      kind: 'drill',
      techniqueCategory: 'sweep_picking',
      difficulty: 'beginner',
      bpm: 108,
      feel: 'straight',
      root,
      scale,
      tuning,
      whyItSounds:
        'Essential starter sweep pattern across the top 3 strings: glide down in one fluid stroke, hammer/pull at the peak, and sweep cleanly back up.',
      steps: sweep3Steps,
    })
  }

  const sweep5Steps = buildSweep5String(
    displayOpenMidis,
    chord,
    frets,
    scaleData.byChroma,
    primaryBoxCenter,
    span,
  )
  if (sweep5Steps.length >= 8) {
    drills.push({
      id: 'drill-sweep-5-string',
      title: '5-String Full-Neck Sweep Arpeggio',
      kind: 'drill',
      techniqueCategory: 'sweep_picking',
      difficulty: 'shred',
      bpm: 124,
      feel: 'straight',
      root,
      scale,
      tuning,
      whyItSounds:
        'Iconic metalcore & neo-classical 5-string sweep across 2 full octaves—roll your fretting fingers cleanly so notes never bleed together.',
      steps: sweep5Steps,
    })
  }

  const sweep7Steps = buildSweep7th4String(
    displayOpenMidis,
    chord,
    frets,
    scaleData.byChroma,
    primaryBoxCenter,
    span,
  )
  if (sweep7Steps.length >= 6) {
    drills.push({
      id: 'drill-sweep-7th-4-string',
      title: '4-String Modal 7th Sweep',
      kind: 'drill',
      techniqueCategory: 'sweep_picking',
      difficulty: 'shred',
      bpm: 118,
      feel: 'straight',
      root,
      scale,
      tuning,
      whyItSounds:
        'Sweeps straight through the mode’s 7th chord (maj7, m7, dom7, or m7b5) across strings D–G–B–e for sleek modern fusion & prog leads.',
      steps: sweep7Steps,
    })
  }

  // ==================== 2. ARPEGGIOS & FAST CLIMBS (4) ====================
  // 2a. Fast Ascending 3-Octave Arpeggio Climb
  {
    const triadChromas = new Set([chord.root, chord.third, chord.fifth])
    const buildArpClimb = (minF: number, maxF: number) => {
      const out: Array<{
        note: BoxNote
        duration: number
        technique: GuitarTechnique
        pickStroke?: PickStroke
      }> = []
      let prevMidi = displayOpenMidis[5] - 1
      let prevStr = 5
      for (const sIdx of [5, 4, 3, 2, 1, 0]) {
        const openMidi = displayOpenMidis[sIdx]
        let addedOnStr = 0
        for (let f = minF; f <= maxF; f++) {
          const midi = openMidi + f
          if (midi > prevMidi && triadChromas.has(midi % 12)) {
            const isSlide =
              addedOnStr > 0 &&
              out.length > 0 &&
              f - out[out.length - 1].note.fret >= 3
            out.push({
              note: { stringIdx: sIdx, fret: f, midi },
              duration: 0.25,
              technique:
                addedOnStr === 0 ? 'pick' : isSlide ? 'slide_up' : 'hammer',
              pickStroke:
                addedOnStr === 0 ? (sIdx < prevStr ? 'down' : 'up') : undefined,
            })
            prevMidi = midi
            prevStr = sIdx
            addedOnStr++
            if (addedOnStr === 2) break
          }
        }
      }
      return out
    }

    const bounded =
      span === 'full'
        ? buildArpClimb(0, frets)
        : buildArpClimb(spanMinFret, spanMaxFret)
    const climb = bounded.length >= 6 ? bounded : buildArpClimb(0, frets)
    if (climb.length >= 6) {
      climb[climb.length - 1] = {
        ...climb[climb.length - 1],
        duration: 1.25,
        technique: 'vibrato',
      }
      drills.push({
        id: 'drill-arp-fast-ascending',
        title: 'Fast Ascending 3-Octave Arpeggio',
        kind: 'drill',
        techniqueCategory: 'arpeggios',
        difficulty: 'shred',
        bpm: 132,
        feel: 'straight',
        root,
        scale,
        tuning,
        whyItSounds:
          'Rockets diagonally across 2 notes per string through R–3–5 triad tones from the low neck all the way to the high frets.',
        steps: makeSteps(climb),
      })
    }
  }

  // 2b. Modal 7th Chord Arpeggio (1-3-5-7)
  {
    const seventhSet = new Set([
      chord.root,
      chord.third,
      chord.fifth,
      chord.seventh,
    ])
    const seventhNotes = boxNotes.filter((bn) => seventhSet.has(bn.midi % 12))
    if (seventhNotes.length >= 4) {
      const seq = [...seventhNotes, ...seventhNotes.slice(0, -1).reverse()]
      drills.push({
        id: 'drill-arp-modal-7th',
        title: 'Modal 7th Arpeggio (1–3–5–7)',
        kind: 'drill',
        techniqueCategory: 'arpeggios',
        difficulty: 'intermediate',
        bpm: 112,
        feel: 'straight',
        root,
        scale,
        tuning,
        whyItSounds:
          'Highlights the exact 7th-chord skeleton living inside your current fretboard position—essential for jazz, rock, and melodic soloing.',
        steps: makeSteps(
          seq.map((note, idx) => ({
            note,
            duration: idx === seq.length - 1 ? 1 : 0.5,
            technique: idx === seq.length - 1 ? 'vibrato' : 'pick',
            pickStroke: idx % 2 === 0 ? 'down' : 'up',
          })),
        ),
      })
    }
  }

  // 2c. Diatonic Triad Climber (I -> ii -> iii -> IV)
  if (boxNotes.length >= 10) {
    const seq: BoxNote[] = []
    for (let deg = 0; deg <= Math.min(5, boxNotes.length - 5); deg++) {
      seq.push(boxNotes[deg], boxNotes[deg + 2], boxNotes[deg + 4])
    }
    drills.push({
      id: 'drill-arp-diatonic-triads',
      title: 'Ascending Diatonic Triads (I–ii–iii–IV)',
      kind: 'drill',
      techniqueCategory: 'arpeggios',
      difficulty: 'intermediate',
      bpm: 116,
      feel: 'straight',
      root,
      scale,
      tuning,
      whyItSounds:
        'Chains consecutive 3-note triads up the mode in triplets—builds instant fretboard vision for neo-classical and fusion runs.',
      steps: makeSteps(
        seq.map((note, idx) => ({
          note,
          duration: 0.333,
          technique: idx % 3 === 1 ? 'hammer' : 'pick',
          pickStroke: idx % 3 === 0 ? 'down' : idx % 3 === 2 ? 'up' : undefined,
        })),
      ),
    })
  }

  // 2d. Rolling Triad Builder (Beginner)
  {
    const triadSet = new Set([chord.root, chord.third, chord.fifth])
    const triadNotes = boxNotes.filter((bn) => triadSet.has(bn.midi % 12))
    if (triadNotes.length >= 4) {
      const seq: BoxNote[] = []
      for (let i = 0; i < Math.min(triadNotes.length - 2, 5); i++) {
        seq.push(
          triadNotes[i],
          triadNotes[i + 1],
          triadNotes[i + 2],
          triadNotes[i + 1],
        )
      }
      drills.push({
        id: 'drill-arp-rolling-triad',
        title: 'Rolling Triad Builder (1–3–5–3)',
        kind: 'drill',
        techniqueCategory: 'arpeggios',
        difficulty: 'beginner',
        bpm: 102,
        feel: 'straight',
        root,
        scale,
        tuning,
        whyItSounds:
          'Approachable rolling arpeggio workout that teaches clean chord-tone targeting and relaxed alternate picking.',
        steps: makeSteps(
          seq.map((note, idx) => ({
            note,
            duration: 0.5,
            technique: 'pick',
            pickStroke: idx % 2 === 0 ? 'down' : 'up',
          })),
        ),
      })
    }
  }

  // ==================== 3. LEGATO (4) ====================
  // 3a. Pure Legato 3NPS Ascent & Descent (auto-inserts slides on multi-position shifts!)
  if (boxNotes.length >= 6) {
    const up = boxNotes.map((note, idx) => {
      const prev = idx > 0 ? boxNotes[idx - 1] : null
      const sameStr = prev !== null && prev.stringIdx === note.stringIdx
      const isShiftSlide = sameStr && note.fret - prev.fret >= 3
      return {
        note,
        duration: 0.25,
        technique: (sameStr
          ? isShiftSlide
            ? 'slide_up'
            : 'hammer'
          : 'pick') as GuitarTechnique,
        pickStroke: sameStr ? undefined : ('down' as PickStroke),
      }
    })
    const descNotes = boxNotes.slice(0, -1).reverse()
    const down = descNotes.map((note, idx) => {
      const prev =
        idx === 0 ? boxNotes[boxNotes.length - 1] : descNotes[idx - 1]
      const sameStr = prev.stringIdx === note.stringIdx
      const isShiftSlide = sameStr && prev.fret - note.fret >= 3
      return {
        note,
        duration: idx === descNotes.length - 1 ? 1 : 0.25,
        technique: (idx === descNotes.length - 1
          ? 'vibrato'
          : sameStr
            ? isShiftSlide
              ? 'slide_down'
              : 'pull'
            : 'pick') as GuitarTechnique,
        pickStroke: sameStr ? undefined : ('up' as PickStroke),
      }
    })
    drills.push({
      id: 'drill-legato-pure-box',
      title: 'Pure Legato Ascent & Descent',
      kind: 'drill',
      techniqueCategory: 'legato',
      difficulty: 'intermediate',
      bpm: 126,
      feel: 'straight',
      root,
      scale,
      tuning,
      whyItSounds:
        'Pick ONLY the first note on each string—hammer-on going up and pull-off coming down for smooth, liquid rock/fusion flow.',
      steps: makeSteps([...up, ...down]),
    })
  }

  // 3b. Hammer-On / Pull-Off Trill Endurance
  if (boxNotes.length >= 6) {
    const pairs: Array<[BoxNote, BoxNote]> = []
    for (let i = 0; i < boxNotes.length - 1 && pairs.length < 4; i++) {
      if (boxNotes[i].stringIdx === boxNotes[i + 1].stringIdx) {
        pairs.push([boxNotes[i], boxNotes[i + 1]])
        i += 1
      }
    }
    if (pairs.length >= 2) {
      const seq: Array<{
        note: BoxNote
        duration: number
        technique: GuitarTechnique
        pickStroke?: PickStroke
      }> = []
      for (const [a, b] of pairs) {
        seq.push(
          { note: a, duration: 0.25, technique: 'pick', pickStroke: 'down' },
          { note: b, duration: 0.25, technique: 'hammer' },
          { note: a, duration: 0.25, technique: 'pull' },
          { note: b, duration: 0.25, technique: 'hammer' },
        )
      }
      drills.push({
        id: 'drill-legato-trills',
        title: 'Legato Trill & Finger Endurance',
        kind: 'drill',
        techniqueCategory: 'legato',
        difficulty: 'beginner',
        bpm: 104,
        feel: 'straight',
        root,
        scale,
        tuning,
        whyItSounds:
          'Builds crisp left-hand hammer-on and pull-off strength across string pairs without relying on heavy picking.',
        steps: makeSteps(seq),
      })
    }
  }

  // 3c. Single-String Legato Climber (Satriani style on G string)
  {
    const gOpen = displayOpenMidis[2]
    const collectG = (minF: number, maxF: number) => {
      const list: BoxNote[] = []
      for (let f = minF; f <= maxF; f++) {
        const midi = gOpen + f
        if (scaleChromaSet.has(midi % 12)) {
          list.push({ stringIdx: 2, fret: f, midi })
        }
      }
      return list
    }
    const minG = span === 'full' ? 2 : Math.max(0, spanMinFret)
    const maxG = span === 'full' ? frets : Math.min(frets, spanMaxFret + 2)
    let gScaleNotes = collectG(minG, maxG)
    if (gScaleNotes.length < 4) {
      gScaleNotes = collectG(Math.max(0, spanMinFret), frets)
    }
    if (gScaleNotes.length >= 4) {
      const seq: Array<{
        note: BoxNote
        duration: number
        technique: GuitarTechnique
        pickStroke?: PickStroke
      }> = []
      const maxBursts =
        span === '1'
          ? 2
          : span === '2'
            ? 3
            : span === '3'
              ? 4
              : span === '4'
                ? 5
                : 6
      const lastStart = Math.min(maxBursts - 1, gScaleNotes.length - 3)
      for (let i = 0; i <= lastStart; i++) {
        seq.push(
          {
            note: gScaleNotes[i],
            duration: 0.333,
            technique: i === 0 ? 'pick' : 'slide_up',
            pickStroke: i === 0 ? 'down' : undefined,
          },
          { note: gScaleNotes[i + 1], duration: 0.333, technique: 'hammer' },
          { note: gScaleNotes[i + 2], duration: 0.333, technique: 'hammer' },
        )
      }
      seq.push({
        note: gScaleNotes[Math.min(gScaleNotes.length - 1, lastStart + 3)],
        duration: 1,
        technique: 'vibrato',
      })
      drills.push({
        id: 'drill-legato-single-string',
        title: 'Single-String Legato Climber (G String)',
        kind: 'drill',
        techniqueCategory: 'legato',
        difficulty: 'shred',
        bpm: 138,
        feel: 'straight',
        root,
        scale,
        tuning,
        whyItSounds:
          'Glides horizontally up the G string in fluid 3-note legato bursts—teaches true linear mode mastery along one string.',
        steps: makeSteps(seq),
      })
    }
  }

  // 3d. Rolling Legato Sextuplets (1-2-3-2-3-4) — distributes bursts across full span!
  if (boxNotes.length >= 8) {
    const seq: Array<{
      note: BoxNote
      duration: number
      technique: GuitarTechnique
      pickStroke?: PickStroke
    }> = []
    const maxStart = boxNotes.length - 4
    const burstCount = span === '1' ? 3 : Math.min(4, maxStart + 1)
    for (let b = 0; b < burstCount; b++) {
      const i =
        burstCount <= 1 ? 0 : Math.round((b * maxStart) / (burstCount - 1))
      const group = [
        boxNotes[i],
        boxNotes[i + 1],
        boxNotes[i + 2],
        boxNotes[i + 1],
        boxNotes[i + 2],
        boxNotes[i + 3],
      ]
      group.forEach((note, gIdx) => {
        const sameStr = gIdx > 0 && group[gIdx - 1].stringIdx === note.stringIdx
        const goingUp = gIdx > 0 && note.midi > group[gIdx - 1].midi
        seq.push({
          note,
          duration: 0.25,
          technique: sameStr ? (goingUp ? 'hammer' : 'pull') : 'pick',
          pickStroke: sameStr ? undefined : 'down',
        })
      })
    }
    drills.push({
      id: 'drill-legato-sextuplets',
      title: 'Rolling Legato Bursts (1-2-3-2-3-4)',
      kind: 'drill',
      techniqueCategory: 'legato',
      difficulty: 'shred',
      bpm: 136,
      feel: 'straight',
      root,
      scale,
      tuning,
      whyItSounds:
        'Classic Vai & Petrucci rolling 6-note legato pattern that builds effortless shred fluidity across string transitions.',
      steps: makeSteps(seq),
    })
  }

  // ==================== 4. SPEED & PICKING (4) ====================
  // 4a. Box Run (Up & Down)
  if (boxNotes.length >= 4) {
    const upDown = [...boxNotes, ...boxNotes.slice(0, -1).reverse()]
    drills.push({
      id: 'drill-box-run',
      title: 'Box Run (Up & Down)',
      kind: 'drill',
      techniqueCategory: 'picking_speed',
      difficulty: 'beginner',
      bpm: 96,
      feel: 'straight',
      root,
      scale,
      tuning,
      whyItSounds:
        'Builds strict alternate picking (down-up-down-up) and locks the full position shape into muscle memory across all 6 strings.',
      steps: makeSteps(
        upDown.map((note, idx) => ({
          note,
          duration: idx === upDown.length - 1 ? 1 : 0.5,
          technique: idx === upDown.length - 1 ? 'vibrato' : 'pick',
          pickStroke: idx % 2 === 0 ? 'down' : 'up',
        })),
      ),
    })
  }

  // 4b. Sequences in 3s — scales across entire selected span!
  if (boxNotes.length >= 6) {
    const seq3: BoxNote[] = []
    const maxIdx = boxNotes.length - 3
    const groupCount = Math.min(maxIdx + 1, span === '1' ? 8 : 9)
    for (let g = 0; g < groupCount; g++) {
      const i =
        span === '1' || groupCount <= 1
          ? g
          : Math.round((g * maxIdx) / (groupCount - 1))
      seq3.push(boxNotes[i], boxNotes[i + 1], boxNotes[i + 2])
    }
    drills.push({
      id: 'drill-seq-3s',
      title: 'Sequences in 3s (1-2-3, 2-3-4)',
      kind: 'drill',
      techniqueCategory: 'picking_speed',
      difficulty: 'intermediate',
      bpm: 114,
      feel: 'straight',
      root,
      scale,
      tuning,
      whyItSounds:
        'Classic rock and metal 3-note triplet grouping that turns a plain scale box into flowing melodic phrasing.',
      steps: makeSteps(
        seq3.map((note, idx) => ({
          note,
          duration: 0.333,
          technique: 'pick',
          pickStroke: idx % 2 === 0 ? 'down' : 'up',
        })),
      ),
    })
  }

  // 4c. Sequences in 4s — scales across entire selected span!
  if (boxNotes.length >= 7) {
    const seq4: BoxNote[] = []
    const maxIdx = boxNotes.length - 4
    const groupCount = Math.min(maxIdx + 1, span === '1' ? 6 : 7)
    for (let g = 0; g < groupCount; g++) {
      const i =
        span === '1' || groupCount <= 1
          ? g
          : Math.round((g * maxIdx) / (groupCount - 1))
      seq4.push(boxNotes[i], boxNotes[i + 1], boxNotes[i + 2], boxNotes[i + 3])
    }
    drills.push({
      id: 'drill-seq-4s',
      title: 'Sequences in 4s (1-2-3-4)',
      kind: 'drill',
      techniqueCategory: 'picking_speed',
      difficulty: 'intermediate',
      bpm: 112,
      feel: 'straight',
      root,
      scale,
      tuning,
      whyItSounds:
        '16th-note 4-note alternate-picking cascades develop hand synchronization and clean string-crossing control.',
      steps: makeSteps(
        seq4.map((note, idx) => ({
          note,
          duration: 0.25,
          technique: 'pick',
          pickStroke: idx % 2 === 0 ? 'down' : 'up',
        })),
      ),
    })
  }

  // 4d. Paul Gilbert 6-Note Alternate-Picking Pattern
  if (boxNotes.length >= 9) {
    const seq: BoxNote[] = []
    for (let i = 0; i <= Math.min(6, boxNotes.length - 4); i += 3) {
      seq.push(
        boxNotes[i],
        boxNotes[i + 1],
        boxNotes[i + 2],
        boxNotes[i + 3],
        boxNotes[i + 2],
        boxNotes[i + 1],
      )
    }
    drills.push({
      id: 'drill-picking-gilbert-6',
      title: 'Paul Gilbert 6-Note Speed Lick',
      kind: 'drill',
      techniqueCategory: 'picking_speed',
      difficulty: 'shred',
      bpm: 144,
      feel: 'straight',
      root,
      scale,
      tuning,
      whyItSounds:
        'The famous 1-2-3-4-3-2 alternate-picking engine—starts on a downstroke and keeps inside/outside string changes laser tight.',
      steps: makeSteps(
        seq.map((note, idx) => ({
          note,
          duration: 0.25,
          technique: 'pick',
          pickStroke: idx % 2 === 0 ? 'down' : 'up',
        })),
      ),
    })
  }

  // ==================== 5. STRING SKIPPING (2) ====================
  // 5a. String-Skipping Arpeggio (Wide Voicing)
  {
    const skipOrder = [5, 3, 1, 4, 2, 0] // E -> D -> B, A -> G -> e
    const skipNotes: Array<{
      note: BoxNote
      duration: number
      technique: GuitarTechnique
      pickStroke?: PickStroke
    }> = []
    const byStr = new Map<number, BoxNote[]>()
    for (const bn of boxNotes) {
      const arr = byStr.get(bn.stringIdx) ?? []
      arr.push(bn)
      byStr.set(bn.stringIdx, arr)
    }

    for (const sIdx of skipOrder) {
      const notesOnStr = byStr.get(sIdx) ?? []
      if (notesOnStr.length >= 2) {
        skipNotes.push(
          {
            note: notesOnStr[0],
            duration: 0.25,
            technique: 'pick',
            pickStroke: 'down',
          },
          {
            note: notesOnStr[notesOnStr.length - 1],
            duration: 0.25,
            technique: 'hammer',
          },
        )
      } else if (notesOnStr.length === 1) {
        skipNotes.push({
          note: notesOnStr[0],
          duration: 0.25,
          technique: 'pick',
          pickStroke: 'down',
        })
      }
    }

    if (skipNotes.length >= 6) {
      skipNotes[skipNotes.length - 1] = {
        ...skipNotes[skipNotes.length - 1],
        duration: 1,
        technique: 'vibrato',
      }
      drills.push({
        id: 'drill-skip-wide-arp',
        title: 'String-Skipping Wide Arpeggio',
        kind: 'drill',
        techniqueCategory: 'string_skipping',
        difficulty: 'shred',
        bpm: 118,
        feel: 'straight',
        root,
        scale,
        tuning,
        whyItSounds:
          'Skips adjacent strings (6→4→2, 5→3→1) with hammer-on pairs for huge, modern prog & Paul Gilbert wide-interval leaps.',
        steps: makeSteps(skipNotes),
      })
    }
  }

  // 5b. Scalar Wide-Interval Skipper (6ths)
  if (boxNotes.length >= 10) {
    const seq: BoxNote[] = []
    for (let i = 0; i < Math.min(6, boxNotes.length - 5); i++) {
      seq.push(boxNotes[i], boxNotes[i + 5])
    }
    drills.push({
      id: 'drill-skip-wide-6ths',
      title: 'Wide-Interval 6ths String Skipper',
      kind: 'drill',
      techniqueCategory: 'string_skipping',
      difficulty: 'intermediate',
      bpm: 108,
      feel: 'straight',
      root,
      scale,
      tuning,
      whyItSounds:
        'Jumps wide 6th intervals across strings to sharpen right-hand picking accuracy and unlock singing melodic leaps.',
      steps: makeSteps(
        seq.map((note, idx) => ({
          note,
          duration: 0.5,
          technique: 'pick',
          pickStroke: idx % 2 === 0 ? 'down' : 'up',
        })),
      ),
    })
  }

  // ==================== 6. MODAL & NECK MASTERY (3) ====================
  // 6a. Characteristic-Tone (or Root) Pedal Drill
  if (boxNotes.length >= 5) {
    const charTone = boxNotes.find((bn) => {
      const c = ((bn.midi % 12) + 12) % 12
      return scaleData.byChroma.get(c)?.isCharacteristic
    })
    const rootTone = boxNotes.find((bn) => {
      const c = ((bn.midi % 12) + 12) % 12
      return scaleData.byChroma.get(c)?.isRoot
    })
    const pedal = charTone ?? rootTone ?? boxNotes[0]
    const pedalInfo = scaleData.byChroma.get(((pedal.midi % 12) + 12) % 12)

    const melodyNotes = boxNotes
      .filter((bn) => bn.midi !== pedal.midi)
      .slice(0, 7)

    const pedalSeq: Array<{
      note: BoxNote
      duration: number
      technique: GuitarTechnique
      pickStroke?: PickStroke
    }> = []
    for (const target of melodyNotes) {
      pedalSeq.push({
        note: pedal,
        duration: 0.5,
        technique: 'palm_mute',
        pickStroke: 'down',
      })
      pedalSeq.push({
        note: target,
        duration: 0.5,
        technique: 'pick',
        pickStroke: 'up',
      })
    }
    pedalSeq.push({ note: pedal, duration: 1, technique: 'vibrato' })

    const toneLabel = pedalInfo
      ? `${pedalInfo.note} (${pedalInfo.interval})`
      : 'Root'
    drills.push({
      id: 'drill-pedal-mode',
      title: `Mode Pedal Drill (${toneLabel})`,
      kind: 'drill',
      techniqueCategory: 'modal_mastery',
      difficulty: 'intermediate',
      bpm: 112,
      feel: 'straight',
      root,
      scale,
      tuning,
      whyItSounds: charTone
        ? `Bounces every scale tone against the amber ${toneLabel} so your ears lock onto this mode's signature color.`
        : `Alternates scale notes against the ${toneLabel} pedal for tight rhythm and interval ear training.`,
      steps: makeSteps(pedalSeq),
    })
  }

  // 6b. Horizontal Neck Climber
  {
    const rootChroma = scaleData.chromas[0] ?? 0
    const climberNotes: Array<{
      note: BoxNote
      duration: number
      technique: GuitarTechnique
      pickStroke?: PickStroke
    }> = []

    let prevMidi = displayOpenMidis[5] + 2
    for (const sIdx of [5, 4, 3, 2, 1, 0]) {
      const openMidi = displayOpenMidis[sIdx]
      const onString: BoxNote[] = []
      for (let f = 0; f <= frets; f++) {
        const midi = openMidi + f
        if (midi > prevMidi && scaleChromaSet.has(midi % 12)) {
          onString.push({ stringIdx: sIdx, fret: f, midi })
          if (onString.length === 3) break
        }
      }
      if (onString.length > 0) {
        onString.forEach((bn, idx) => {
          climberNotes.push({
            note: bn,
            duration: 0.5,
            technique: idx === 1 ? 'hammer' : idx === 2 ? 'slide_up' : 'pick',
            pickStroke: idx === 0 ? 'down' : undefined,
          })
          prevMidi = bn.midi
        })
      }
    }

    const highOpen = displayOpenMidis[0]
    for (let f = 0; f <= frets; f++) {
      const midi = highOpen + f
      if (midi > prevMidi && midi % 12 === rootChroma) {
        climberNotes.push({
          note: { stringIdx: 0, fret: f, midi },
          duration: 1.5,
          technique: 'vibrato',
        })
        break
      }
    }

    if (climberNotes.length >= 6) {
      drills.push({
        id: 'drill-neck-climber',
        title: 'Horizontal Neck Climber',
        kind: 'drill',
        techniqueCategory: 'modal_mastery',
        difficulty: 'shred',
        bpm: 122,
        feel: 'straight',
        root,
        scale,
        tuning,
        whyItSounds:
          'Breaks out of vertical boxes by sliding diagonally across the neck from the low frets up to a soaring high root.',
        steps: makeSteps(climberNotes),
      })
    }
  }

  // 6c. Scale Spider Warmup (Beginner left-hand independence)
  if (boxNotes.length >= 8) {
    const byStr = new Map<number, BoxNote[]>()
    for (const bn of boxNotes) {
      const arr = byStr.get(bn.stringIdx) ?? []
      arr.push(bn)
      byStr.set(bn.stringIdx, arr)
    }
    const spiderSeq: Array<{
      note: BoxNote
      duration: number
      technique: GuitarTechnique
      pickStroke?: PickStroke
    }> = []
    for (const sIdx of [5, 4, 3, 2, 1, 0]) {
      const arr = byStr.get(sIdx) ?? []
      const ordered = sIdx % 2 === 1 ? arr : arr.slice().reverse()
      ordered.forEach((note, idx) => {
        spiderSeq.push({
          note,
          duration: 0.5,
          technique: 'pick',
          pickStroke: idx % 2 === 0 ? 'down' : 'up',
        })
      })
    }
    if (spiderSeq.length >= 8) {
      drills.push({
        id: 'drill-spider-warmup',
        title: 'Alternating Scale Spider Warmup',
        kind: 'drill',
        techniqueCategory: 'modal_mastery',
        difficulty: 'beginner',
        bpm: 92,
        feel: 'straight',
        root,
        scale,
        tuning,
        whyItSounds:
          'Alternates ascending and descending directions on every string—great 2-minute finger independence warmup before jamming.',
        steps: makeSteps(spiderSeq),
      })
    }
  }

  return drills
}
