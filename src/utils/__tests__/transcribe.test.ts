// src/utils/__tests__/transcribe.test.ts

import { describe, expect, it } from 'vitest'
import {
  applyAdaptiveLeveling,
  BASIC_PITCH_SAMPLE_RATE,
  estimateBpmAndDownbeat,
  estimateChordsAndKey,
  extractWaveformPeaks,
  synthesizeAcousticDemoTrack,
} from '../transcribe/audioAnalysis'
import {
  getCandidateStringsForMidi,
  solveGuitarTranscription,
} from '../transcribe/fingeringSolver'
import {
  DEFAULT_TRANSCRIPTION_SETTINGS,
  type RawNoteEvent,
} from '../transcribe/types'

describe('Audio-to-Tab analysis & chord estimation', () => {
  it('boosts quiet passages via adaptive leveling while capping peaks safely', () => {
    const sr = BASIC_PITCH_SAMPLE_RATE
    const samples = new Float32Array(sr * 2)
    // First second: quiet 220Hz sine (0.04 amp); second second: loud 220Hz sine (0.75 amp)
    for (let i = 0; i < sr; i++) {
      samples[i] = 0.04 * Math.sin((2 * Math.PI * 220 * i) / sr)
    }
    for (let i = sr; i < sr * 2; i++) {
      samples[i] = 0.75 * Math.sin((2 * Math.PI * 220 * i) / sr)
    }

    const leveled = applyAdaptiveLeveling(samples, sr)
    let quietPeak = 0
    let maxPeak = 0
    for (let i = Math.floor(sr * 0.2); i < Math.floor(sr * 0.8); i++) {
      quietPeak = Math.max(quietPeak, Math.abs(leveled[i]))
    }
    for (let i = 0; i < leveled.length; i++) {
      maxPeak = Math.max(maxPeak, Math.abs(leveled[i]))
    }

    expect(quietPeak).toBeGreaterThan(0.08)
    expect(maxPeak).toBeLessThanOrEqual(1.0)
  })

  it('extracts normalized waveform peaks and estimates tempo & Am-F-C-G chords on the acoustic demo', () => {
    const demo = synthesizeAcousticDemoTrack(BASIC_PITCH_SAMPLE_RATE)
    const peaks = extractWaveformPeaks(demo.samples, 120)
    expect(peaks).toHaveLength(120)
    expect(Math.max(...peaks)).toBeCloseTo(1, 3)

    const tempo = estimateBpmAndDownbeat(demo.samples, demo.sampleRate)
    expect(tempo.bpm).toBeGreaterThanOrEqual(70)
    expect(tempo.bpm).toBeLessThanOrEqual(160)

    const harmonic = estimateChordsAndKey(
      demo.samples,
      demo.sampleRate,
      demo.bpm,
      0,
    )
    const chordLabels = harmonic.chords.map((c) => c.label)
    expect(chordLabels).toContain('Am')
    expect(chordLabels).toContain('F')
    expect(chordLabels).toContain('C')
    expect(chordLabels).toContain('G')
    // Relative A minor / C major key family
    expect(['A', 'C']).toContain(harmonic.keyRoot)
  })
})

describe('Viterbi guitar fingering & neck-position solver', () => {
  const sampleRiff: RawNoteEvent[] = [
    // Simultaneous fingerstyle pinch on beat 0: A2 (45) + E4 (64)
    { id: 'n1', startTimeSec: 0.0, durationSec: 0.5, midi: 45, amplitude: 0.7 },
    {
      id: 'n2',
      startTimeSec: 0.01,
      durationSec: 0.5,
      midi: 64,
      amplitude: 0.8,
    },
    // Ascending A minor arpeggio/melody notes
    {
      id: 'n3',
      startTimeSec: 0.5,
      durationSec: 0.4,
      midi: 57,
      amplitude: 0.75,
    }, // A3
    {
      id: 'n4',
      startTimeSec: 1.0,
      durationSec: 0.4,
      midi: 60,
      amplitude: 0.75,
    }, // C4
    {
      id: 'n5',
      startTimeSec: 1.5,
      durationSec: 0.4,
      midi: 62,
      amplitude: 0.75,
      pitchBends: [0, 0.8, 1.9, 1.8],
    }, // D4 full bend
    {
      id: 'n6',
      startTimeSec: 2.0,
      durationSec: 0.4,
      midi: 64,
      amplitude: 0.75,
    }, // E4
  ]

  it('assigns distinct strings for polyphonic pinches and detects pitch bends', () => {
    const solved = solveGuitarTranscription({
      title: 'Test Riff',
      notes: sampleRiff,
      chords: [],
      settings: {
        ...DEFAULT_TRANSCRIPTION_SETTINGS,
        bpm: 120,
        targetPosition: 0,
      },
      overrides: {},
    })

    expect(solved.exercise.steps.length).toBe(5)
    // First step is polyphonic pinch (E4 + A2) on two distinct strings
    const first = solved.exercise.steps[0]
    expect(first.extraNotes).toHaveLength(1)
    expect(first.stringIdx).not.toBe(first.extraNotes?.[0].stringIdx)

    // Note n5 has a 1.9-semitone bend -> bend_full
    const bendStep = solved.exercise.steps.find((s) => s.midi === 62)
    expect(bendStep?.technique).toBe('bend_full')
  })

  it('shifts the exact same MIDI pitches smoothly up the neck when changing targetPosition', () => {
    const lowPos = solveGuitarTranscription({
      title: 'Low Pos',
      notes: sampleRiff,
      chords: [],
      settings: {
        ...DEFAULT_TRANSCRIPTION_SETTINGS,
        bpm: 120,
        targetPosition: 0,
        preferOpenStrings: true,
      },
      overrides: {},
    })

    const midPos = solveGuitarTranscription({
      title: 'Pos 3',
      notes: sampleRiff,
      chords: [],
      settings: {
        ...DEFAULT_TRANSCRIPTION_SETTINGS,
        bpm: 120,
        targetPosition: 2, // Frets 5-9
        preferOpenStrings: false,
      },
      overrides: {},
    })

    expect(midPos.averageFret).toBeGreaterThan(lowPos.averageFret + 2)
    // Exact same pitches preserved!
    expect(midPos.exercise.steps.map((s) => s.midi)).toEqual(
      lowPos.exercise.steps.map((s) => s.midi),
    )
  })

  it('respects capo fret floor, per-note string overrides, and ghost-note muting', () => {
    const withCapo = solveGuitarTranscription({
      title: 'Capo 3',
      notes: sampleRiff.filter((n) => n.midi >= 52),
      chords: [],
      settings: {
        ...DEFAULT_TRANSCRIPTION_SETTINGS,
        bpm: 120,
        capo: 3,
      },
      overrides: {},
    })
    for (const step of withCapo.exercise.steps) {
      expect(step.fret).toBeGreaterThanOrEqual(3)
    }

    // Force E4 (midi 64) onto the G string (displayStringIdx = 2, fret 9)
    const e4Opts = getCandidateStringsForMidi(64, 'standard', 0)
    expect(e4Opts.some((o) => o.stringIdx === 2 && o.fret === 9)).toBe(true)

    const withOverrides = solveGuitarTranscription({
      title: 'Overridden',
      notes: sampleRiff,
      chords: [],
      settings: { ...DEFAULT_TRANSCRIPTION_SETTINGS, bpm: 120 },
      overrides: {
        n6: { stringIdx: 2 },
        n3: { muted: true },
      },
    })

    expect(withOverrides.mutedCount).toBe(1)
    const lastStep =
      withOverrides.exercise.steps[withOverrides.exercise.steps.length - 1]
    expect(lastStep.midi).toBe(64)
    expect(lastStep.stringIdx).toBe(2)
    expect(lastStep.fret).toBe(9)
  })
})
