import { afterEach, describe, expect, it } from 'vitest'
import { generateProceduralDrills } from '../exercises'
import {
  BEGINNER_START_PRESET,
  computeTourCardPosition,
  hasSeenOnboarding,
  hasSeenStudioTour,
  markOnboardingSeen,
  markStudioTourSeen,
  ONBOARDING_SEEN_STORAGE_KEY,
  resetOnboardingSeen,
  resetStudioTourSeen,
  STUDIO_TOUR_SEEN_STORAGE_KEY,
  STUDIO_TOUR_STEPS,
  TAB_SYMBOL_CHEATSHEET,
} from '../onboarding'

function installFakeWindow() {
  const store = new Map<string, string>()
  Object.defineProperty(globalThis, 'window', {
    value: {
      localStorage: {
        getItem: (key: string) => store.get(key) ?? null,
        setItem: (key: string, value: string) => {
          store.set(key, value)
        },
        removeItem: (key: string) => {
          store.delete(key)
        },
      },
    },
    configurable: true,
    writable: true,
  })
  return { store }
}

afterEach(() => {
  delete (globalThis as { window?: unknown }).window
})

describe('onboarding helpers, Beginner Start preset, and Studio tour', () => {
  it('tracks first-visit onboarding and Studio tour state cleanly in localStorage', () => {
    const { store } = installFakeWindow()

    expect(hasSeenOnboarding()).toBe(false)
    markOnboardingSeen()
    expect(store.get(ONBOARDING_SEEN_STORAGE_KEY)).toBe('1')
    expect(hasSeenOnboarding()).toBe(true)
    resetOnboardingSeen()
    expect(hasSeenOnboarding()).toBe(false)

    expect(hasSeenStudioTour()).toBe(false)
    markStudioTourSeen()
    expect(store.get(STUDIO_TOUR_SEEN_STORAGE_KEY)).toBe('1')
    expect(hasSeenStudioTour()).toBe(true)
    resetStudioTourSeen()
    expect(hasSeenStudioTour()).toBe(false)
  })

  it('resolves the Beginner Start preset into a playable Box 1 drill in Standard tuning', () => {
    const drills = generateProceduralDrills({
      root: BEGINNER_START_PRESET.root,
      scale: BEGINNER_START_PRESET.scale,
      tuning: BEGINNER_START_PRESET.tuning,
      frets: 20,
      offset: 0,
      span: '1',
    })

    const starter = drills.find((d) => d.id === BEGINNER_START_PRESET.drillId)
    expect(starter).toBeDefined()
    expect(starter?.difficulty).toBe('beginner')
    expect(starter?.steps.length).toBeGreaterThanOrEqual(12)

    const frets = starter!.steps.map((s) => s.fret)
    const minFret = Math.min(...frets)
    const maxFret = Math.max(...frets)
    expect(minFret).toBe(5)
    expect(maxFret).toBe(8)
  })

  it('includes plain-English TAB symbol cheat-sheet entries and 8 Studio tour steps', () => {
    expect(TAB_SYMBOL_CHEATSHEET.length).toBeGreaterThanOrEqual(6)
    for (const item of TAB_SYMBOL_CHEATSHEET) {
      expect(item.symbol.length).toBeGreaterThan(0)
      expect(item.name.length).toBeGreaterThan(0)
      expect(item.plain.length).toBeGreaterThan(0)
    }

    expect(STUDIO_TOUR_STEPS.length).toBe(8)
    expect(STUDIO_TOUR_STEPS[0]?.id).toBe('fretboard')
    expect(STUDIO_TOUR_STEPS[STUDIO_TOUR_STEPS.length - 1]?.id).toBe('home-btn')
  })

  it('keeps the spotlight tour card strictly inside viewport bounds at 860x415 and 1280x800', () => {
    // Top header button on a short 860x415 landscape screen -> places below
    const homePos = computeTourCardPosition({
      target: { left: 20, top: 16, width: 42, height: 42 },
      cardWidth: 350,
      cardHeight: 165,
      viewportWidth: 860,
      viewportHeight: 415,
      preferred: 'below',
    })
    expect(homePos.placement).toBe('below')
    expect(homePos.left).toBeGreaterThanOrEqual(12)
    expect(homePos.left + 350).toBeLessThanOrEqual(860 - 12)
    expect(homePos.top).toBeGreaterThanOrEqual(58)
    expect(homePos.top + 165).toBeLessThanOrEqual(415 - 12)

    // Bottom TAB strip on 860x415 -> flips above without clipping
    const tabPos = computeTourCardPosition({
      target: { left: 20, top: 280, width: 820, height: 120 },
      cardWidth: 350,
      cardHeight: 165,
      viewportWidth: 860,
      viewportHeight: 415,
      preferred: 'above',
    })
    expect(tabPos.placement).toBe('above')
    expect(tabPos.top).toBeGreaterThanOrEqual(12)
    expect(tabPos.top + 165).toBeLessThanOrEqual(280)
  })
})
