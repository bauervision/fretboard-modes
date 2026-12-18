// src/utils/onboarding.ts

import type { GuitarToneId } from './audio'
import type { DrumGrooveId } from './drums'
import type { KeyName } from './keys'
import type { TuningId } from './music'
import type { ScaleKey } from './scales'

export const ONBOARDING_SEEN_STORAGE_KEY = 'fm_onboarding_seen_v1'
export const STUDIO_TOUR_SEEN_STORAGE_KEY = 'fm_studio_tour_seen_v1'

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

export type StudioTourTargetId =
  | 'fretboard'
  | 'play-controls'
  | 'tab-strip'
  | 'practice-controls'
  | 'key-scale-tuning'
  | 'position-span'
  | 'licks-and-tools'
  | 'home-btn'

export type StudioTourStep = {
  id: StudioTourTargetId
  title: string
  body: string
  tip?: string
  /** When true, users can click directly inside the spotlighted area (e.g., tap a note or press Play). */
  allowTargetInteraction?: boolean
  preferredPlacement?: 'below' | 'above' | 'right' | 'left'
}

export const STUDIO_TOUR_STEPS: readonly StudioTourStep[] = [
  {
    id: 'fretboard',
    title: 'Your Interactive Guitar Neck',
    body: 'Glowing dots show exactly where to place your fingers. Thinnest string (e) is on top and thickest (E) is on the bottom — just like looking down at your guitar.',
    tip: 'Try tapping any glowing dot right now to hear how it sounds!',
    allowTargetInteraction: true,
    preferredPlacement: 'below',
  },
  {
    id: 'play-controls',
    title: 'Press Play to Watch & Listen',
    body: 'Hit Play to watch the guitar neck and TAB light up note-by-note together. Turn on Loop right next to it to repeat smoothly while your fingers learn.',
    tip: 'You can press Spacebar anytime to Play or Pause.',
    allowTargetInteraction: true,
    preferredPlacement: 'above',
  },
  {
    id: 'tab-strip',
    title: 'Follow Along in Guitar TAB',
    body: 'The 6 lines match your 6 strings, and each number tells you which fret to press (0 = open string). Click any number in the TAB to jump straight to that note.',
    allowTargetInteraction: true,
    preferredPlacement: 'above',
  },
  {
    id: 'practice-controls',
    title: 'Slow Down, Pick a Tone & Add Drums',
    body: 'Slow any riff down to 50%–75% while learning, choose a guitar amp tone, turn on the built-in Drums, or mute Gtr to play the guitar part yourself.',
    preferredPlacement: 'above',
  },
  {
    id: 'key-scale-tuning',
    title: 'Change Key, Scale, Tuning & Jam Tracks',
    body: 'Pick any musical key, explore different scales and modes, switch between Standard and Drop D tuning, or open the music note for standalone drum jams.',
    preferredPlacement: 'below',
  },
  {
    id: 'position-span',
    title: 'Move Your Hand Position Along the Neck',
    body: 'Use the arrows to slide up or down the neck. Stay on 1 Pos for one comfortable 4-fret hand box, or widen to 2–4 Pos or Full Neck whenever you are ready.',
    preferredPlacement: 'below',
  },
  {
    id: 'licks-and-tools',
    title: 'Jam Track, Licks, Drills & Focus Mode',
    body: 'Tap Jam Track to launch the Fullscreen Virtual Drummer Stage (real studio drums, fills & bass), open Licks & Drills for 55+ genre riffs & exercises, ? for help, or Focus for a bigger fretboard.',
    preferredPlacement: 'below',
  },
  {
    id: 'home-btn',
    title: 'Return Home Anytime',
    body: 'Tap Home anytime to visit the Fretboard Studio hub — launch today’s Daily Jam or Daily Riff, explore 12-key Chords, switch modes, or restart Beginner Start.',
    preferredPlacement: 'below',
  },
] as const

export type SimpleRect = {
  left: number
  top: number
  width: number
  height: number
}

export type TourCardPlacement = {
  left: number
  top: number
  placement: 'below' | 'above' | 'right' | 'left' | 'center'
}

/**
 * Computes a viewport-safe position for the spotlight callout card that prefers
 * not covering the spotlighted element even on short landscape viewports (~415px tall).
 */
export function computeTourCardPosition(params: {
  target: SimpleRect
  cardWidth: number
  cardHeight: number
  viewportWidth: number
  viewportHeight: number
  preferred?: 'below' | 'above' | 'right' | 'left'
  gap?: number
  margin?: number
}): TourCardPlacement {
  const {
    target,
    cardWidth,
    cardHeight,
    viewportWidth,
    viewportHeight,
    preferred = 'below',
    gap = 12,
    margin = 12,
  } = params

  const targetRight = target.left + target.width
  const targetBottom = target.top + target.height
  const targetCenterX = target.left + target.width / 2
  const targetCenterY = target.top + target.height / 2

  const clampX = (x: number) =>
    Math.max(margin, Math.min(viewportWidth - cardWidth - margin, x))
  const clampY = (y: number) =>
    Math.max(margin, Math.min(viewportHeight - cardHeight - margin, y))

  const spaceBelow = viewportHeight - targetBottom - margin
  const spaceAbove = target.top - margin
  const spaceRight = viewportWidth - targetRight - margin
  const spaceLeft = target.left - margin

  const fits: Record<'below' | 'above' | 'right' | 'left', boolean> = {
    below: spaceBelow >= cardHeight + gap,
    above: spaceAbove >= cardHeight + gap,
    right: spaceRight >= cardWidth + gap,
    left: spaceLeft >= cardWidth + gap,
  }

  const order: Array<'below' | 'above' | 'right' | 'left'> = [
    preferred,
    ...(['below', 'above', 'right', 'left'] as const).filter(
      (p) => p !== preferred,
    ),
  ]

  const chosen = order.find((p) => fits[p])

  if (chosen === 'below') {
    return {
      left: clampX(targetCenterX - cardWidth / 2),
      top: clampY(targetBottom + gap),
      placement: 'below',
    }
  }
  if (chosen === 'above') {
    return {
      left: clampX(targetCenterX - cardWidth / 2),
      top: clampY(target.top - cardHeight - gap),
      placement: 'above',
    }
  }
  if (chosen === 'right') {
    return {
      left: clampX(targetRight + gap),
      top: clampY(targetCenterY - cardHeight / 2),
      placement: 'right',
    }
  }
  if (chosen === 'left') {
    return {
      left: clampX(target.left - cardWidth - gap),
      top: clampY(targetCenterY - cardHeight / 2),
      placement: 'left',
    }
  }

  // Fallback when target fills most of a short viewport: anchor in whichever vertical side has more room
  if (spaceBelow >= spaceAbove) {
    return {
      left: clampX(targetCenterX - cardWidth / 2),
      top: clampY(viewportHeight - cardHeight - margin),
      placement: 'below',
    }
  }
  return {
    left: clampX(targetCenterX - cardWidth / 2),
    top: clampY(margin),
    placement: 'above',
  }
}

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

export function hasSeenStudioTour(): boolean {
  if (typeof window === 'undefined') return true

  try {
    return window.localStorage.getItem(STUDIO_TOUR_SEEN_STORAGE_KEY) === '1'
  } catch {
    return true
  }
}

export function markStudioTourSeen(): void {
  if (typeof window === 'undefined') return

  try {
    window.localStorage.setItem(STUDIO_TOUR_SEEN_STORAGE_KEY, '1')
  } catch {
    // ignore private mode / quota errors
  }
}

export function resetStudioTourSeen(): void {
  if (typeof window === 'undefined') return

  try {
    window.localStorage.removeItem(STUDIO_TOUR_SEEN_STORAGE_KEY)
  } catch {
    // ignore
  }
}
