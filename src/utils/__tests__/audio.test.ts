import { describe, expect, it } from 'vitest'
import {
  createCabinetIRSamples,
  createTubeSaturationCurve,
  getDefaultToneForGenre,
  getDefaultToneForTechnique,
  GUITAR_TONES,
  midiToFrequency,
  synthesizeGuitarStringSamples,
  type StringVoiceProfile,
} from '../audio'

const SAMPLE_RATE = 48000

describe('studio electric guitar audio DSP', () => {
  it('converts standard guitar MIDI notes to accurate frequencies', () => {
    expect(midiToFrequency(69)).toBeCloseTo(440, 5) // A4
    expect(midiToFrequency(40)).toBeCloseTo(82.4069, 3) // Low E2
    expect(midiToFrequency(38)).toBeCloseTo(73.4162, 3) // Drop D2
    expect(midiToFrequency(64)).toBeCloseTo(329.6276, 3) // High e4
  })

  it('maps genres and techniques to matching default studio amp tones', () => {
    expect(getDefaultToneForGenre('metalcore')).toBe('metal')
    expect(getDefaultToneForGenre('nu_metal')).toBe('metal')
    expect(getDefaultToneForGenre('rock_80s')).toBe('lead')
    expect(getDefaultToneForGenre('jazz')).toBe('jazz')
    expect(getDefaultToneForGenre('funk')).toBe('funk')
    expect(getDefaultToneForGenre('classic_rock')).toBe('crunch')

    expect(getDefaultToneForTechnique('sweep_picking')).toBe('lead')
    expect(getDefaultToneForTechnique('legato')).toBe('lead')
    expect(getDefaultToneForTechnique('arpeggios')).toBe('lead')
    expect(getDefaultToneForTechnique('picking_speed')).toBe('metal')
  })

  it('synthesizes finite, normalized, decaying hybrid guitar DI strings across Drop D2 to high e24', () => {
    const profiles: StringVoiceProfile[] = [
      'bridge',
      'lead',
      'crunch',
      'neck',
      'funk',
      'acoustic',
      'pm_bridge',
      'pm_crunch',
    ]
    const testMidis = [38, 40, 52, 64, 76, 88]

    for (const profile of profiles) {
      for (const midi of testMidis) {
        const samples = synthesizeGuitarStringSamples(
          midi,
          SAMPLE_RATE,
          profile,
        )
        expect(samples.length).toBeGreaterThan(1000)

        let maxAbs = 0
        let earlyEnergy = 0
        let lateEnergy = 0
        let allFinite = true
        const earlyEnd = Math.min(samples.length, Math.floor(SAMPLE_RATE * 0.1))
        const lateStart = Math.floor(samples.length * 0.8)

        for (let i = 0; i < samples.length; i++) {
          const v = samples[i]
          if (!Number.isFinite(v)) allFinite = false
          const abs = Math.abs(v)
          if (abs > maxAbs) maxAbs = abs
          if (i < earlyEnd) earlyEnergy += v * v
          if (i >= lateStart) lateEnergy += v * v
        }

        expect(allFinite).toBe(true)
        expect(maxAbs).toBeGreaterThan(0.8)
        expect(maxAbs).toBeLessThanOrEqual(0.95)
        expect(earlyEnergy).toBeGreaterThan(lateEnergy)
      }
    }
  })

  it('produces asymmetric zero-centered tube saturation curves bounded in [-1, 1]', () => {
    const curve = createTubeSaturationCurve(2.4, 0.14)
    expect(curve.length).toBe(2048)

    const mid = curve[Math.floor(curve.length / 2)]
    expect(Math.abs(mid)).toBeLessThan(0.02)

    for (let i = 0; i < curve.length; i++) {
      expect(Number.isFinite(curve[i])).toBe(true)
      expect(curve[i]).toBeGreaterThanOrEqual(-1.001)
      expect(curve[i]).toBeLessThanOrEqual(1.001)
    }

    expect(curve[curve.length - 1]).toBeGreaterThan(0.85)
    expect(curve[0]).toBeLessThan(-0.75)
  })

  it('generates distinct, normalized stereo dual-mic cabinet IRs (SM57 & R121) for all 6 tones', () => {
    expect(GUITAR_TONES).toHaveLength(6)
    for (const tone of GUITAR_TONES) {
      const sm57 = createCabinetIRSamples(tone.id, SAMPLE_RATE, 'sm57')
      const r121 = createCabinetIRSamples(tone.id, SAMPLE_RATE, 'r121')
      expect(sm57.length).toBe(r121.length)
      expect(sm57.length).toBeGreaterThan(1000)

      let energyL = 0
      let energyR = 0
      let diffSum = 0
      let allFinite = true
      for (let i = 0; i < sm57.length; i++) {
        if (!Number.isFinite(sm57[i]) || !Number.isFinite(r121[i])) {
          allFinite = false
        }
        energyL += sm57[i] * sm57[i]
        energyR += r121[i] * r121[i]
        diffSum += Math.abs(sm57[i] - r121[i])
      }
      expect(allFinite).toBe(true)
      expect(energyL).toBeGreaterThan(0.25)
      expect(energyL).toBeLessThan(1.0)
      expect(energyR).toBeGreaterThan(0.25)
      expect(energyR).toBeLessThan(1.0)
      expect(diffSum).toBeGreaterThan(0.5)
    }
  })
})
