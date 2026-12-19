// src/utils/transcribe/fingeringSolver.ts
//
// Viterbi Dynamic Programming Guitar Fingering & Neck-Position Solver.
// Converts raw pitch/time detections into playable 6-string guitar TAB
// (ResolvedExercise) with instant neck-position shifting (Open/1st -> 2nd -> 3rd -> High),
// capo support, polyphonic fingerstyle pinches, chord labels, and per-note string overrides.

import type {
  GuitarTechnique,
  PickingFinger,
  PolyphonicStepNote,
  ResolvedExercise,
  ResolvedExerciseStep,
} from '../exercises'
import { getScaleData, getTuningDef, type TuningId } from '../music'
import {
  NECK_POSITION_PRESETS,
  type ChordSegment,
  type NoteUserOverride,
  type QuantizeGrid,
  type RawNoteEvent,
  type SolvedTranscription,
  type StepAudioBinding,
  type TranscriptionSettings,
} from './types'

const MAX_FRET = 22
const MAX_CANDIDATES_PER_STEP = 18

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

const CHROMATIC_FLAT = [
  'C',
  'Db',
  'D',
  'Eb',
  'E',
  'F',
  'Gb',
  'G',
  'Ab',
  'A',
  'Bb',
  'B',
] as const

export function getDisplayOpenMidis(tuning: TuningId): number[] {
  const def = getTuningDef(tuning)
  // displayStringIdx 0 = high e (1st), 5 = low E/D (6th)
  return def.midiLowToHigh.slice().reverse()
}

export function getCandidateStringsForMidi(
  midi: number,
  tuning: TuningId,
  capo = 0,
): Array<{ stringIdx: number; fret: number }> {
  const openMidis = getDisplayOpenMidis(tuning)
  const out: Array<{ stringIdx: number; fret: number }> = []
  for (let s = 0; s < 6; s++) {
    const fret = midi - openMidis[s]
    if (fret >= capo && fret <= MAX_FRET) {
      out.push({ stringIdx: s, fret })
    }
  }
  return out
}

/**
 * Brings an out-of-range MIDI note (e.g., low bass bleed or ultra-high harmonic)
 * cleanly into playable guitar range by octave shifting.
 */
export function clampMidiToGuitarRange(
  midi: number,
  tuning: TuningId,
  capo = 0,
): number {
  const openMidis = getDisplayOpenMidis(tuning)
  const minMidi = openMidis[5] + capo
  const maxMidi = openMidis[0] + MAX_FRET
  let m = Math.round(midi)
  while (m < minMidi) m += 12
  while (m > maxMidi) m -= 12
  return m
}

function getGridStepBeats(grid: QuantizeGrid): number {
  switch (grid) {
    case '8th':
      return 0.5
    case 'triplet':
      return 1 / 3
    case '16th':
    default:
      return 0.25
  }
}

function inferFingerForString(stringIdx: number): PickingFinger {
  if (stringIdx >= 3) return 'p'
  if (stringIdx === 2) return 'i'
  if (stringIdx === 1) return 'm'
  return 'a'
}

function inferTechniqueFromNote(note: RawNoteEvent): {
  technique: GuitarTechnique
  bendSemitones?: number
} {
  if (note.pitchBends && note.pitchBends.length > 0) {
    let maxBend = 0
    for (const b of note.pitchBends) {
      if (b > maxBend) maxBend = b
    }
    if (maxBend >= 1.55) {
      return { technique: 'bend_full', bendSemitones: 2 }
    }
    if (maxBend >= 0.72) {
      return { technique: 'bend_half', bendSemitones: 1 }
    }
  }
  return { technique: 'pick' }
}

type QuantizedNote = {
  raw: RawNoteEvent
  midi: number
  beatSlot: number
  durationBeats: number
}

type StepGroup = {
  beatSlot: number
  startTimeSec: number
  durationBeats: number
  notes: QuantizedNote[]
}

type AssignedNote = {
  qNote: QuantizedNote
  stringIdx: number
  fret: number
}

type StepCandidate = {
  assignments: AssignedNote[]
  unaryCost: number
  handAnchor: number | null // null if all notes are open/capo
  avgString: number
}

/**
 * Quantizes raw note events onto the beat grid and merges simultaneous notes
 * (fingerstyle pinches & strummed chords) into polyphonic step groups.
 */
function quantizeAndGroupNotes(
  notes: readonly RawNoteEvent[],
  settings: TranscriptionSettings,
  overrides: Readonly<Record<string, NoteUserOverride>>,
): { groups: StepGroup[]; mutedCount: number } {
  const beatSec = 60 / Math.max(40, settings.bpm)
  const gridBeats = getGridStepBeats(settings.quantizeGrid)
  const minDurSec = settings.minNoteDurationMs / 1000

  let mutedCount = 0
  const filtered: QuantizedNote[] = []

  for (const raw of notes) {
    const ov = overrides[raw.id]
    if (ov?.muted) {
      mutedCount++
      continue
    }
    if (raw.durationSec < minDurSec || raw.amplitude < settings.minAmplitude) {
      continue
    }

    const relBeat = Math.max(
      0,
      (raw.startTimeSec - settings.downbeatOffsetSec) / beatSec,
    )
    const snappedSlot = Math.round(relBeat / gridBeats) * gridBeats
    const snappedDur = Math.max(
      gridBeats,
      Math.round(raw.durationSec / beatSec / gridBeats) * gridBeats,
    )

    filtered.push({
      raw,
      midi: clampMidiToGuitarRange(raw.midi, settings.tuning, settings.capo),
      beatSlot: Number(snappedSlot.toFixed(4)),
      durationBeats: Number(Math.min(4, snappedDur).toFixed(4)),
    })
  }

  filtered.sort((a, b) => {
    if (Math.abs(a.beatSlot - b.beatSlot) > 1e-3) return a.beatSlot - b.beatSlot
    // Within same slot, put highest amplitude / melody first
    return b.raw.amplitude - a.raw.amplitude
  })

  // Group simultaneous notes sharing the same quantized beat slot
  const groups: StepGroup[] = []
  for (const qn of filtered) {
    const last = groups[groups.length - 1]
    if (last && Math.abs(last.beatSlot - qn.beatSlot) < 1e-3) {
      // Deduplicate identical MIDI pitches in the same beat slot
      const dup = last.notes.find((n) => n.midi === qn.midi)
      if (!dup) {
        last.notes.push(qn)
      } else if (qn.raw.amplitude > dup.raw.amplitude) {
        dup.raw = qn.raw
        dup.durationBeats = Math.max(dup.durationBeats, qn.durationBeats)
      }
    } else {
      groups.push({
        beatSlot: qn.beatSlot,
        startTimeSec: qn.raw.startTimeSec,
        durationBeats: qn.durationBeats,
        notes: [qn],
      })
    }
  }

  // Cap each polyphonic group to max 6 notes (6 strings), keeping lowest bass + highest melody + strongest middle
  for (let i = 0; i < groups.length; i++) {
    const g = groups[i]
    if (g.notes.length > 6) {
      const byMidi = g.notes.slice().sort((a, b) => a.midi - b.midi)
      const bass = byMidi[0]
      const melody = byMidi[byMidi.length - 1]
      const rest = g.notes
        .filter((n) => n !== bass && n !== melody)
        .sort((a, b) => b.raw.amplitude - a.raw.amplitude)
        .slice(0, 4)
      g.notes = [melody, ...rest, bass]
    }
    // Sort notes inside group high-to-low so primary step note is melody and extraNotes carry harmony/bass
    g.notes.sort((a, b) => b.midi - a.midi)

    // Compute inter-onset step duration for clean rhythmic tab spacing
    const next = groups[i + 1]
    if (next) {
      const gap = Number((next.beatSlot - g.beatSlot).toFixed(4))
      g.durationBeats = Math.max(gridBeats, Math.min(4, gap))
    } else {
      g.durationBeats = Math.max(gridBeats, Math.min(4, g.durationBeats))
    }
  }

  return { groups, mutedCount }
}

/**
 * Generates top ergonomic string/fret combinations for a single (possibly polyphonic) step.
 */
function generateStepCandidates(
  group: StepGroup,
  settings: TranscriptionSettings,
  overrides: Readonly<Record<string, NoteUserOverride>>,
): StepCandidate[] {
  const preset =
    NECK_POSITION_PRESETS[
      Math.max(
        0,
        Math.min(NECK_POSITION_PRESETS.length - 1, settings.targetPosition),
      )
    ]

  const effectiveMinFret = Math.max(settings.capo, preset.minFret)
  const effectiveMaxFret = Math.max(effectiveMinFret + 4, preset.maxFret)
  const effectiveCenter = Math.max(settings.capo + 1.5, preset.centerFret)
  const isOpenPos = settings.targetPosition === 0

  // Per-note candidate string/fret options
  const perNoteOpts: Array<Array<{ stringIdx: number; fret: number }>> =
    group.notes.map((qn) => {
      const allOpts = getCandidateStringsForMidi(
        qn.midi,
        settings.tuning,
        settings.capo,
      )
      const ov = overrides[qn.raw.id]
      if (ov?.stringIdx !== undefined) {
        const pinned = allOpts.find((o) => o.stringIdx === ov.stringIdx)
        if (pinned) return [pinned]
      }
      return allOpts
    })

  const results: StepCandidate[] = []
  const current: AssignedNote[] = []

  const evaluateCandidate = (assignments: AssignedNote[]): StepCandidate => {
    let cost = 0
    const frettedFrets: number[] = []
    let stringSum = 0

    for (const a of assignments) {
      stringSum += a.stringIdx
      const isOpen = a.fret === settings.capo

      if (isOpen) {
        if (isOpenPos && settings.preferOpenStrings) {
          cost -= 1.8
        } else if (!isOpenPos) {
          // Strongly encourage fretted voicings when user shifts up to Pos 2 / 3 / 4+
          cost += settings.preferOpenStrings ? 1.4 : 3.6
        }
      } else {
        frettedFrets.push(a.fret)
        // Distance outside target position window
        if (a.fret < effectiveMinFret) {
          const d = effectiveMinFret - a.fret
          cost += d * 1.4 + d * d * 0.55
        } else if (a.fret > effectiveMaxFret) {
          const d = a.fret - effectiveMaxFret
          cost += d * 1.4 + d * d * 0.55
        }
        // Gentle pull toward center of target position
        cost += Math.abs(a.fret - effectiveCenter) * 0.38
      }
    }

    // Internal fret span penalty for simultaneous pinches/chords
    if (frettedFrets.length > 1) {
      const minF = Math.min(...frettedFrets)
      const maxF = Math.max(...frettedFrets)
      const span = maxF - minF
      if (span > settings.maxFretSpan) {
        cost += (span - settings.maxFretSpan) * 18 + 6
      } else {
        cost += span * 0.65
      }
    }

    // Encourage natural pitch ordering across strings (higher pitch on thinner stringIdx)
    for (let i = 0; i < assignments.length; i++) {
      for (let j = i + 1; j < assignments.length; j++) {
        // notes are sorted high-to-low midi, so i has higher midi than j
        if (assignments[i].stringIdx > assignments[j].stringIdx) {
          cost += 1.6
        }
      }
    }

    const handAnchor =
      frettedFrets.length > 0
        ? frettedFrets.reduce((s, f) => s + f, 0) / frettedFrets.length
        : null

    return {
      assignments: assignments.slice(),
      unaryCost: cost,
      handAnchor,
      avgString: stringSum / Math.max(1, assignments.length),
    }
  }

  const dfs = (noteIdx: number, usedMask: number) => {
    if (noteIdx === group.notes.length) {
      if (current.length > 0) {
        results.push(evaluateCandidate(current))
      }
      return
    }

    const opts = perNoteOpts[noteIdx]
    let placed = false
    for (const opt of opts) {
      const bit = 1 << opt.stringIdx
      if (usedMask & bit) continue
      placed = true
      current.push({
        qNote: group.notes[noteIdx],
        stringIdx: opt.stringIdx,
        fret: opt.fret,
      })
      dfs(noteIdx + 1, usedMask | bit)
      current.pop()
    }

    // If a dense chord note collides with all available strings, allow dropping lower-priority inner note
    if (!placed && group.notes.length > 1) {
      dfs(noteIdx + 1, usedMask)
    }
  }

  dfs(0, 0)

  // Keep best K candidates for fast Viterbi DP
  results.sort((a, b) => a.unaryCost - b.unaryCost)
  return results.slice(0, MAX_CANDIDATES_PER_STEP)
}

function transitionCost(prev: StepCandidate, next: StepCandidate): number {
  let cost = 0
  if (prev.handAnchor !== null && next.handAnchor !== null) {
    const jump = Math.abs(next.handAnchor - prev.handAnchor)
    cost += jump * 0.72 + jump * jump * 0.08
  }
  const stringDiff = Math.abs(next.avgString - prev.avgString)
  if (stringDiff > 2.5) {
    cost += (stringDiff - 2.5) * 0.45
  }
  return cost
}

/**
 * Solves optimal neck fingerings via Viterbi DP and produces a Fretboard Studio
 * ResolvedExercise ready for Fretboard, TabViewer, ASCII export, and A/B playback.
 */
export function solveGuitarTranscription(params: {
  title: string
  notes: readonly RawNoteEvent[]
  chords: readonly ChordSegment[]
  settings: TranscriptionSettings
  overrides: Readonly<Record<string, NoteUserOverride>>
}): SolvedTranscription {
  const { title, notes, chords, settings, overrides } = params
  const scaleData = getScaleData(settings.keyRoot, settings.keyScale)
  const scaleNoteByChroma = new Map<
    number,
    {
      note: string
      interval: string
      isRoot: boolean
      isCharacteristic: boolean
    }
  >()
  const charSet = new Set(scaleData.characteristicIntervals)
  const preferFlats =
    settings.keyRoot.includes('b') ||
    settings.keyRoot === 'F' ||
    scaleData.notes.some((n) => n.includes('b'))
  const noteNames = preferFlats ? CHROMATIC_FLAT : CHROMATIC_SHARP

  scaleData.notes.forEach((n, idx) => {
    const c =
      CHROMATIC_SHARP.indexOf(n as (typeof CHROMATIC_SHARP)[number]) >= 0
        ? CHROMATIC_SHARP.indexOf(n as (typeof CHROMATIC_SHARP)[number])
        : CHROMATIC_FLAT.indexOf(n as (typeof CHROMATIC_FLAT)[number])
    if (c >= 0 && !scaleNoteByChroma.has(c)) {
      const iv = scaleData.intervals[idx] ?? ''
      scaleNoteByChroma.set(c, {
        note: n,
        interval: iv,
        isRoot: idx === 0,
        isCharacteristic: charSet.has(iv),
      })
    }
  })

  const { groups, mutedCount } = quantizeAndGroupNotes(
    notes,
    settings,
    overrides,
  )

  if (groups.length === 0) {
    const emptyExercise: ResolvedExercise = {
      id: 'transcribed-empty',
      title,
      kind: 'song',
      timeSignature: '4/4',
      polyphonic: true,
      defaultTone: 'acoustic',
      difficulty: 'intermediate',
      bpm: settings.bpm,
      feel: 'straight',
      root: settings.keyRoot,
      scale: settings.keyScale,
      tuning: settings.tuning,
      whyItSounds:
        'No notes matched the current sensitivity filters. Lower the onset or confidence slider to reveal quieter notes.',
      steps: [],
    }
    return {
      exercise: emptyExercise,
      bindings: [],
      noteCount: 0,
      mutedCount,
      averageFret: 0,
      fretRange: [0, 0],
    }
  }

  // Generate candidate fingerings for every quantized step
  const candidateLayers: StepCandidate[][] = groups.map((g) =>
    generateStepCandidates(g, settings, overrides),
  )

  // Viterbi DP forward pass
  const numSteps = candidateLayers.length
  const dp: number[][] = candidateLayers.map((cands) =>
    new Array<number>(cands.length).fill(Infinity),
  )
  const backptr: number[][] = candidateLayers.map((cands) =>
    new Array<number>(cands.length).fill(0),
  )

  for (let c = 0; c < candidateLayers[0].length; c++) {
    dp[0][c] = candidateLayers[0][c].unaryCost
  }

  for (let s = 1; s < numSteps; s++) {
    const prevLayer = candidateLayers[s - 1]
    const currLayer = candidateLayers[s]
    for (let c = 0; c < currLayer.length; c++) {
      let bestCost = Infinity
      let bestPrev = 0
      for (let p = 0; p < prevLayer.length; p++) {
        const total = dp[s - 1][p] + transitionCost(prevLayer[p], currLayer[c])
        if (total < bestCost) {
          bestCost = total
          bestPrev = p
        }
      }
      dp[s][c] = bestCost + currLayer[c].unaryCost
      backptr[s][c] = bestPrev
    }
  }

  // Backtrack optimal sequence
  const chosenIndices = new Array<number>(numSteps).fill(0)
  let bestLastIdx = 0
  let bestLastCost = Infinity
  for (let c = 0; c < dp[numSteps - 1].length; c++) {
    if (dp[numSteps - 1][c] < bestLastCost) {
      bestLastCost = dp[numSteps - 1][c]
      bestLastIdx = c
    }
  }
  chosenIndices[numSteps - 1] = bestLastIdx
  for (let s = numSteps - 2; s >= 0; s--) {
    chosenIndices[s] = backptr[s + 1][chosenIndices[s + 1]]
  }

  // Map ChordSegments onto the first step at or after each chord's startBeat
  const chordLabelByStep = new Map<number, string>()
  for (const chord of chords) {
    const idx = groups.findIndex((g) => g.beatSlot >= chord.startBeat - 0.15)
    if (idx >= 0 && !chordLabelByStep.has(idx)) {
      chordLabelByStep.set(idx, chord.label)
    }
  }

  const steps: ResolvedExerciseStep[] = []
  const bindings: StepAudioBinding[] = []
  let totalNoteCount = 0
  let fretSum = 0
  let minFretUsed = 99
  let maxFretUsed = 0

  for (let s = 0; s < numSteps; s++) {
    const group = groups[s]
    const chosen = candidateLayers[s][chosenIndices[s]]
    if (!chosen || chosen.assignments.length === 0) continue

    const [primary, ...rest] = chosen.assignments
    const formatNoteMeta = (midi: number) => {
      const pc = ((midi % 12) + 12) % 12
      const inScale = scaleNoteByChroma.get(pc)
      if (inScale) return inScale
      return {
        note: noteNames[pc],
        interval: '',
        isRoot: false,
        isCharacteristic: false,
      }
    }

    const pMeta = formatNoteMeta(primary.qNote.midi)
    const tech = inferTechniqueFromNote(primary.qNote.raw)

    const extraNotes: PolyphonicStepNote[] = rest.map((a) => {
      const m = formatNoteMeta(a.qNote.midi)
      return {
        stringIdx: a.stringIdx,
        fret: a.fret,
        midi: a.qNote.midi,
        note: m.note,
        interval: m.interval,
        isRoot: m.isRoot,
        isCharacteristic: m.isCharacteristic,
        finger: inferFingerForString(a.stringIdx),
        sustainBeats: a.qNote.durationBeats,
      }
    })

    for (const a of chosen.assignments) {
      totalNoteCount++
      fretSum += a.fret
      if (a.fret < minFretUsed) minFretUsed = a.fret
      if (a.fret > maxFretUsed) maxFretUsed = a.fret
    }

    const stepIndex = steps.length
    steps.push({
      index: stepIndex,
      stringIdx: primary.stringIdx,
      fret: primary.fret,
      midi: primary.qNote.midi,
      note: pMeta.note,
      interval: pMeta.interval,
      isRoot: pMeta.isRoot,
      isCharacteristic: pMeta.isCharacteristic,
      durationBeats: group.durationBeats,
      technique: tech.technique,
      bendSemitones: tech.bendSemitones,
      finger: inferFingerForString(primary.stringIdx),
      sustainBeats: primary.qNote.durationBeats,
      chordLabel: chordLabelByStep.get(s),
      extraNotes: extraNotes.length > 0 ? extraNotes : undefined,
    })

    const altStrings = getCandidateStringsForMidi(
      primary.qNote.midi,
      settings.tuning,
      settings.capo,
    ).map((o) => o.stringIdx)

    bindings.push({
      stepIndex,
      startTimeSec: group.startTimeSec,
      durationSec: primary.qNote.raw.durationSec,
      primaryNoteId: primary.qNote.raw.id,
      allNoteIds: chosen.assignments.map((a) => a.qNote.raw.id),
      alternativeStrings: altStrings,
    })
  }

  const preset =
    NECK_POSITION_PRESETS[
      Math.max(
        0,
        Math.min(NECK_POSITION_PRESETS.length - 1, settings.targetPosition),
      )
    ]
  const capoTag = settings.capo > 0 ? ` · Capo ${settings.capo}` : ''
  const exercise: ResolvedExercise = {
    id: `transcribed-${Date.now()}`,
    title,
    kind: 'song',
    timeSignature: '4/4',
    polyphonic: true,
    defaultTone: 'acoustic',
    difficulty: 'intermediate',
    bpm: settings.bpm,
    feel: 'straight',
    root: settings.keyRoot,
    scale: settings.keyScale,
    tuning: settings.tuning,
    whyItSounds: `Transcribed guitar stem mapped to ${preset.label}${capoTag}. Shift neck position or click any note to move it to another string while keeping the exact same pitch.`,
    steps,
  }

  return {
    exercise,
    bindings,
    noteCount: totalNoteCount,
    mutedCount,
    averageFret:
      totalNoteCount > 0 ? Number((fretSum / totalNoteCount).toFixed(1)) : 0,
    fretRange:
      totalNoteCount > 0
        ? [minFretUsed, maxFretUsed]
        : ([0, 0] as [number, number]),
  }
}
