// src/utils/genres.ts

import type { KeyName } from './keys'
import type { TuningId } from './music'
import type { ScaleKey } from './scales'

export type GenreId =
  | 'metalcore'
  | 'jazz'
  | 'classic_rock'
  | 'rock_80s'
  | 'funk'
  | 'grunge_alt'
  | 'nu_metal'

export type GenrePreset = {
  id: GenreId
  name: string
  tagline: string
  defaultKey: KeyName
  scale: ScaleKey
  tuning: TuningId
  accent: 'teal' | 'amber'
  badge: string
}

export const GENRE_PRESETS: readonly GenrePreset[] = [
  {
    id: 'metalcore',
    name: 'Metalcore',
    tagline: 'Galloping low-D pedals, neck climbs & soaring bends',
    defaultKey: 'E',
    scale: 'aeolian',
    tuning: 'drop_d',
    accent: 'amber',
    badge: 'Drop D · Aeolian',
  },
  {
    id: 'jazz',
    name: 'Jazz',
    tagline: 'Smooth min7 color & fluid runs around the raised 6th',
    defaultKey: 'F#',
    scale: 'dorian',
    tuning: 'standard',
    accent: 'teal',
    badge: 'Std · Dorian',
  },
  {
    id: 'classic_rock',
    name: 'Classic Rock',
    tagline: 'Driving riffs & swagger built on the punchy b7',
    defaultKey: 'A',
    scale: 'mixolydian',
    tuning: 'standard',
    accent: 'teal',
    badge: 'Std · Mixolydian',
  },
  {
    id: 'rock_80s',
    name: '80s Rock',
    tagline: 'Heroic arena leads lifted by the bright Lydian #4',
    defaultKey: 'E',
    scale: 'lydian',
    tuning: 'standard',
    accent: 'amber',
    badge: 'Std · Lydian',
  },
  {
    id: 'funk',
    name: 'Funk',
    tagline: 'Tight pocket grooves & snappy Dorian 6th stabs',
    defaultKey: 'D',
    scale: 'dorian',
    tuning: 'standard',
    accent: 'teal',
    badge: 'Std · Dorian',
  },
  {
    id: 'grunge_alt',
    name: 'Grunge / Alt',
    tagline: 'Heavy Drop D sludge, bends & gritty b5 tension',
    defaultKey: 'D',
    scale: 'blues',
    tuning: 'drop_d',
    accent: 'amber',
    badge: 'Drop D · Blues',
  },
  {
    id: 'nu_metal',
    name: 'Nu Metal',
    tagline: 'Dark, aggressive half-step b2 bounce & syncopation',
    defaultKey: 'D',
    scale: 'phrygian',
    tuning: 'drop_d',
    accent: 'amber',
    badge: 'Drop D · Phrygian',
  },
] as const

export type ModeCardInfo = {
  scale: ScaleKey
  shortName: string
  mood: string
  colorTone: string | null
}

export const CORE_MODE_CARDS: readonly ModeCardInfo[] = [
  {
    scale: 'major',
    shortName: 'Ionian',
    mood: 'Bright · Major',
    colorTone: null,
  },
  {
    scale: 'dorian',
    shortName: 'Dorian',
    mood: 'Jazzy · Funk',
    colorTone: '6',
  },
  {
    scale: 'phrygian',
    shortName: 'Phrygian',
    mood: 'Dark · Metal',
    colorTone: 'b2',
  },
  {
    scale: 'lydian',
    shortName: 'Lydian',
    mood: 'Dreamy · 80s',
    colorTone: '#4',
  },
  {
    scale: 'mixolydian',
    shortName: 'Mixolydian',
    mood: 'Bluesy · Rock',
    colorTone: 'b7',
  },
  {
    scale: 'aeolian',
    shortName: 'Aeolian',
    mood: 'Heavy · Minor',
    colorTone: 'b6',
  },
  {
    scale: 'locrian',
    shortName: 'Locrian',
    mood: 'Tense · Dim',
    colorTone: 'b5',
  },
] as const
