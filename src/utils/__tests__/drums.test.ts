import { describe, expect, it } from 'vitest'
import {
  DRUM_GROOVES,
  DRUM_SAMPLE_URLS,
  getDefaultGrooveForGenre,
  getDrumGroove,
  getKitProfileForGenre,
  getKitProfileForGroove,
  type DrumVoice,
} from '../drums'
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

  it('maps every drum voice and ghost snare layer to a local studio WAV sample URL', () => {
    const requiredVoices: readonly (DrumVoice | 'snare_ghost')[] = [
      'kick',
      'snare',
      'snare_ghost',
      'stick',
      'hihat_closed',
      'hihat_pedal',
      'hihat_open',
      'ride',
      'ride_bell',
      'crash',
      'china',
      'tom_hi',
      'tom_mid',
      'tom_lo',
    ]

    expect(Object.keys(DRUM_SAMPLE_URLS)).toHaveLength(requiredVoices.length)
    for (const voice of requiredVoices) {
      const url = DRUM_SAMPLE_URLS[voice]
      expect(url).toMatch(/^\/samples\/drums\/[a-z_]+\.wav$/)
    }
  })

  it('maps every genre and groove to a genre-tuned studio kit EQ profile', () => {
    expect(getKitProfileForGenre('metalcore')).toBe('modern_metal')
    expect(getKitProfileForGenre('nu_metal')).toBe('modern_metal')
    expect(getKitProfileForGenre('jazz')).toBe('warm_jazz')
    expect(getKitProfileForGenre('classic_rock')).toBe('studio_rock')
    expect(getKitProfileForGenre('funk')).toBe('studio_rock')

    for (const groove of DRUM_GROOVES) {
      expect(['modern_metal', 'studio_rock', 'warm_jazz']).toContain(
        getKitProfileForGroove(groove.id),
      )
    }
  })
})
