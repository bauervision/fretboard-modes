import { describe, expect, it } from 'vitest'
import {
  generateDailyRiff,
  getTodayDateKey,
  loadSavedRiffs,
  persistSavedRiffs,
  type SavedRiffRecord,
} from '../dailyRiff'
import { resolveCuratedLick } from '../exercises'
import { GENRE_PRESETS } from '../genres'
import { CURATED_LICKS } from '../licks'
import { getScaleData, getTuningDef } from '../music'

function createMemoryStorage(): Storage {
  const store = new Map<string, string>()
  return {
    get length() {
      return store.size
    },
    clear: () => store.clear(),
    getItem: (k: string) => store.get(k) ?? null,
    key: (idx: number) => Array.from(store.keys())[idx] ?? null,
    removeItem: (k: string) => {
      store.delete(k)
    },
    setItem: (k: string, v: string) => {
      store.set(k, v)
    },
  }
}

describe('Daily Riff generator and saved favorites storage', () => {
  it('generates deterministic Riff of the Day for a given date and fresh riffs on new dates or rolls', () => {
    const a1 = generateDailyRiff({ dateKey: '2026-12-15', rollIndex: 0 })
    const a2 = generateDailyRiff({ dateKey: '2026-12-15', rollIndex: 0 })
    const nextDay = generateDailyRiff({ dateKey: '2026-12-16', rollIndex: 0 })
    const nextRoll = generateDailyRiff({ dateKey: '2026-12-15', rollIndex: 1 })

    expect(a1.lick).toEqual(a2.lick)
    expect(a1.recommendedRoot).toBe(a2.recommendedRoot)
    expect(nextDay.lick.id).not.toBe(a1.lick.id)
    expect(nextRoll.lick.id).not.toBe(a1.lick.id)
    expect(getTodayDateKey(new Date(2026, 11, 15))).toBe('2026-12-15')
  })

  it('produces valid, playable, 100% in-scale riffs across 30 days and all 7 genres in both 1 Pos and Full Neck', () => {
    for (let day = 1; day <= 30; day++) {
      const dateKey = `2026-11-${String(day).padStart(2, '0')}`
      const daily = generateDailyRiff({ dateKey, rollIndex: 0 })
      const scaleChromas = new Set(
        getScaleData(daily.recommendedRoot, daily.lick.scale).chromas,
      )
      const openMidis = getTuningDef(daily.lick.recommendedTuning)
        .midiLowToHigh.slice()
        .reverse()

      for (const span of ['1', 'full'] as const) {
        const resolved = resolveCuratedLick(daily.lick, {
          root: daily.recommendedRoot,
          tuning: daily.lick.recommendedTuning,
          frets: 20,
          offset: 0,
          span,
        })
        expect(resolved.steps.length).toBeGreaterThanOrEqual(10)
        for (const step of resolved.steps) {
          expect(step.fret).toBeGreaterThanOrEqual(0)
          expect(step.fret).toBeLessThanOrEqual(20)
          expect(step.midi).toBe(openMidis[step.stringIdx] + step.fret)
          expect(scaleChromas.has(step.midi % 12)).toBe(true)
        }
      }
    }

    // Every genre builds a distinct valid riff
    for (const genre of GENRE_PRESETS) {
      const bundle = generateDailyRiff({
        dateKey: '2026-12-15',
        genre: genre.id,
        rollIndex: 2,
      })
      expect(bundle.lick.genre).toBe(genre.id)
      expect(bundle.lick.steps.length).toBeGreaterThanOrEqual(10)
    }
  })

  it('persists, reloads, and safely guards against corrupted saved-riff storage', () => {
    const storage = createMemoryStorage()
    expect(loadSavedRiffs(storage)).toEqual([])

    const daily = generateDailyRiff({ dateKey: '2026-12-15', rollIndex: 0 })
    const rec: SavedRiffRecord = {
      lick: daily.lick,
      root: daily.recommendedRoot,
      tuning: daily.lick.recommendedTuning,
      savedAt: '2026-12-15T12:00:00.000Z',
    }
    persistSavedRiffs([rec], storage)

    const loaded = loadSavedRiffs(storage)
    expect(loaded).toHaveLength(1)
    expect(loaded[0].lick.id).toBe(daily.lick.id)

    storage.setItem('fretboard-modes:saved-riffs:v1', '{broken-json')
    expect(loadSavedRiffs(storage)).toEqual([])
  })

  it('guarantees musical ending diversity across all 35 curated licks and rolled Daily Riffs', () => {
    // Curated licks: at least 5 distinct ending techniques, vibrato under 20%
    const curatedEndings = CURATED_LICKS.map(
      (l) => l.steps[l.steps.length - 1]?.technique ?? 'pick',
    )
    const uniqueCurated = new Set(curatedEndings)
    expect(uniqueCurated.size).toBeGreaterThanOrEqual(5)
    const curatedVibratoCount = curatedEndings.filter(
      (t) => t === 'vibrato',
    ).length
    expect(curatedVibratoCount).toBeLessThanOrEqual(6)

    // Daily Riffs rolled across 25 rolls: diverse endings & step profiles, vibrato rare
    const dailyEndings = Array.from({ length: 25 }, (_, rollIndex) => {
      const b = generateDailyRiff({ dateKey: '2026-12-16', rollIndex })
      return b.lick.steps[b.lick.steps.length - 1]?.technique ?? 'pick'
    })
    const uniqueDaily = new Set(dailyEndings)
    expect(uniqueDaily.size).toBeGreaterThanOrEqual(5)
    const dailyVibratoCount = dailyEndings.filter((t) => t === 'vibrato').length
    expect(dailyVibratoCount).toBeLessThanOrEqual(5)
  })
})
