// src/utils/tabLayout.ts

import type { ResolvedExercise, ResolvedExerciseStep } from './exercises'
import { getBeatsPerMeasure } from './songs'

export type TabNoteNode = {
  step: ResolvedExerciseStep
  /** X position relative to the start of its measure (px) */
  localX: number
  /** Allocated horizontal width for this note slot (px) */
  slotWidth: number
  /** Beat start relative to the start of its measure (0..4) */
  beatInMeasure: number
  /** Previous step inside the SAME measure (for slurs & slides) */
  prevInMeasure: TabNoteNode | null
}

export type TabPmSpan = {
  startX: number
  endX: number
}

export type TabBeamGroup = {
  nodes: TabNoteNode[]
  /** 1 = eighth/triplet beam, 2 = sixteenth double beam */
  beamCount: 1 | 2
  isTriplet: boolean
}

export type TabMeasureLayout = {
  measureNumber: number
  width: number
  nodes: TabNoteNode[]
  pmSpans: TabPmSpan[]
  beamGroups: TabBeamGroup[]
}

export function getSlotWidthForStep(step: ResolvedExerciseStep): number {
  let base: number
  if (step.durationBeats <= 0.25) base = 32
  else if (step.durationBeats <= 0.35) base = 36
  else if (step.durationBeats <= 0.5) base = 42
  else if (step.durationBeats <= 0.75) base = 50
  else if (step.durationBeats <= 1.0) base = 58
  else base = 68

  // Give curved bend/release arrows extra breathing room to the right
  if (
    step.technique === 'bend_full' ||
    step.technique === 'bend_half' ||
    step.technique === 'release'
  ) {
    base += 14
  }

  return base
}

/**
 * Splits a resolved exercise into 4-beat engraved measures with proportional
 * horizontal spacing, merged Palm-Mute spans, and beat-grouped rhythm beams.
 */
export function layoutExerciseMeasures(
  exercise: ResolvedExercise,
  beatsPerMeasure = getBeatsPerMeasure(exercise.timeSignature),
): TabMeasureLayout[] {
  if (exercise.steps.length === 0) return []

  const rawBuckets: Array<{
    measureNumber: number
    items: Array<{ step: ResolvedExerciseStep; beatInMeasure: number }>
  }> = []

  let currentBeat = 0
  let currentMeasureIdx = 0

  for (const step of exercise.steps) {
    const targetMeasureIdx = Math.floor((currentBeat + 0.001) / beatsPerMeasure)
    if (rawBuckets.length === 0 || targetMeasureIdx > currentMeasureIdx) {
      currentMeasureIdx = targetMeasureIdx
      rawBuckets.push({
        measureNumber: rawBuckets.length + 1,
        items: [],
      })
    }

    const beatInMeasure = currentBeat - currentMeasureIdx * beatsPerMeasure
    rawBuckets[rawBuckets.length - 1].items.push({ step, beatInMeasure })
    currentBeat += step.durationBeats
  }

  const LEFT_PAD = 16
  const RIGHT_PAD = 14

  return rawBuckets.map((bucket) => {
    const nodes: TabNoteNode[] = []
    let cursorX = LEFT_PAD

    for (let i = 0; i < bucket.items.length; i++) {
      const { step, beatInMeasure } = bucket.items[i]
      const slotWidth = getSlotWidthForStep(step)
      const prevInMeasure = i > 0 ? nodes[i - 1] : null

      const node: TabNoteNode = {
        step,
        localX: cursorX + Math.round(slotWidth * 0.36),
        slotWidth,
        beatInMeasure,
        prevInMeasure,
      }
      nodes.push(node)
      cursorX += slotWidth
    }

    const width = Math.max(120, cursorX + RIGHT_PAD)

    // Merge consecutive palm_mute steps into authentic P.M.----┐ spans
    const pmSpans: TabPmSpan[] = []
    let pmStart: number | null = null
    let pmEnd = 0
    for (const node of nodes) {
      if (node.step.technique === 'palm_mute') {
        if (pmStart === null) pmStart = node.localX
        pmEnd = node.localX
      } else if (pmStart !== null) {
        pmSpans.push({ startX: pmStart, endX: pmEnd })
        pmStart = null
      }
    }
    if (pmStart !== null) {
      pmSpans.push({ startX: pmStart, endX: pmEnd })
    }

    // Group fast notes (duration <= 0.5 beats) within each integer beat for beaming
    const beamGroups: TabBeamGroup[] = []
    let currentGroup: TabNoteNode[] = []
    let currentGroupBeat = -1

    const flushBeamGroup = () => {
      if (currentGroup.length >= 2) {
        const allSixteenth = currentGroup.every(
          (n) => n.step.durationBeats <= 0.26,
        )
        const isTriplet =
          currentGroup.length === 3 &&
          currentGroup.every(
            (n) => Math.abs(n.step.durationBeats - 0.333) < 0.03,
          )
        beamGroups.push({
          nodes: currentGroup,
          beamCount: allSixteenth ? 2 : 1,
          isTriplet,
        })
      }
      currentGroup = []
      currentGroupBeat = -1
    }

    for (const node of nodes) {
      if (node.step.durationBeats <= 0.51) {
        const beatFloor = Math.floor(node.beatInMeasure + 0.001)
        if (currentGroup.length > 0 && beatFloor !== currentGroupBeat) {
          flushBeamGroup()
        }
        currentGroupBeat = beatFloor
        currentGroup.push(node)
      } else {
        flushBeamGroup()
      }
    }
    flushBeamGroup()

    return {
      measureNumber: bucket.measureNumber,
      width,
      nodes,
      pmSpans,
      beamGroups,
    }
  })
}

/**
 * Splits measures into multi-row systems for Fullscreen Guitar Pro sheet view.
 */
export function packMeasuresIntoRows(
  measures: readonly TabMeasureLayout[],
  maxRowWidth: number,
  clefWidth = 54,
): TabMeasureLayout[][] {
  if (measures.length === 0) return []
  const rows: TabMeasureLayout[][] = []
  let currentRow: TabMeasureLayout[] = []
  let usedWidth = clefWidth

  for (const measure of measures) {
    if (currentRow.length > 0 && usedWidth + measure.width > maxRowWidth) {
      rows.push(currentRow)
      currentRow = [measure]
      usedWidth = clefWidth + measure.width
    } else {
      currentRow.push(measure)
      usedWidth += measure.width
    }
  }
  if (currentRow.length > 0) {
    rows.push(currentRow)
  }
  return rows
}
