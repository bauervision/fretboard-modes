// src/utils/exercises.ts

import type { GenreId } from './genres'
import { getScaleData, getTuningDef, type TuningId } from './music'
import { computePatternPositions } from './patterns'
import type { ScaleKey } from './scales'

export type ExerciseKind = 'drill' | 'lick'
export type ExerciseDifficulty = 'beginner' | 'intermediate' | 'shred'
export type ExerciseFeel = 'straight' | 'swing'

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
}

export type ResolvedExercise = {
  id: string
  title: string
  kind: ExerciseKind
  genre?: GenreId
  difficulty: ExerciseDifficulty
  bpm: number
  feel: ExerciseFeel
  root: string
  scale: ScaleKey
  tuning: TuningId
  whyItSounds: string
  steps: ResolvedExerciseStep[]
}

export type DrillTemplateId =
  'box_run' | 'seq_3s' | 'seq_4s' | 'pedal_mode' | 'neck_climber'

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
  },
): ResolvedExercise {
  const { root, tuning, frets } = options
  const scaleData = getScaleData(root, lick.scale)
  const tuningDef = getTuningDef(tuning)
  const displayOpenMidis = tuningDef.midiLowToHigh.slice().reverse()

  const chromas = scaleData.chromas
  const n = Math.max(1, chromas.length)

  // Compute ascending semitone offsets from the root for each degree in [0..n-1]
  const rootChroma = chromas[0] ?? 0
  const degreeSemis = chromas.map((c) => (((c - rootChroma) % 12) + 12) % 12)

  // Compute relative MIDI offsets from the lick's anchor root
  const relativeSemis = lick.steps.map((spec) => {
    const octFromDeg = Math.floor(spec.degree / n)
    const degMod = ((spec.degree % n) + n) % n
    const oct = (spec.octave ?? 0) + octFromDeg
    return oct * 12 + (degreeSemis[degMod] ?? 0)
  })

  const anchorStr = lick.anchorString ?? 5
  const anchorOpenMidi = displayOpenMidis[anchorStr] ?? displayOpenMidis[5]
  const baseFretOnAnchor =
    (((rootChroma - (anchorOpenMidi % 12)) % 12) + 12) % 12

  // Pick the cleanest anchor octave so all notes stay comfortably on the neck
  const minNeckMidi = Math.min(...displayOpenMidis)
  const maxNeckMidi = Math.max(...displayOpenMidis) + frets

  let anchorRootMidi = anchorOpenMidi + baseFretOnAnchor
  // For Drop D / high open roots, consider shifting anchor octave if steps fall below low string or above neck
  const candidateAnchorMidis = [
    anchorRootMidi - 12,
    anchorRootMidi,
    anchorRootMidi + 12,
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

    // Prefer 100% in-range midis, comfortable anchor fret (0..10), and avoids extreme high-fret crowding
    let score = inRangeCount * 1000
    if (minM >= minNeckMidi && maxM <= maxNeckMidi) score += 500
    const anchorFret = cand - anchorOpenMidi
    if (anchorFret >= 0 && anchorFret <= 9) score += 80
    else if (anchorFret >= 0 && anchorFret <= 12) score += 40
    if (maxM <= maxNeckMidi - 2) score += 30

    if (score > bestScore) {
      bestScore = score
      bestAnchor = cand
    }
  }
  anchorRootMidi = bestAnchor

  // Resolve each step to the most ergonomic (stringIdx, fret)
  const resolvedSteps: ResolvedExerciseStep[] = []
  let prevFret: number | null = null
  let prevString: number | null = null

  for (let i = 0; i < lick.steps.length; i++) {
    const spec = lick.steps[i]
    let targetMidi = anchorRootMidi + relativeSemis[i]

    // Clamp octave into neck bounds if neck is unusually short (e.g. 12 frets)
    while (targetMidi > maxNeckMidi && targetMidi - 12 >= minNeckMidi) {
      targetMidi -= 12
    }
    while (targetMidi < minNeckMidi && targetMidi + 12 <= maxNeckMidi) {
      targetMidi += 12
    }

    const candidates = findPlayablePositionsForMidi(
      targetMidi,
      displayOpenMidis,
      frets,
    )

    let chosen = candidates[0] ?? { stringIdx: 5, fret: 0 }
    if (candidates.length > 1) {
      let bestCandScore = Number.POSITIVE_INFINITY
      for (const c of candidates) {
        let penalty = 0

        // Honor preferredString strongly when specified
        if (typeof spec.preferredString === 'number') {
          penalty += Math.abs(c.stringIdx - spec.preferredString) * 6
        }

        // Honor minFret hint to keep neck climbs climbing up the fretboard
        if (typeof spec.minFret === 'number' && c.fret < spec.minFret) {
          penalty += (spec.minFret - c.fret) * 5
        }

        // Bends need fret >= 2 on guitar strings (can't bend open string!)
        const isBend =
          spec.technique === 'bend_half' || spec.technique === 'bend_full'
        if (isBend && c.fret < 2) {
          penalty += 100
        }

        // Hammer-ons / pull-offs / slides work best on the same string as previous note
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

        // Smooth hand position continuity
        if (prevFret !== null) {
          penalty += Math.abs(c.fret - prevFret) * 1.4
        }
        if (prevString !== null) {
          penalty += Math.abs(c.stringIdx - prevString) * 1.1
        }

        // Slight preference for mid-neck ergonomics (frets 2..17)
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

function extractPrimaryBoxNotesAscending(
  root: string,
  scale: ScaleKey,
  tuning: TuningId,
  frets: number,
  offset: number,
): BoxNote[] {
  const tuningDef = getTuningDef(tuning)
  const displayOpenMidis = tuningDef.midiLowToHigh.slice().reverse()

  const pattern = computePatternPositions({
    root,
    scale,
    tuning,
    frets,
    offset,
  })

  // Take the lowest complete octave cluster on each string (low 6th -> high 1st)
  const lowToHigh = pattern.fretsByDisplayString.slice().reverse()
  const notes: BoxNote[] = []

  // Find lowest fret on low 6th string as cluster anchor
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

  return notes.sort((a, b) => a.midi - b.midi)
}

/**
 * Procedurally generate 5 playable mode drills tailored to ANY Key, Scale, Position, and Tuning.
 */
export function generateProceduralDrills(options: {
  root: string
  scale: ScaleKey
  tuning: TuningId
  frets: number
  offset: number
}): ResolvedExercise[] {
  const { root, scale, tuning, frets, offset } = options
  const scaleData = getScaleData(root, scale)
  const tuningDef = getTuningDef(tuning)
  const displayOpenMidis = tuningDef.midiLowToHigh.slice().reverse()

  const boxNotes = extractPrimaryBoxNotesAscending(
    root,
    scale,
    tuning,
    frets,
    offset,
  )

  const makeSteps = (
    seq: Array<{
      note: BoxNote
      duration?: number
      technique?: GuitarTechnique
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
      ),
    )

  const drills: ResolvedExercise[] = []

  // 1. Box Run (Up & Down)
  if (boxNotes.length >= 4) {
    const upDown = [...boxNotes, ...boxNotes.slice(0, -1).reverse()]
    drills.push({
      id: 'drill-box-run',
      title: `Box Run (Up & Down)`,
      kind: 'drill',
      difficulty: 'beginner',
      bpm: 96,
      feel: 'straight',
      root,
      scale,
      tuning,
      whyItSounds:
        'Builds clean alternate picking and locks the full position shape into muscle memory across all 6 strings.',
      steps: makeSteps(
        upDown.map((note, idx) => ({
          note,
          duration: idx === upDown.length - 1 ? 1 : 0.5,
          technique: idx === upDown.length - 1 ? 'vibrato' : 'pick',
        })),
      ),
    })
  }

  // 2. Sequences in 3s
  if (boxNotes.length >= 6) {
    const seq3: BoxNote[] = []
    const limit = Math.min(boxNotes.length - 2, 10)
    for (let i = 0; i < limit; i++) {
      seq3.push(boxNotes[i], boxNotes[i + 1], boxNotes[i + 2])
    }
    drills.push({
      id: 'drill-seq-3s',
      title: 'Sequences in 3s (1-2-3, 2-3-4)',
      kind: 'drill',
      difficulty: 'intermediate',
      bpm: 108,
      feel: 'straight',
      root,
      scale,
      tuning,
      whyItSounds:
        'Classic rock and metal 3-note grouping that turns a plain scale box into flowing melodic phrasing.',
      steps: makeSteps(
        seq3.map((note, idx) => ({
          note,
          duration: 0.333,
          technique: idx % 3 === 1 ? 'hammer' : 'pick',
        })),
      ),
    })
  }

  // 3. Sequences in 4s
  if (boxNotes.length >= 7) {
    const seq4: BoxNote[] = []
    const limit = Math.min(boxNotes.length - 3, 8)
    for (let i = 0; i < limit; i++) {
      seq4.push(boxNotes[i], boxNotes[i + 1], boxNotes[i + 2], boxNotes[i + 3])
    }
    drills.push({
      id: 'drill-seq-4s',
      title: 'Sequences in 4s (1-2-3-4)',
      kind: 'drill',
      difficulty: 'intermediate',
      bpm: 104,
      feel: 'straight',
      root,
      scale,
      tuning,
      whyItSounds:
        '16th-note 4-note cascades develop picking synchronization and string-crossing control.',
      steps: makeSteps(
        seq4.map((note) => ({
          note,
          duration: 0.25,
          technique: 'pick',
        })),
      ),
    })
  }

  // 4. Characteristic-Tone (or Root) Pedal Drill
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
      .slice(0, 8)

    const pedalSeq: Array<{
      note: BoxNote
      duration: number
      technique: GuitarTechnique
    }> = []
    for (const target of melodyNotes) {
      pedalSeq.push({ note: pedal, duration: 0.5, technique: 'palm_mute' })
      pedalSeq.push({ note: target, duration: 0.5, technique: 'pick' })
    }
    pedalSeq.push({ note: pedal, duration: 1, technique: 'vibrato' })

    const toneLabel = pedalInfo
      ? `${pedalInfo.note} (${pedalInfo.interval})`
      : 'Root'
    drills.push({
      id: 'drill-pedal-mode',
      title: `Mode Pedal Drill (${toneLabel})`,
      kind: 'drill',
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

  // 5. Horizontal Neck Climber (diagonally ascends across strings & octaves)
  {
    const scaleChromaSet = new Set(scaleData.chromas)
    const rootChroma = scaleData.chromas[0] ?? 0
    const climberNotes: Array<{
      note: BoxNote
      duration: number
      technique: GuitarTechnique
    }> = []

    // Start near frets 2..7 on the 5th/6th string and climb 2 notes per string up the neck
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
          })
          prevMidi = bn.midi
        })
      }
    }

    // Finish on the nearest high root on high e string if reachable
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
        difficulty: 'shred',
        bpm: 118,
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

  return drills
}
