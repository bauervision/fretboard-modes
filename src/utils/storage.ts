// src/utils/storage.ts

import { normalizeKeyName, type KeyName } from './keys'
import { isTuningId, type TuningId } from './music'
import { SCALES, type ScaleKey } from './scales'

export const MIN_FRETS = 1
export const MAX_FRETS = 24

export type LabelType = 'note' | 'interval'

export type AppPrefs = {
  root: KeyName
  scale: ScaleKey
  tuning: TuningId
  labelType: LabelType
  fretsCount: number
  patternEnabled: boolean
  patternOffset: number
  showCharacteristic: boolean
}

export const DEFAULT_PREFS: Readonly<AppPrefs> = {
  root: 'G',
  scale: 'major',
  tuning: 'standard',
  labelType: 'note',
  fretsCount: 20,
  patternEnabled: true,
  patternOffset: 0,
  showCharacteristic: true,
}

const PREFS_KEY = 'fm_prefs_v1'
const SPLASH_SESSION_KEY = 'fm_splash_seen_v1'

export function clampFrets(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_PREFS.fretsCount
  return Math.max(MIN_FRETS, Math.min(MAX_FRETS, Math.round(value)))
}

function normalizeStoredScale(v: unknown): ScaleKey | null {
  if (typeof v !== 'string') return null
  if (v === 'minor') return 'aeolian'
  return v in SCALES ? (v as ScaleKey) : null
}

function isLabelType(v: unknown): v is LabelType {
  return v === 'note' || v === 'interval'
}

export function loadPrefs(): AppPrefs {
  if (typeof window === 'undefined') return { ...DEFAULT_PREFS }

  try {
    const raw = window.localStorage.getItem(PREFS_KEY)
    if (!raw) return { ...DEFAULT_PREFS }

    const parsed: unknown = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object') return { ...DEFAULT_PREFS }

    const rec = parsed as Record<string, unknown>

    const root = normalizeKeyName(rec.root) ?? DEFAULT_PREFS.root
    const scale = normalizeStoredScale(rec.scale) ?? DEFAULT_PREFS.scale
    const tuning = isTuningId(rec.tuning) ? rec.tuning : DEFAULT_PREFS.tuning
    const labelType = isLabelType(rec.labelType)
      ? rec.labelType
      : DEFAULT_PREFS.labelType
    const fretsCount =
      typeof rec.fretsCount === 'number'
        ? clampFrets(rec.fretsCount)
        : DEFAULT_PREFS.fretsCount
    const patternEnabled =
      typeof rec.patternEnabled === 'boolean'
        ? rec.patternEnabled
        : DEFAULT_PREFS.patternEnabled
    const patternOffset =
      typeof rec.patternOffset === 'number' &&
      Number.isFinite(rec.patternOffset)
        ? Math.trunc(rec.patternOffset)
        : DEFAULT_PREFS.patternOffset
    const showCharacteristic =
      typeof rec.showCharacteristic === 'boolean'
        ? rec.showCharacteristic
        : DEFAULT_PREFS.showCharacteristic

    return {
      root,
      scale,
      tuning,
      labelType,
      fretsCount,
      patternEnabled,
      patternOffset,
      showCharacteristic,
    }
  } catch {
    return { ...DEFAULT_PREFS }
  }
}

export function savePrefs(prefs: AppPrefs): void {
  if (typeof window === 'undefined') return

  try {
    window.localStorage.setItem(PREFS_KEY, JSON.stringify(prefs))
  } catch {
    // ignore quota / private mode
  }
}

export function hasSeenSplash(): boolean {
  if (typeof window === 'undefined') return true
  try {
    return window.sessionStorage.getItem(SPLASH_SESSION_KEY) === '1'
  } catch {
    return false
  }
}

export function markSplashSeen(): void {
  if (typeof window === 'undefined') return
  try {
    window.sessionStorage.setItem(SPLASH_SESSION_KEY, '1')
  } catch {
    // ignore private mode
  }
}
