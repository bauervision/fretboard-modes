// src/utils/keys.ts

export const KEYS = [
  'C',
  'C#',
  'Db',
  'D',
  'Eb',
  'E',
  'F',
  'F#',
  'Gb',
  'G',
  'Ab',
  'A',
  'Bb',
  'B',
] as const

export type KeyName = (typeof KEYS)[number]

const LEGACY_KEY_MAP: Readonly<Record<string, KeyName>> = {
  'D#': 'Eb',
  'G#': 'Ab',
  'A#': 'Bb',
}

export function normalizeKeyName(raw: unknown): KeyName | null {
  if (typeof raw !== 'string') return null
  if ((KEYS as readonly string[]).includes(raw)) return raw as KeyName
  return LEGACY_KEY_MAP[raw] ?? null
}

/**
 * Canonical 12-tone slot for backing track maps that index by pitch class
 * (so C# and Db share one entry, F# and Gb share one entry, etc.).
 */
export type BackingTrackKey =
  'C' | 'C#' | 'D' | 'Eb' | 'E' | 'F' | 'F#' | 'G' | 'Ab' | 'A' | 'Bb' | 'B'

const KEY_TO_BT_SLOT: Readonly<Record<KeyName, BackingTrackKey>> = {
  C: 'C',
  'C#': 'C#',
  Db: 'C#',
  D: 'D',
  Eb: 'Eb',
  E: 'E',
  F: 'F',
  'F#': 'F#',
  Gb: 'F#',
  G: 'G',
  Ab: 'Ab',
  A: 'A',
  Bb: 'Bb',
  B: 'B',
}

export function toBackingTrackKey(key: KeyName): BackingTrackKey {
  return KEY_TO_BT_SLOT[key]
}
