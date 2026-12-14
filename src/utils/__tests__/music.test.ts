import { describe, expect, it } from 'vitest'
import { KEYS } from '../keys'
import { formatInterval, getScaleData, noteAtFret } from '../music'
import { SCALES, type ScaleKey } from '../scales'

const ACTIVE_SCALES: ScaleKey[] = [
  'major',
  'dorian',
  'phrygian',
  'lydian',
  'mixolydian',
  'aeolian',
  'locrian',
  'pentatonic',
  'minor_pentatonic',
  'harmonic_minor',
  'melodic_minor',
  'blues',
  'whole_tone',
  'diminished',
]

describe('music theory & enharmonics', () => {
  it('spells flat keys accurately instead of defaulting to sharps', () => {
    expect(getScaleData('F', 'major').notes).toEqual([
      'F',
      'G',
      'A',
      'Bb',
      'C',
      'D',
      'E',
    ])
    expect(getScaleData('Bb', 'major').notes).toEqual([
      'Bb',
      'C',
      'D',
      'Eb',
      'F',
      'G',
      'A',
    ])
    expect(getScaleData('Eb', 'major').notes).toEqual([
      'Eb',
      'F',
      'G',
      'Ab',
      'Bb',
      'C',
      'D',
    ])
    expect(getScaleData('G', 'lydian').notes).toEqual([
      'G',
      'A',
      'B',
      'C#',
      'D',
      'E',
      'F#',
    ])
  })

  it('produces real guitarist musical intervals instead of 1..N indices', () => {
    expect(getScaleData('G', 'major').intervals).toEqual([
      'R',
      '2',
      '3',
      '4',
      '5',
      '6',
      '7',
    ])
    expect(getScaleData('D', 'dorian').intervals).toEqual([
      'R',
      '2',
      'b3',
      '4',
      '5',
      '6',
      'b7',
    ])
    expect(getScaleData('E', 'phrygian').intervals).toEqual([
      'R',
      'b2',
      'b3',
      '4',
      '5',
      'b6',
      'b7',
    ])
    expect(getScaleData('F', 'lydian').intervals).toEqual([
      'R',
      '2',
      '3',
      '#4',
      '5',
      '6',
      '7',
    ])
    expect(getScaleData('G', 'mixolydian').intervals).toEqual([
      'R',
      '2',
      '3',
      '4',
      '5',
      '6',
      'b7',
    ])
    expect(getScaleData('A', 'minor_pentatonic').intervals).toEqual([
      'R',
      'b3',
      '4',
      '5',
      'b7',
    ])
    expect(getScaleData('G', 'pentatonic').intervals).toEqual([
      'R',
      '2',
      '3',
      '5',
      '6',
    ])
    expect(getScaleData('A', 'blues').intervals).toEqual([
      'R',
      'b3',
      '4',
      'b5',
      '5',
      'b7',
    ])
    expect(getScaleData('C', 'whole_tone').intervals).toEqual([
      'R',
      '2',
      '3',
      '#4',
      '#5',
      'b7',
    ])
    expect(getScaleData('C', 'diminished').intervals).toEqual([
      'R',
      '2',
      'b3',
      '4',
      'b5',
      'b6',
      '6',
      '7',
    ])
  })

  it('tags modal characteristic tones accurately', () => {
    const lydian = getScaleData('G', 'lydian')
    const cSharp = [...lydian.byChroma.values()].find((t) => t.note === 'C#')
    expect(cSharp?.interval).toBe('#4')
    expect(cSharp?.isCharacteristic).toBe(true)

    const dorian = getScaleData('D', 'dorian')
    const bNatural = [...dorian.byChroma.values()].find((t) => t.note === 'B')
    expect(bNatural?.interval).toBe('6')
    expect(bNatural?.isCharacteristic).toBe(true)

    const blues = getScaleData('A', 'blues')
    const blueNote = [...blues.byChroma.values()].find(
      (t) => t.interval === 'b5',
    )
    expect(blueNote?.isCharacteristic).toBe(true)
  })

  it('never emits double-accidentals across all 14 keys x 14 scales', () => {
    for (const key of KEYS) {
      for (const scale of ACTIVE_SCALES) {
        const data = getScaleData(key, scale)
        expect(data.notes.length).toBeGreaterThanOrEqual(5)
        for (const note of data.notes) {
          expect(note).not.toContain('##')
          expect(note).not.toContain('bb')
        }
        // Every configured characteristic interval must exist in the scale
        for (const ci of SCALES[scale].characteristicIntervals) {
          expect(data.intervals).toContain(ci)
        }
      }
    }
  })

  it('formats chromatic fretboard pitches and intervals cleanly', () => {
    expect(noteAtFret('E', 0)).toBe('E')
    expect(noteAtFret('E', 1, true)).toBe('F')
    expect(noteAtFret('E', 6, true)).toBe('Bb')
    expect(noteAtFret('E', 6, false)).toBe('A#')
    expect(formatInterval('1P')).toBe('R')
    expect(formatInterval('4A')).toBe('#4')
    expect(formatInterval('6A')).toBe('b7')
  })
})
