import { describe, expect, it } from 'vitest'
import { getDefaultToneForGenre, midiToFrequency } from '../audio'
import { resolveCuratedLick } from '../exercises'
import { getFeaturedLickForGenre } from '../licks'
import {
  buildTabColumns,
  formatExerciseAsAsciiTab,
  formatTabToken,
} from '../tab'
import { layoutExerciseMeasures, packMeasuresIntoRows } from '../tabLayout'

describe('guitar TAB formatter and audio utilities', () => {
  it('formats standard guitar TAB technique symbols accurately', () => {
    const base = {
      index: 0,
      stringIdx: 1,
      fret: 15,
      midi: 74,
      note: 'D',
      interval: 'b7',
      isRoot: false,
      isCharacteristic: false,
      durationBeats: 1,
    }

    expect(formatTabToken({ ...base, technique: 'pick' })).toBe('15')
    expect(
      formatTabToken({ ...base, technique: 'bend_full', bendSemitones: 2 }),
    ).toBe('15b17')
    expect(
      formatTabToken({ ...base, technique: 'bend_half', bendSemitones: 1 }),
    ).toBe('15b16')
    expect(formatTabToken({ ...base, technique: 'hammer' })).toBe('h15')
    expect(formatTabToken({ ...base, technique: 'pull' })).toBe('p15')
    expect(formatTabToken({ ...base, technique: 'slide_up' })).toBe('/15')
    expect(formatTabToken({ ...base, technique: 'slide_down' })).toBe('\\15')
    expect(formatTabToken({ ...base, technique: 'vibrato' })).toBe('15~')
    expect(formatTabToken({ ...base, technique: 'release' })).toBe('15r')
  })

  it('builds 6-string Drop D ASCII TAB with PM markers and full-step bends for Metalcore', () => {
    const resolved = resolveCuratedLick(getFeaturedLickForGenre('metalcore'), {
      root: 'E',
      tuning: 'drop_d',
      frets: 20,
    })

    const cols = buildTabColumns(resolved)
    expect(cols).toHaveLength(resolved.steps.length)
    expect(cols.some((c) => c.palmMuted)).toBe(true)
    expect(cols.some((c) => c.token.includes('b'))).toBe(true)

    const ascii = formatExerciseAsAsciiTab(resolved)
    const lines = ascii.split('\n')
    expect(lines.some((l) => l.startsWith('e|-'))).toBe(true)
    expect(lines.some((l) => l.startsWith('B|-'))).toBe(true)
    expect(lines.some((l) => l.startsWith('D|-'))).toBe(true)
    expect(ascii).toContain('PM')
    expect(ascii).toMatch(/(?:1[2-9]|20)b(?:1[4-9]|2[0-2])/)
  })

  it('computes accurate MIDI frequencies and genre tone defaults', () => {
    expect(midiToFrequency(69)).toBeCloseTo(440, 5)
    expect(midiToFrequency(40)).toBeCloseTo(82.4069, 3)
    expect(getDefaultToneForGenre('metalcore')).toBe('metal')
    expect(getDefaultToneForGenre('jazz')).toBe('jazz')
    expect(getDefaultToneForGenre('funk')).toBe('funk')
    expect(getDefaultToneForGenre('classic_rock')).toBe('crunch')
  })

  it('lays out engraved measures with PM spans, rhythm beams, and multi-row sheet packing', () => {
    const resolved = resolveCuratedLick(getFeaturedLickForGenre('metalcore'), {
      root: 'E',
      tuning: 'drop_d',
      frets: 20,
    })

    const measures = layoutExerciseMeasures(resolved)
    expect(measures.length).toBeGreaterThanOrEqual(2)
    expect(measures[0].measureNumber).toBe(1)
    expect(measures[0].pmSpans.length).toBeGreaterThan(0)
    expect(measures.some((m) => m.beamGroups.length > 0)).toBe(true)

    const totalNodes = measures.reduce((sum, m) => sum + m.nodes.length, 0)
    expect(totalNodes).toBe(resolved.steps.length)

    const rows = packMeasuresIntoRows(measures, 600, 62)
    expect(rows.length).toBeGreaterThanOrEqual(2)
    const packedMeasureCount = rows.reduce((sum, r) => sum + r.length, 0)
    expect(packedMeasureCount).toBe(measures.length)
  })
})
