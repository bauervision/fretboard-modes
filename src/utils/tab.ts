// src/utils/tab.ts

import type { ResolvedExercise, ResolvedExerciseStep } from './exercises'
import { getTuningDef } from './music'
import { getBeatsPerMeasure } from './songs'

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
  const beatsPerMeasure = getBeatsPerMeasure(exercise.timeSignature)
  let beat = 0
  let lastBar = 0

  for (let i = 0; i < exercise.steps.length; i++) {
    const step = exercise.steps[i]
    const barIndex = Math.floor((beat + 0.001) / beatsPerMeasure)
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
 * Supports both single-note lines and polyphonic fingerstyle pinches/chords.
 */
export function formatExerciseAsAsciiTab(exercise: ResolvedExercise): string {
  const tuningDef = getTuningDef(exercise.tuning)
  const cols = buildTabColumns(exercise)

  const lines: string[] = tuningDef.displayLabelsHighToLow.map(
    (label) => `${label}|-`,
  )
  let pmLine = '   '
  let chordLine = '   '

  for (const col of cols) {
    if (col.isBarStart) {
      for (let s = 0; s < 6; s++) lines[s] += '|-'
      pmLine += '  '
      chordLine += '  '
    }

    const tokenByString = new Map<number, string>()
    tokenByString.set(col.step.stringIdx, col.token)
    if (col.step.extraNotes) {
      for (const extra of col.step.extraNotes) {
        tokenByString.set(extra.stringIdx, String(extra.fret))
      }
    }

    let maxTokLen = col.token.length
    for (const tok of tokenByString.values()) {
      if (tok.length > maxTokLen) maxTokLen = tok.length
    }
    const chordText = col.step.chordLabel ?? ''
    const width = Math.max(
      maxTokLen + 1,
      col.palmMuted ? 3 : 2,
      chordText.length > 0 ? chordText.length + 1 : 0,
    )

    for (let s = 0; s < 6; s++) {
      const tok = tokenByString.get(s)
      if (tok !== undefined) {
        lines[s] += tok.padEnd(width, '-')
      } else {
        lines[s] += '-'.repeat(width)
      }
    }
    pmLine += (col.palmMuted ? 'PM' : '').padEnd(width, ' ')
    chordLine += chordText.padEnd(width, ' ')
  }

  for (let s = 0; s < 6; s++) {
    lines[s] += '|'
  }

  const timeTag = exercise.timeSignature ? ` · ${exercise.timeSignature}` : ''
  const header = `${exercise.title} (${exercise.root} ${exercise.scale} · ${tuningDef.shortLabel}${timeTag} · ${exercise.bpm} BPM)`
  const hasPm = cols.some((c) => c.palmMuted)
  const hasChords = cols.some((c) => Boolean(c.step.chordLabel))
  const out = [header]
  if (hasChords) out.push(chordLine.trimEnd())
  if (hasPm) out.push(pmLine.trimEnd())
  out.push(...lines)
  return out.join('\n')
}
