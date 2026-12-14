// src/utils/tab.ts

import type { ResolvedExercise, ResolvedExerciseStep } from './exercises'
import { getTuningDef } from './music'

export type TabColumn = {
  step: ResolvedExerciseStep
  token: string
  palmMuted: boolean
  beatStart: number
  isBarStart: boolean
}

export function formatTabToken(step: ResolvedExerciseStep): string {
  const f = step.fret
  switch (step.technique) {
    case 'bend_full':
      return `${f}b${f + (step.bendSemitones ?? 2)}`
    case 'bend_half':
      return `${f}b${f + (step.bendSemitones ?? 1)}`
    case 'release':
      return `${f}r`
    case 'vibrato':
      return `${f}~`
    case 'hammer':
      return `h${f}`
    case 'pull':
      return `p${f}`
    case 'slide_up':
      return `/${f}`
    case 'slide_down':
      return `\\${f}`
    case 'palm_mute':
    case 'pick':
    default:
      return String(f)
  }
}

export function buildTabColumns(exercise: ResolvedExercise): TabColumn[] {
  const cols: TabColumn[] = []
  let beat = 0
  let lastBar = 0

  for (let i = 0; i < exercise.steps.length; i++) {
    const step = exercise.steps[i]
    const barIndex = Math.floor((beat + 0.001) / 4)
    const isBarStart = i > 0 && barIndex > lastBar
    lastBar = barIndex

    cols.push({
      step,
      token: formatTabToken(step),
      palmMuted: step.technique === 'palm_mute',
      beatStart: beat,
      isBarStart,
    })

    beat += step.durationBeats
  }

  return cols
}

/**
 * Generates plain-text 6-string ASCII guitar TAB for copying/printing/testing.
 */
export function formatExerciseAsAsciiTab(exercise: ResolvedExercise): string {
  const tuningDef = getTuningDef(exercise.tuning)
  const cols = buildTabColumns(exercise)

  const lines: string[] = tuningDef.displayLabelsHighToLow.map(
    (label) => `${label}|-`,
  )
  let pmLine = '   '

  for (const col of cols) {
    if (col.isBarStart) {
      for (let s = 0; s < 6; s++) lines[s] += '|-'
      pmLine += '  '
    }

    const width = Math.max(col.token.length + 1, col.palmMuted ? 3 : 2)
    for (let s = 0; s < 6; s++) {
      if (s === col.step.stringIdx) {
        lines[s] += col.token.padEnd(width, '-')
      } else {
        lines[s] += '-'.repeat(width)
      }
    }
    pmLine += (col.palmMuted ? 'PM' : '').padEnd(width, ' ')
  }

  for (let s = 0; s < 6; s++) {
    lines[s] += '|'
  }

  const header = `${exercise.title} (${exercise.root} ${exercise.scale} · ${tuningDef.shortLabel} · ${exercise.bpm} BPM)`
  const hasPm = cols.some((c) => c.palmMuted)
  return hasPm
    ? [header, pmLine.trimEnd(), ...lines].join('\n')
    : [header, ...lines].join('\n')
}
