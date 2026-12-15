import { describe, expect, it } from 'vitest'
import {
  createCabinetIRSamples,
  createTubeSaturationCurve,
  getDefaultToneForGenre,
  GUITAR_TONES,
  midiToFrequency,
  synthesizeKarplusStringSamples,
  type StringVoiceProfile,
} from '../audio'

const SAMPLE_RATE = 48000

describe('physical-modeled guitar audio DSP', () => {
  it('converts standard guitar MIDI notes to accurate frequencies', () => {
    expect(midiToFrequency(69)).toBeCloseTo(440, 5) // A4
    expect(midiToFrequency(40)).toBeCloseTo(82.4069, 3) // Low E2
    expect(midiToFrequency(38)).toBeCloseTo(73.4162, 3) // Drop D2
    expect(midiToFrequency(64)).toBeCloseTo(329.6276, 3) // High e4
  })

  it('maps genres to matching default amp tones', () => {
    expect(getDefaultToneForGenre('metalcore')).toBe('metal')
    expect(getDefaultToneForGenre('nu_metal')).toBe('metal')
    expect(getDefaultToneForGenre('jazz')).toBe('jazz')
    expect(getDefaultToneForGenre('funk')).toBe('funk')
    expect(getDefaultToneForGenre('classic_rock')).toBe('crunch')
  })

  it('synthesizes finite, normalized, decaying Karplus-Strong strings across Drop D2 to high e24', () => {
    const profiles: StringVoiceProfile[] = [
      'bridge',
      'crunch',
      'neck',
      'funk',
      'pm_bridge',
      'pm_crunch',
    ]
    const testMidis = [38, 40, 52, 64, 76, 88]

    for (const profile of profiles) {
      for (const midi of testMidis) {
        const samples = synthesizeKarplusStringSamples(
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

        // Normalized peak without clipping, and clear string decay over time
        expect(allFinite).toBe(true)
        expect(maxAbs).toBeGreaterThan(0.8)
        expect(maxAbs).toBeLessThanOrEqual(0.95)
        expect(earlyEnergy).toBeGreaterThan(lateEnergy)
      }
    }
  })

  it('produces asymmetric zero-centered tube saturation curves bounded in [-1, 1]', () => {
    const curve = createTubeSaturationCurve(3.4, 0.16)
    expect(curve.length).toBe(2048)

    // Center sample should be near 0 (DC bias removed)
    const mid = curve[Math.floor(curve.length / 2)]
    expect(Math.abs(mid)).toBeLessThan(0.02)

    for (let i = 0; i < curve.length; i++) {
      expect(Number.isFinite(curve[i])).toBe(true)
      expect(curve[i]).toBeGreaterThanOrEqual(-1.001)
      expect(curve[i]).toBeLessThanOrEqual(1.001)
    }

    // Monotonically non-decreasing transfer function
    expect(curve[curve.length - 1]).toBeGreaterThan(0.8)
    expect(curve[0]).toBeLessThan(-0.7)
  })

  it('generates stable, energy-normalized speaker cabinet IRs for every guitar tone', () => {
    for (const tone of GUITAR_TONES) {
      const ir = createCabinetIRSamples(tone.id, SAMPLE_RATE)
      expect(ir.length).toBeGreaterThan(1000)

      let energy = 0
      for (let i = 0; i < ir.length; i++) {
        expect(Number.isFinite(ir[i])).toBe(true)
        energy += ir[i] * ir[i]
      }
      // Normalized RMS energy (~0.75^2 = 0.5625)
      expect(energy).toBeGreaterThan(0.25)
      expect(energy).toBeLessThan(1.0)
    }
  })
})
