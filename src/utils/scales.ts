// src/utils/scales.ts

export type ScaleKey =
  | 'major'
  | 'minor'
  | 'dorian'
  | 'phrygian'
  | 'lydian'
  | 'mixolydian'
  | 'aeolian'
  | 'locrian'
  | 'pentatonic'
  | 'minor_pentatonic'
  | 'harmonic_minor'
  | 'melodic_minor'
  | 'blues'
  | 'whole_tone'
  | 'diminished'

export type PatternStrategy = '3nps' | '2nps' | 'blues'

export type ScaleDef = {
  key: ScaleKey
  label: string

  /**
   * List of Tonal scale names to try, in order.
   * Appended after the tonic: `${tonic} ${name}`
   */
  tonalNames: readonly string[]

  family: 'diatonic' | 'pentatonic' | 'minor' | 'major' | 'symmetric' | 'other'

  /**
   * Guitar fingering strategy used for position boxes.
   */
  patternStrategy: PatternStrategy

  /**
   * Characteristic modal / color intervals (formatted guitarist labels, e.g. '#4', '6', 'b2', 'b5').
   */
  characteristicIntervals: readonly string[]
}

export function normalizeScaleKey(v: string): string {
  return v.trim().toLowerCase().replace(/\s+/g, '_')
}

export const SCALES: Readonly<Record<ScaleKey, ScaleDef>> = {
  major: {
    key: 'major',
    label: 'Major (Ionian)',
    tonalNames: ['major', 'ionian'],
    family: 'major',
    patternStrategy: '3nps',
    characteristicIntervals: [],
  },

  minor: {
    key: 'minor',
    label: 'Minor (Aeolian)',
    tonalNames: ['aeolian', 'natural minor', 'minor'],
    family: 'minor',
    patternStrategy: '3nps',
    characteristicIntervals: ['b6'],
  },

  dorian: {
    key: 'dorian',
    label: 'Dorian',
    tonalNames: ['dorian'],
    family: 'diatonic',
    patternStrategy: '3nps',
    characteristicIntervals: ['6'],
  },

  phrygian: {
    key: 'phrygian',
    label: 'Phrygian',
    tonalNames: ['phrygian'],
    family: 'diatonic',
    patternStrategy: '3nps',
    characteristicIntervals: ['b2'],
  },

  lydian: {
    key: 'lydian',
    label: 'Lydian',
    tonalNames: ['lydian'],
    family: 'diatonic',
    patternStrategy: '3nps',
    characteristicIntervals: ['#4'],
  },

  mixolydian: {
    key: 'mixolydian',
    label: 'Mixolydian',
    tonalNames: ['mixolydian'],
    family: 'diatonic',
    patternStrategy: '3nps',
    characteristicIntervals: ['b7'],
  },

  aeolian: {
    key: 'aeolian',
    label: 'Minor (Aeolian)',
    tonalNames: ['aeolian', 'natural minor', 'minor'],
    family: 'diatonic',
    patternStrategy: '3nps',
    characteristicIntervals: ['b6'],
  },

  locrian: {
    key: 'locrian',
    label: 'Locrian',
    tonalNames: ['locrian'],
    family: 'diatonic',
    patternStrategy: '3nps',
    characteristicIntervals: ['b5', 'b2'],
  },

  pentatonic: {
    key: 'pentatonic',
    label: 'Major Pentatonic',
    tonalNames: ['major pentatonic'],
    family: 'pentatonic',
    patternStrategy: '2nps',
    characteristicIntervals: [],
  },

  minor_pentatonic: {
    key: 'minor_pentatonic',
    label: 'Minor Pentatonic',
    tonalNames: ['minor pentatonic'],
    family: 'pentatonic',
    patternStrategy: '2nps',
    characteristicIntervals: [],
  },

  harmonic_minor: {
    key: 'harmonic_minor',
    label: 'Harmonic Minor',
    tonalNames: ['harmonic minor'],
    family: 'minor',
    patternStrategy: '3nps',
    characteristicIntervals: ['7'],
  },

  melodic_minor: {
    key: 'melodic_minor',
    label: 'Melodic Minor',
    tonalNames: ['melodic minor'],
    family: 'minor',
    patternStrategy: '3nps',
    characteristicIntervals: ['6', '7'],
  },

  blues: {
    key: 'blues',
    label: 'Blues',
    tonalNames: ['blues'],
    family: 'other',
    patternStrategy: 'blues',
    characteristicIntervals: ['b5'],
  },

  whole_tone: {
    key: 'whole_tone',
    label: 'Whole Tone',
    tonalNames: ['whole tone'],
    family: 'symmetric',
    patternStrategy: '2nps',
    characteristicIntervals: ['#4', '#5'],
  },

  diminished: {
    key: 'diminished',
    label: 'Diminished (Octatonic)',
    tonalNames: ['diminished', 'octatonic'],
    family: 'symmetric',
    patternStrategy: '3nps',
    characteristicIntervals: ['b5'],
  },
} as const

export function resolveScaleDef(scale: string): ScaleDef | null {
  const key = normalizeScaleKey(scale) as ScaleKey
  const direct = (SCALES as Record<string, ScaleDef | undefined>)[key]
  if (direct) return direct

  const key2 = normalizeScaleKey(scale).replace(/ /g, '_') as ScaleKey
  const direct2 = (SCALES as Record<string, ScaleDef | undefined>)[key2]
  return direct2 ?? null
}

export function listScaleDefs(keys?: readonly ScaleKey[]): ScaleDef[] {
  const useKeys = keys ?? (Object.keys(SCALES) as ScaleKey[])
  return useKeys.map((k) => SCALES[k])
}

export function getScaleLabel(scale: ScaleKey): string {
  return SCALES[scale]?.label ?? scale
}

export function isPentatonicScaleKey(scale: ScaleKey): boolean {
  return SCALES[scale]?.family === 'pentatonic'
}

export function getPatternStrategy(scale: ScaleKey): PatternStrategy {
  return SCALES[scale]?.patternStrategy ?? '3nps'
}

export function getPatternModeLabel(scale: ScaleKey): string {
  const strategy = getPatternStrategy(scale)
  if (strategy === '2nps') return '2NPS Position Mode'
  if (strategy === 'blues') return 'Blues Box Mode'
  return '3NPS Position Mode'
}
