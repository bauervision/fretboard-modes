// src/utils/patterns.ts

import { getScaleData, getTuningDef, type TuningId } from './music'
import {
  getPatternStrategy,
  resolveScaleDef,
  type PatternStrategy,
  type ScaleKey,
} from './scales'
import { clampMod } from './ui'

export type PositionSpan = '1' | '2' | '3' | '4' | 'full'

export const POSITION_SPAN_OPTIONS: readonly {
  id: PositionSpan
  label: string
  shortLabel: string
}[] = [
  { id: '1', label: '1 Pos (In Shape)', shortLabel: '1 Pos' },
  { id: '2', label: '2 Positions', shortLabel: '2 Pos' },
  { id: '3', label: '3 Positions', shortLabel: '3 Pos' },
  { id: '4', label: '4 Positions', shortLabel: '4 Pos' },
  { id: 'full', label: 'Full Neck', shortLabel: 'Full Neck' },
] as const

export type PatternOptions = {
  root: string
  scale: string
  frets: number
  offset: number
  tuning?: TuningId
  span?: PositionSpan
}

export type PatternResult = {
  /**
   * Active frets for each string in display order:
   * index 0 = high e (1st string) ... index 5 = low 6th string (E or D)
   */
  fretsByDisplayString: number[][]
  positionCount: number
  positionIndex: number
  strategy: PatternStrategy
}

function nextMidiWithChroma(
  minExclusiveMidi: number,
  targetChroma: number,
): number {
  const start = minExclusiveMidi + 1
  const currentChroma = ((start % 12) + 12) % 12
  const delta = (((targetChroma - currentChroma) % 12) + 12) % 12
  return start + delta
}

function buildConsecutiveBoxLowToHigh(
  chromas: readonly number[],
  startDegree: number,
  notesPerString: number,
  tuningMidiLowToHigh: readonly number[],
): number[][] {
  const n = chromas.length
  if (n === 0) return Array.from({ length: 6 }, () => [])

  const lowStringMidi = tuningMidiLowToHigh[0]
  const lowStringChroma = lowStringMidi % 12
  const firstTarget = chromas[startDegree % n]
  const firstFret = (((firstTarget - lowStringChroma) % 12) + 12) % 12

  const box: number[][] = []
  let degIdx = startDegree
  let prevMidi = -1

  for (let s = 0; s < tuningMidiLowToHigh.length; s++) {
    const openMidi = tuningMidiLowToHigh[s]
    const stringFrets: number[] = []

    for (let k = 0; k < notesPerString; k++) {
      const targetChroma = chromas[degIdx % n]
      const midi =
        s === 0 && k === 0
          ? lowStringMidi + firstFret
          : nextMidiWithChroma(prevMidi, targetChroma)

      stringFrets.push(midi - openMidi)
      prevMidi = midi
      degIdx += 1
    }

    box.push(stringFrets)
  }

  return box
}

function buildBluesBoxLowToHigh(
  rootChroma: number,
  startDegree: number,
  tuningMidiLowToHigh: readonly number[],
): number[][] {
  // Minor pentatonic intervals relative to root: R, b3, 4, 5, b7
  const minorPentChromas = [0, 3, 5, 7, 10].map(
    (semi) => (rootChroma + semi) % 12,
  )
  const blueChroma = (rootChroma + 6) % 12

  const baseBox = buildConsecutiveBoxLowToHigh(
    minorPentChromas,
    startDegree,
    2,
    tuningMidiLowToHigh,
  )
  const allFrets = baseBox.flat()
  const boxMin = Math.min(...allFrets)
  const boxMax = Math.max(...allFrets)

  return baseBox.map((stringFrets, s) => {
    const openMidi = tuningMidiLowToHigh[s]
    const [fLow, fHigh] = stringFrets
    const mLow = openMidi + fLow
    const mHigh = openMidi + fHigh

    const out = [...stringFrets]

    // 1) Blue note strictly between the two pentatonic notes on this string (e.g. 4 -> b5 -> 5)
    for (let m = mLow + 1; m < mHigh; m++) {
      if (m % 12 === blueChroma) {
        out.push(m - openMidi)
      }
    }

    // 2) Blue note 1 fret outside [fLow, fHigh] if it still fits within the box's natural fret window
    const above = fHigh + 1
    if (above <= boxMax && (openMidi + above) % 12 === blueChroma) {
      out.push(above)
    }
    const below = fLow - 1
    if (below >= boxMin && (openMidi + below) % 12 === blueChroma) {
      out.push(below)
    }

    return Array.from(new Set(out)).sort((a, b) => a - b)
  })
}

function tileBoxAcrossNeck(
  baseBoxLowToHigh: number[][],
  frets: number,
): number[][] {
  const flat = baseBoxLowToHigh.flat()
  if (flat.length === 0) return Array.from({ length: 6 }, () => [])

  let minFret = Math.min(...flat)
  let maxFret = Math.max(...flat)

  // Normalize so the base box has no negative frets
  let normalized = baseBoxLowToHigh
  while (minFret < 0) {
    normalized = normalized.map((sf) => sf.map((f) => f + 12))
    minFret += 12
    maxFret += 12
  }

  // Find all octave shifts whose complete box fits within [0, frets]
  const candidateShifts = [-24, -12, 0, 12, 24]
  const completeShifts = candidateShifts.filter(
    (shift) => minFret + shift >= 0 && maxFret + shift <= frets,
  )

  const activeShifts: number[] = []
  if (completeShifts.length > 0) {
    activeShifts.push(...completeShifts)
  } else {
    // Fallback for short necks (e.g. frets < 12): choose the single shift with
    // the maximum number of notes inside [0, frets]
    let bestShift = 0
    let bestCount = -1
    for (const shift of candidateShifts) {
      const count = normalized
        .flat()
        .filter((f) => f + shift >= 0 && f + shift <= frets).length
      if (count > bestCount) {
        bestCount = count
        bestShift = shift
      }
    }
    activeShifts.push(bestShift)
  }

  const tiledLowToHigh = normalized.map((sf) => {
    const combined = activeShifts
      .flatMap((shift) => sf.map((f) => f + shift))
      .filter((f) => f >= 0 && f <= frets)
    return Array.from(new Set(combined)).sort((a, b) => a - b)
  })

  // Convert low 6th..high 1st -> display order high 1st..low 6th
  return tiledLowToHigh.slice().reverse()
}

export function getPositionCount(root: string, scale: string): number {
  const def = resolveScaleDef(scale)
  const strategy: PatternStrategy = def
    ? getPatternStrategy(def.key as ScaleKey)
    : '3nps'
  if (strategy === 'blues') return 5
  const data = getScaleData(root, scale)
  return Math.max(1, data.chromas.length)
}

function buildRawBoxForIndex(
  data: ReturnType<typeof getScaleData>,
  strategy: PatternStrategy,
  positionIndex: number,
  tuningMidiLowToHigh: readonly number[],
): number[][] {
  if (strategy === 'blues') {
    const rootChroma = data.chromas[0] ?? 0
    return buildBluesBoxLowToHigh(
      rootChroma,
      positionIndex,
      tuningMidiLowToHigh,
    )
  }
  const nps = strategy === '2nps' ? 2 : 3
  return buildConsecutiveBoxLowToHigh(
    data.chromas,
    positionIndex,
    nps,
    tuningMidiLowToHigh,
  )
}

function placeBoxNearMin(
  rawLowToHigh: number[][],
  frets: number,
  targetMinFret: number | null,
): number[][] {
  const flat = rawLowToHigh.flat()
  if (flat.length === 0) return Array.from({ length: 6 }, () => [])

  let minF = Math.min(...flat)
  let normalized = rawLowToHigh
  while (minF < 0) {
    normalized = normalized.map((sf) => sf.map((f) => f + 12))
    minF += 12
  }

  const shifts = [-24, -12, 0, 12, 24]
  let bestShift = 0
  let bestScore = Number.NEGATIVE_INFINITY

  for (const shift of shifts) {
    const shiftedFlat = normalized.flat().map((f) => f + shift)
    const inRange = shiftedFlat.filter((f) => f >= 0 && f <= frets)
    if (inRange.length === 0) continue

    const sMin = Math.min(...inRange)
    const sMax = Math.max(...inRange)
    const isComplete = inRange.length === shiftedFlat.length

    let score = inRange.length * 100 + (isComplete ? 400 : 0)
    if (targetMinFret === null) {
      // Anchor primary position near the lowest playable octave
      score -= sMin * 3
    } else {
      const delta = sMin - targetMinFret
      if (delta >= 0 && delta <= 6) {
        score += 320 - delta * 12
      } else if (delta > 6) {
        score += 140 - delta * 10
      } else {
        score -= Math.abs(delta) * 28
      }
      if (sMax > frets) score -= (sMax - frets) * 25
    }

    if (score > bestScore) {
      bestScore = score
      bestShift = shift
    }
  }

  return normalized.map((sf) =>
    sf
      .map((f) => f + bestShift)
      .filter((f) => f >= 0 && f <= frets)
      .sort((a, b) => a - b),
  )
}

export type LinkedPositionsResult = {
  /** Contiguous linked boxes in low-6th..high-1st string order */
  boxesLowToHigh: number[][][]
  /** Union of all active frets in display order (high e..low 6th) */
  fretsByDisplayString: number[][]
  minFret: number
  maxFret: number
  positionCount: number
  positionIndex: number
  linkedCount: number
}

/**
 * Computes 1, 2, 3, 4 contiguous linked positions (or Full Neck) starting from
 * `offset`, returning both the individual ordered boxes (for diagonal climbing
 * drills) and the union of active frets (for fretboard display & lick fitting).
 */
export function computeLinkedPositionBoxes({
  root,
  scale,
  frets,
  offset,
  tuning = 'standard',
  span = '1',
}: PatternOptions): LinkedPositionsResult {
  const data = getScaleData(root, scale)
  const tuningDef = getTuningDef(tuning)
  const strategy: PatternStrategy = data.def
    ? getPatternStrategy(data.def.key as ScaleKey)
    : '3nps'

  const positionCount =
    strategy === 'blues' ? 5 : Math.max(1, data.chromas.length)
  const positionIndex = clampMod(offset, positionCount)

  if (span === 'full') {
    const chromaSet = new Set(data.chromas)
    const fullLowToHigh = tuningDef.midiLowToHigh.map((openMidi) => {
      const fs: number[] = []
      for (let f = 0; f <= frets; f++) {
        if (chromaSet.has((openMidi + f) % 12)) fs.push(f)
      }
      return fs
    })
    // Also build ordered ascending boxes spanning the whole neck for diagonal runs
    const boxes: number[][][] = []
    let cursorMin: number | null = 0
    for (let step = 0; step < Math.min(positionCount + 2, 8); step++) {
      const idx = clampMod(positionIndex + step, positionCount)
      const raw = buildRawBoxForIndex(
        data,
        strategy,
        idx,
        tuningDef.midiLowToHigh,
      )
      const placed = placeBoxNearMin(raw, frets, cursorMin)
      const flat = placed.flat()
      if (flat.length === 0) continue
      const pMin = Math.min(...flat)
      if (cursorMin !== null && pMin < cursorMin && boxes.length > 0) break
      boxes.push(placed)
      cursorMin = pMin + 1
      if (Math.max(...flat) >= frets - 1) break
    }
    return {
      boxesLowToHigh: boxes.length > 0 ? boxes : [fullLowToHigh],
      fretsByDisplayString: fullLowToHigh.slice().reverse(),
      minFret: 0,
      maxFret: frets,
      positionCount,
      positionIndex,
      linkedCount: positionCount,
    }
  }

  const requestedCount = Number(span)
  const linkedCount = Math.max(1, Math.min(positionCount, requestedCount))

  const boxesLowToHigh: number[][][] = []
  let prevMin: number | null = null

  for (let j = 0; j < linkedCount; j++) {
    const idx = clampMod(positionIndex + j, positionCount)
    const raw = buildRawBoxForIndex(
      data,
      strategy,
      idx,
      tuningDef.midiLowToHigh,
    )
    const placed = placeBoxNearMin(
      raw,
      frets,
      prevMin === null ? null : prevMin + 1,
    )
    boxesLowToHigh.push(placed)
    const flat = placed.flat()
    if (flat.length > 0) {
      prevMin = Math.min(...flat)
    }
  }

  const unionLowToHigh: number[][] = Array.from({ length: 6 }, (_, s) => {
    const merged = boxesLowToHigh.flatMap((box) => box[s] ?? [])
    return Array.from(new Set(merged)).sort((a, b) => a - b)
  })

  const allFrets = unionLowToHigh.flat()
  const minFret = allFrets.length > 0 ? Math.min(...allFrets) : 0
  const maxFret = allFrets.length > 0 ? Math.max(...allFrets) : frets

  return {
    boxesLowToHigh,
    fretsByDisplayString: unionLowToHigh.slice().reverse(),
    minFret,
    maxFret,
    positionCount,
    positionIndex,
    linkedCount,
  }
}

export function computePatternPositions({
  root,
  scale,
  frets,
  offset,
  tuning = 'standard',
  span = '1',
}: PatternOptions): PatternResult {
  const data = getScaleData(root, scale)
  const tuningDef = getTuningDef(tuning)
  const strategy: PatternStrategy = data.def
    ? getPatternStrategy(data.def.key as ScaleKey)
    : '3nps'

  const positionCount =
    strategy === 'blues' ? 5 : Math.max(1, data.chromas.length)
  const positionIndex = clampMod(offset, positionCount)

  if (span !== '1') {
    const linked = computeLinkedPositionBoxes({
      root,
      scale,
      frets,
      offset,
      tuning,
      span,
    })
    return {
      fretsByDisplayString: linked.fretsByDisplayString,
      positionCount,
      positionIndex,
      strategy,
    }
  }

  const baseLowToHigh = buildRawBoxForIndex(
    data,
    strategy,
    positionIndex,
    tuningDef.midiLowToHigh,
  )

  return {
    fretsByDisplayString: tileBoxAcrossNeck(baseLowToHigh, frets),
    positionCount,
    positionIndex,
    strategy,
  }
}
