import { describe, expect, it } from 'vitest'
import { CORE_MODE_CARDS, GENRE_PRESETS } from '../genres'
import { KEYS } from '../keys'
import { getScaleData, isTuningId } from '../music'
import { computePatternPositions } from '../patterns'
import { hasPlayableBackingTrack } from '../backingTracks'
import { SCALES } from '../scales'

describe('home screen genre presets and core mode cards', () => {
  it('defines all 7 requested genres with valid keys, scales, tunings, patterns, and backing tracks', () => {
    const ids = GENRE_PRESETS.map((g) => g.id)
    expect(ids).toEqual([
      'metalcore',
      'jazz',
      'classic_rock',
      'rock_80s',
      'funk',
      'grunge_alt',
      'nu_metal',
    ])

    for (const preset of GENRE_PRESETS) {
      expect((KEYS as readonly string[]).includes(preset.defaultKey)).toBe(true)
      expect(preset.scale in SCALES).toBe(true)
      expect(isTuningId(preset.tuning)).toBe(true)
      expect(hasPlayableBackingTrack(preset.defaultKey, preset.scale)).toBe(
        true,
      )

      const pattern = computePatternPositions({
        root: preset.defaultKey,
        scale: preset.scale,
        tuning: preset.tuning,
        frets: 20,
        offset: 0,
      })
      expect(pattern.fretsByDisplayString).toHaveLength(6)
    }
  })

  it('covers all 7 diatonic modes with accurate characteristic color tones', () => {
    expect(CORE_MODE_CARDS).toHaveLength(7)
    for (const card of CORE_MODE_CARDS) {
      const data = getScaleData('G', card.scale)
      expect(data.notes).toHaveLength(7)
      if (card.colorTone) {
        expect(data.intervals).toContain(card.colorTone)
      }
    }
  })
})
