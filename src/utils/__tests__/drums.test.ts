import { describe, expect, it } from 'vitest'
import { DRUM_GROOVES, getDefaultGrooveForGenre, getDrumGroove } from '../drums'
import { GENRE_PRESETS } from '../genres'

describe('studio drum kit grooves', () => {
  it('defines 7 valid drum grooves with bounded hit velocities and valid bar grids', () => {
    expect(DRUM_GROOVES).toHaveLength(7)

    for (const groove of DRUM_GROOVES) {
      expect(getDrumGroove(groove.id).id).toBe(groove.id)
      expect(groove.pattern.length).toBe(groove.stepsPerBar)
      expect(groove.stepsPerBar === 16 || groove.stepsPerBar === 12).toBe(true)

      let hitCount = 0
      for (const step of groove.pattern) {
        for (const hit of step) {
          hitCount++
          expect(hit.velocity).toBeGreaterThan(0)
          expect(hit.velocity).toBeLessThanOrEqual(1)
        }
      }
      expect(hitCount).toBeGreaterThanOrEqual(6)
    }
  })

  it('maps every genre preset to a valid default drum groove', () => {
    const validIds = new Set(DRUM_GROOVES.map((g) => g.id))
    for (const genre of GENRE_PRESETS) {
      const grooveId = getDefaultGrooveForGenre(genre.id)
      expect(validIds.has(grooveId)).toBe(true)
    }
    expect(getDefaultGrooveForGenre('metalcore')).toBe('metalcore')
    expect(getDefaultGrooveForGenre('jazz')).toBe('jazz')
    expect(getDefaultGrooveForGenre('funk')).toBe('funk')
  })
})
