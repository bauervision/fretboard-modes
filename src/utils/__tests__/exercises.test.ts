import { describe, expect, it } from 'vitest'
import { generateProceduralDrills, resolveCuratedLick } from '../exercises'
import { GENRE_PRESETS } from '../genres'
import { KEYS } from '../keys'
import { CURATED_LICKS, getFeaturedLickForGenre } from '../licks'
import { getScaleData, getTuningDef, type TuningId } from '../music'

const ALL_TUNINGS: TuningId[] = ['standard', 'drop_d']

describe('curated genre licks and procedural mode drills', () => {
  it('provides at least 2 curated licks for every one of the 7 genres', () => {
    expect(CURATED_LICKS.length).toBeGreaterThanOrEqual(14)
    for (const genre of GENRE_PRESETS) {
      const forGenre = CURATED_LICKS.filter((l) => l.genre === genre.id)
      expect(forGenre.length).toBeGreaterThanOrEqual(2)
      expect(getFeaturedLickForGenre(genre.id).genre).toBe(genre.id)
    }
  })

  it('resolves Metalcore E Aeolian (Drop D) and Jazz F# Dorian (Std) with musical accuracy', () => {
    const metalcore = resolveCuratedLick(getFeaturedLickForGenre('metalcore'), {
      root: 'E',
      tuning: 'drop_d',
      frets: 20,
    })
    expect(metalcore.steps.length).toBeGreaterThan(15)
    expect(metalcore.steps.some((s) => s.technique === 'palm_mute')).toBe(true)
    const bendStep = metalcore.steps.find((s) => s.technique === 'bend_full')
    expect(bendStep).toBeDefined()
    expect(bendStep!.fret).toBeGreaterThanOrEqual(12)
    expect(metalcore.steps[metalcore.steps.length - 1].isRoot).toBe(true)

    const jazz = resolveCuratedLick(getFeaturedLickForGenre('jazz'), {
      root: 'F#',
      tuning: 'standard',
      frets: 20,
    })
    expect(jazz.feel).toBe('swing')
    expect(
      jazz.steps.some((s) => s.isCharacteristic && s.interval === '6'),
    ).toBe(true)
    expect(jazz.steps[jazz.steps.length - 1].isRoot).toBe(true)
  })

  it('transposes all 14 curated licks cleanly across all 14 keys and both Standard & Drop D', () => {
    for (const lick of CURATED_LICKS) {
      for (const tuning of ALL_TUNINGS) {
        const openMidis = getTuningDef(tuning).midiLowToHigh.slice().reverse()

        for (const key of KEYS) {
          const scaleData = getScaleData(key, lick.scale)
          const scaleChromaSet = new Set(scaleData.chromas)

          const resolved = resolveCuratedLick(lick, {
            root: key,
            tuning,
            frets: 20,
          })

          expect(resolved.steps).toHaveLength(lick.steps.length)
          for (const step of resolved.steps) {
            expect(step.stringIdx).toBeGreaterThanOrEqual(0)
            expect(step.stringIdx).toBeLessThanOrEqual(5)
            expect(step.fret).toBeGreaterThanOrEqual(0)
            expect(step.fret).toBeLessThanOrEqual(20)
            expect(step.midi).toBe(openMidis[step.stringIdx] + step.fret)
            expect(scaleChromaSet.has(step.midi % 12)).toBe(true)
          }
        }
      }
    }
  })

  it('generates 5 valid procedural mode drills for Standard and Drop D tunings', () => {
    for (const tuning of ALL_TUNINGS) {
      const openMidis = getTuningDef(tuning).midiLowToHigh.slice().reverse()
      const drills = generateProceduralDrills({
        root: 'G',
        scale: 'lydian',
        tuning,
        frets: 20,
        offset: 0,
      })

      expect(drills).toHaveLength(5)
      const scaleChromas = new Set(getScaleData('G', 'lydian').chromas)

      for (const drill of drills) {
        expect(drill.kind).toBe('drill')
        expect(drill.steps.length).toBeGreaterThanOrEqual(6)
        for (const step of drill.steps) {
          expect(step.fret).toBeGreaterThanOrEqual(0)
          expect(step.fret).toBeLessThanOrEqual(20)
          expect(step.midi).toBe(openMidis[step.stringIdx] + step.fret)
          expect(scaleChromas.has(step.midi % 12)).toBe(true)
        }
      }
    }
  })
})
