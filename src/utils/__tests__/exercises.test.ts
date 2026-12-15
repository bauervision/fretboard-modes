import { describe, expect, it } from 'vitest'
import {
  generateProceduralDrills,
  resolveCuratedLick,
  TECHNIQUE_CATEGORIES,
} from '../exercises'
import { GENRE_PRESETS } from '../genres'
import { KEYS } from '../keys'
import {
  CURATED_LICKS,
  getFeaturedLickForGenre,
  getLicksForGenre,
} from '../licks'
import { getScaleData, getTuningDef, type TuningId } from '../music'

const ALL_TUNINGS: TuningId[] = ['standard', 'drop_d']

describe('curated genre licks and procedural technique drills', () => {
  it('provides 5 curated licks for every one of the 7 genres (35 total)', () => {
    expect(CURATED_LICKS).toHaveLength(35)
    for (const genre of GENRE_PRESETS) {
      const forGenre = getLicksForGenre(genre.id)
      expect(forGenre).toHaveLength(5)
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

  it('transposes all 35 curated licks cleanly across all 14 keys and both Standard & Drop D', () => {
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

  it('generates 20 valid procedural technique drills across all 6 categories for Standard and Drop D', () => {
    for (const tuning of ALL_TUNINGS) {
      const openMidis = getTuningDef(tuning).midiLowToHigh.slice().reverse()
      const drills = generateProceduralDrills({
        root: 'G',
        scale: 'lydian',
        tuning,
        frets: 20,
        offset: 0,
      })

      expect(drills).toHaveLength(20)

      // Every technique category is populated
      for (const category of TECHNIQUE_CATEGORIES) {
        const inCategory = drills.filter(
          (d) => d.techniqueCategory === category.id,
        )
        expect(inCategory.length).toBeGreaterThanOrEqual(2)
      }

      const scaleChromas = new Set(getScaleData('G', 'lydian').chromas)

      for (const drill of drills) {
        expect(drill.kind).toBe('drill')
        expect(drill.techniqueCategory).toBeDefined()
        expect(drill.steps.length).toBeGreaterThanOrEqual(6)
        for (const step of drill.steps) {
          expect(step.stringIdx).toBeGreaterThanOrEqual(0)
          expect(step.stringIdx).toBeLessThanOrEqual(5)
          expect(step.fret).toBeGreaterThanOrEqual(0)
          expect(step.fret).toBeLessThanOrEqual(20)
          expect(step.midi).toBe(openMidis[step.stringIdx] + step.fret)
          expect(scaleChromas.has(step.midi % 12)).toBe(true)
        }
      }

      // Sweep picking drills include both sweep_down and sweep_up strokes
      const sweepDrills = drills.filter(
        (d) => d.techniqueCategory === 'sweep_picking',
      )
      expect(sweepDrills).toHaveLength(3)
      for (const sweep of sweepDrills) {
        expect(sweep.steps.some((s) => s.pickStroke === 'sweep_down')).toBe(
          true,
        )
        expect(sweep.steps.some((s) => s.pickStroke === 'sweep_up')).toBe(true)
      }

      // Fast ascending arpeggio climbs strictly upward across the neck
      const fastArp = drills.find((d) => d.id === 'drill-arp-fast-ascending')
      expect(fastArp).toBeDefined()
      expect(fastArp!.steps.length).toBeGreaterThanOrEqual(9)
      for (let i = 1; i < fastArp!.steps.length; i++) {
        expect(fastArp!.steps[i].midi).toBeGreaterThan(
          fastArp!.steps[i - 1].midi,
        )
      }

      // Legato drills use hammer-ons and pull-offs
      const legatoDrills = drills.filter(
        (d) => d.techniqueCategory === 'legato',
      )
      expect(legatoDrills).toHaveLength(4)
      for (const leg of legatoDrills) {
        expect(
          leg.steps.some(
            (s) => s.technique === 'hammer' || s.technique === 'pull',
          ),
        ).toBe(true)
      }
    }
  })

  it('generates valid in-scale technique drills for pentatonic, blues, and locrian scales', () => {
    const cases = [
      { root: 'A', scale: 'minor_pentatonic' },
      { root: 'E', scale: 'blues' },
      { root: 'B', scale: 'locrian' },
    ] as const
    for (const { root, scale } of cases) {
      const scaleChromas = new Set(getScaleData(root, scale).chromas)
      for (const tuning of ALL_TUNINGS) {
        const openMidis = getTuningDef(tuning).midiLowToHigh.slice().reverse()
        const drills = generateProceduralDrills({
          root,
          scale,
          tuning,
          frets: 20,
          offset: 0,
        })
        expect(drills.length).toBeGreaterThanOrEqual(16)
        for (const drill of drills) {
          for (const step of drill.steps) {
            expect(step.fret).toBeGreaterThanOrEqual(0)
            expect(step.fret).toBeLessThanOrEqual(20)
            expect(step.midi).toBe(openMidis[step.stringIdx] + step.fret)
            expect(scaleChromas.has(step.midi % 12)).toBe(true)
          }
        }
      }
    }
  })
})
