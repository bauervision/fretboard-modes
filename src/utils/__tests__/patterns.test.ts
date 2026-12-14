import { describe, expect, it } from 'vitest'
import { KEYS } from '../keys'
import { STANDARD_TUNING_MIDI, getScaleData } from '../music'
import { computePatternPositions, getPositionCount } from '../patterns'
import type { ScaleKey } from '../scales'

const ALL_SCALES: ScaleKey[] = [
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

describe('fretboard pattern engine', () => {
  it('renders C Major Pos 1 cleanly without fret-12 wraparound orphans', () => {
    const res = computePatternPositions({
      root: 'C',
      scale: 'major',
      frets: 20,
      offset: 0,
    })

    // Display order: [high e, B, G, D, A, low E]
    expect(res.fretsByDisplayString).toEqual([
      [10, 12, 13], // high e
      [10, 12, 13], // B
      [9, 10, 12], // G
      [9, 10, 12], // D
      [8, 10, 12], // A
      [8, 10, 12], // low E
    ])
  })

  it('renders D Major Pos 1 contiguously at frets 10-15 with no nut orphans', () => {
    const res = computePatternPositions({
      root: 'D',
      scale: 'major',
      frets: 20,
      offset: 0,
    })

    expect(res.fretsByDisplayString).toEqual([
      [12, 14, 15], // high e
      [12, 14, 15], // B
      [11, 12, 14], // G
      [11, 12, 14], // D
      [10, 12, 14], // A
      [10, 12, 14], // low E
    ])
  })

  it('tiles both octaves for G Major Pos 1 across 20 frets', () => {
    const res = computePatternPositions({
      root: 'G',
      scale: 'major',
      frets: 20,
      offset: 0,
    })

    expect(res.fretsByDisplayString).toEqual([
      [5, 7, 8, 17, 19, 20], // high e
      [5, 7, 8, 17, 19, 20], // B
      [4, 5, 7, 16, 17, 19], // G
      [4, 5, 7, 16, 17, 19], // D
      [3, 5, 7, 15, 17, 19], // A
      [3, 5, 7, 15, 17, 19], // low E
    ])
  })

  it('renders classic A Minor Pentatonic Box 1 and tiles Box 5 on both octaves', () => {
    const box1 = computePatternPositions({
      root: 'A',
      scale: 'minor_pentatonic',
      frets: 20,
      offset: 0,
    })
    expect(box1.positionCount).toBe(5)
    expect(box1.fretsByDisplayString).toEqual([
      [5, 8, 17, 20], // high e
      [5, 8, 17, 20], // B
      [5, 7, 17, 19], // G
      [5, 7, 17, 19], // D
      [5, 7, 17, 19], // A
      [5, 8, 17, 20], // low E
    ])

    // Box 5 previously missed the lower-neck 2-5 octave!
    const box5 = computePatternPositions({
      root: 'A',
      scale: 'minor_pentatonic',
      frets: 20,
      offset: 4,
    })
    expect(box5.fretsByDisplayString).toEqual([
      [3, 5, 15, 17], // high e
      [3, 5, 15, 17], // B
      [2, 5, 14, 17], // G
      [2, 5, 14, 17], // D
      [3, 5, 15, 17], // A
      [3, 5, 15, 17], // low E
    ])
  })

  it('renders classic G Major Pentatonic Box 1 with upper octave copy', () => {
    const res = computePatternPositions({
      root: 'G',
      scale: 'pentatonic',
      frets: 20,
      offset: 0,
    })
    expect(res.fretsByDisplayString).toEqual([
      [3, 5, 15, 17], // high e
      [3, 5, 15, 17], // B
      [2, 4, 14, 16], // G
      [2, 5, 14, 17], // D
      [2, 5, 14, 17], // A
      [3, 5, 15, 17], // low E
    ])
  })

  it('renders textbook A Blues Box 1 with blue notes on A (6) and G (8) strings', () => {
    const res = computePatternPositions({
      root: 'A',
      scale: 'blues',
      frets: 20,
      offset: 0,
    })
    expect(res.positionCount).toBe(5)
    expect(res.strategy).toBe('blues')
    expect(res.fretsByDisplayString).toEqual([
      [5, 8, 17, 20], // high e
      [5, 8, 17, 20], // B
      [5, 7, 8, 17, 19, 20], // G (+Eb blue note at 8/20)
      [5, 7, 17, 19], // D
      [5, 6, 7, 17, 18, 19], // A (+Eb blue note at 6/18)
      [5, 8, 17, 20], // low E
    ])
  })

  it('handles 6-note Whole Tone and 8-note Diminished without duplicate or skipped degrees', () => {
    const wt = computePatternPositions({
      root: 'C',
      scale: 'whole_tone',
      frets: 20,
      offset: 0,
    })
    expect(wt.positionCount).toBe(6)
    expect(wt.strategy).toBe('2nps')
    for (const stringFrets of wt.fretsByDisplayString) {
      expect(stringFrets.length % 2).toBe(0)
      expect(stringFrets.length).toBeGreaterThanOrEqual(2)
    }

    const dim = computePatternPositions({
      root: 'C',
      scale: 'diminished',
      frets: 20,
      offset: 0,
    })
    expect(dim.positionCount).toBe(8)
    expect(dim.strategy).toBe('3nps')
    expect(dim.fretsByDisplayString).toEqual([
      [7, 8, 10], // high e
      [7, 9, 10], // B
      [7, 8, 10], // G
      [7, 9, 10], // D
      [8, 9, 11], // A
      [8, 10, 11], // low E
    ])
  })

  it('guarantees every highlighted fret is an in-range scale tone across all 14 keys x 14 scales x all positions', () => {
    const displayOpenMidis = STANDARD_TUNING_MIDI.slice().reverse()

    for (const root of KEYS) {
      for (const scale of ALL_SCALES) {
        const data = getScaleData(root, scale)
        const scaleChromaSet = new Set(data.chromas)
        const posCount = getPositionCount(root, scale)

        for (let offset = 0; offset < posCount; offset++) {
          const res = computePatternPositions({
            root,
            scale,
            frets: 20,
            offset,
          })

          expect(res.fretsByDisplayString).toHaveLength(6)
          res.fretsByDisplayString.forEach((stringFrets, displayIdx) => {
            expect(stringFrets.length).toBeGreaterThan(0)
            for (const fret of stringFrets) {
              expect(fret).toBeGreaterThanOrEqual(0)
              expect(fret).toBeLessThanOrEqual(20)
              const c = (displayOpenMidis[displayIdx] + fret) % 12
              expect(scaleChromaSet.has(c)).toBe(true)
            }
          })
        }
      }
    }
  })
})
