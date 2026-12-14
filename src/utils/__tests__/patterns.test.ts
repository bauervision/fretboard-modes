import { describe, expect, it } from 'vitest'
import { KEYS } from '../keys'
import { getScaleData, getTuningDef, type TuningId } from '../music'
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

const ALL_TUNINGS: TuningId[] = ['standard', 'drop_d']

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

  it('adapts 3NPS, 2NPS, and Blues patterns accurately for Drop D tuning (+2 frets on low D)', () => {
    // E Aeolian Pos 1 in Drop D: tiles both 0..5 and 12..17
    const eMinorDropD = computePatternPositions({
      root: 'E',
      scale: 'aeolian',
      frets: 20,
      offset: 0,
      tuning: 'drop_d',
    })
    expect(eMinorDropD.fretsByDisplayString).toEqual([
      [2, 3, 5, 14, 15, 17], // high e
      [1, 3, 5, 13, 15, 17], // B
      [0, 2, 4, 12, 14, 16], // G
      [0, 2, 4, 12, 14, 16], // D
      [0, 2, 3, 12, 14, 15], // A
      [2, 4, 5, 14, 16, 17], // low D (+2 vs standard!)
    ])

    // D Aeolian Pos 1 in Drop D: shifts up cleanly to frets 10..15 with zero negative frets
    const dMinorDropD = computePatternPositions({
      root: 'D',
      scale: 'aeolian',
      frets: 20,
      offset: 0,
      tuning: 'drop_d',
    })
    expect(dMinorDropD.fretsByDisplayString).toEqual([
      [12, 13, 15], // high e
      [11, 13, 15], // B
      [10, 12, 14], // G
      [10, 12, 14], // D
      [10, 12, 13], // A
      [12, 14, 15], // low D
    ])

    // A Blues Box 1 in Drop D: low D shifts [5,8] -> [7,10], upper 5 strings stay [5..8]
    const aBluesDropD = computePatternPositions({
      root: 'A',
      scale: 'blues',
      frets: 20,
      offset: 0,
      tuning: 'drop_d',
    })
    expect(aBluesDropD.fretsByDisplayString).toEqual([
      [5, 8], // high e
      [5, 8], // B
      [5, 7, 8], // G
      [5, 7], // D
      [5, 6, 7], // A
      [7, 10], // low D
    ])
  })

  it('guarantees every highlighted fret is an in-range scale tone across all 14 keys x 14 scales x both tunings x all positions', () => {
    for (const tuning of ALL_TUNINGS) {
      const displayOpenMidis = getTuningDef(tuning)
        .midiLowToHigh.slice()
        .reverse()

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
              tuning,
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
    }
  })
})
