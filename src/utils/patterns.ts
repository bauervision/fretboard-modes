// src/utils/patterns.ts

import { getScaleData, getTuningDef, type TuningId } from './music'
import {
  getPatternStrategy,
  resolveScaleDef,
  type PatternStrategy,
  type ScaleKey,
} from './scales'
import { clampMod } from './ui'

export type PatternOptions = {
  root: string
  scale: string
  frets: number
  offset: number
  tuning?: TuningId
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

export function computePatternPositions({
  root,
  scale,
  frets,
  offset,
  tuning = 'standard',
}: PatternOptions): PatternResult {
  const data = getScaleData(root, scale)
  const tuningDef = getTuningDef(tuning)
  const strategy: PatternStrategy = data.def
    ? getPatternStrategy(data.def.key as ScaleKey)
    : '3nps'

  const positionCount =
    strategy === 'blues' ? 5 : Math.max(1, data.chromas.length)
  const positionIndex = clampMod(offset, positionCount)

  let baseLowToHigh: number[][]
  if (strategy === 'blues') {
    const rootChroma = data.chromas[0] ?? 0
    baseLowToHigh = buildBluesBoxLowToHigh(
      rootChroma,
      positionIndex,
      tuningDef.midiLowToHigh,
    )
  } else {
    const nps = strategy === '2nps' ? 2 : 3
    baseLowToHigh = buildConsecutiveBoxLowToHigh(
      data.chromas,
      positionIndex,
      nps,
      tuningDef.midiLowToHigh,
    )
  }

  return {
    fretsByDisplayString: tileBoxAcrossNeck(baseLowToHigh, frets),
    positionCount,
    positionIndex,
    strategy,
  }
}
