import { afterEach, describe, expect, it } from 'vitest'
import { generateProceduralDrills } from '../exercises'
import {
  BEGINNER_START_PRESET,
  hasSeenOnboarding,
  markOnboardingSeen,
  ONBOARDING_SEEN_STORAGE_KEY,
  resetOnboardingSeen,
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

describe('onboarding helpers and Beginner Start preset', () => {
  it('tracks first-visit onboarding state cleanly in localStorage', () => {
    const { store } = installFakeWindow()

    expect(hasSeenOnboarding()).toBe(false)
    markOnboardingSeen()
    expect(store.get(ONBOARDING_SEEN_STORAGE_KEY)).toBe('1')
    expect(hasSeenOnboarding()).toBe(true)

    resetOnboardingSeen()
    expect(hasSeenOnboarding()).toBe(false)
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

  it('includes plain-English TAB symbol cheat-sheet entries', () => {
    expect(TAB_SYMBOL_CHEATSHEET.length).toBeGreaterThanOrEqual(6)
    for (const item of TAB_SYMBOL_CHEATSHEET) {
      expect(item.symbol.length).toBeGreaterThan(0)
      expect(item.name.length).toBeGreaterThan(0)
      expect(item.plain.length).toBeGreaterThan(0)
    }
  })
})
