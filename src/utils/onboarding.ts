// src/utils/onboarding.ts

import type { GuitarToneId } from './audio'
import type { DrumGrooveId } from './drums'
import type { KeyName } from './keys'
import type { TuningId } from './music'
import type { ScaleKey } from './scales'

export const ONBOARDING_SEEN_STORAGE_KEY = 'fm_onboarding_seen_v1'

export type BeginnerStartPreset = {
  root: KeyName
  scale: ScaleKey
  tuning: TuningId
  drillId: string
  speed: 0.75
  tone: GuitarToneId
  drumGroove: DrumGrooveId
}

/**
 * The friendliest possible first session for a newer guitarist:
 * Standard tuning, A Minor Pentatonic (2 notes per string in Box 1, frets 5-8),
 * simple steady up-and-down Box Run slowed to 75% (~72 BPM) on a warm clean tone.
 */
export const BEGINNER_START_PRESET: Readonly<BeginnerStartPreset> = {
  root: 'A',
  scale: 'minor_pentatonic',
  tuning: 'standard',
  drillId: 'drill-box-run',
  speed: 0.75,
  tone: 'jazz',
  drumGroove: 'classic_rock',
}

export type TabSymbolHint = {
  symbol: string
  name: string
  plain: string
}

export const TAB_SYMBOL_CHEATSHEET: readonly TabSymbolHint[] = [
  {
    symbol: 'H',
    name: 'Hammer-on',
    plain: 'Tap a higher fret without picking',
  },
  { symbol: 'P', name: 'Pull-off', plain: 'Pull finger off to a lower fret' },
  { symbol: '/', name: 'Slide', plain: 'Glide your finger up or down' },
  { symbol: 'full', name: 'Bend', plain: 'Push string up for a higher pitch' },
  {
    symbol: 'P.M.',
    name: 'Palm Mute',
    plain: 'Rest picking hand on the bridge',
  },
  { symbol: '~', name: 'Vibrato', plain: 'Gently wiggle the held note' },
] as const

export function hasSeenOnboarding(): boolean {
  if (typeof window === 'undefined') return true

  try {
    return window.localStorage.getItem(ONBOARDING_SEEN_STORAGE_KEY) === '1'
  } catch {
    return true
  }
}

export function markOnboardingSeen(): void {
  if (typeof window === 'undefined') return

  try {
    window.localStorage.setItem(ONBOARDING_SEEN_STORAGE_KEY, '1')
  } catch {
    // ignore private mode / quota errors
  }
}

export function resetOnboardingSeen(): void {
  if (typeof window === 'undefined') return

  try {
    window.localStorage.removeItem(ONBOARDING_SEEN_STORAGE_KEY)
  } catch {
    // ignore
  }
}
