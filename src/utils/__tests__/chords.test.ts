import Note from '@tonaljs/note'
import { describe, expect, it } from 'vitest'
import {
  BASIC_CHORDS,
  CHORD_QUALITIES,
  CHORD_ROOTS,
  computeChordFretWindow,
  getBasicChord,
  getChordFormulaChips,
  getChordVoicings,
  getStrumNotesLowToHigh,
  pickVoicingForNeckZone,
} from '../chords'

describe('full guitar chord voicing engine (12 keys x 23 qualities x neck positions)', () => {
  it('defines the 7 foundational major chords C through B with multiple climbing positions up the neck', () => {
    expect(BASIC_CHORDS.map((c) => c.id)).toEqual([
      'C',
      'D',
      'E',
      'F',
      'G',
      'A',
      'B',
    ])
    expect(getBasicChord('G').name).toBe('G Major')

    // C Major must walk all the way up the neck (Open -> Fret 3 A-shape -> Fret 5 G-shape -> Fret 8 E-shape -> Fret 10 D-shape -> Fret 12+)
    const cVoicings = getChordVoicings('C', 'major')
    expect(cVoicings.length).toBeGreaterThanOrEqual(5)
    expect(cVoicings[0].minFret).toBe(0)
    expect(cVoicings[cVoicings.length - 1].minFret).toBeGreaterThanOrEqual(10)
  })

  it('guarantees every single voicing across all 12 keys x 23 qualities is mathematically valid and ergonomically playable', () => {
    let totalVoicingsChecked = 0

    for (const root of CHORD_ROOTS) {
      for (const quality of CHORD_QUALITIES) {
        const voicings = getChordVoicings(root.id, quality.id)
        expect(
          voicings.length,
          `${root.id} ${quality.id} should have at least 2 voicings up the neck`,
        ).toBeGreaterThanOrEqual(2)

        const allowed = new Set(quality.allowedSemitones)

        for (const voicing of voicings) {
          totalVoicingsChecked++
          expect(voicing.strings.length).toBe(6)

          const semitonesPresent = new Set<number>()
          const frettedFrets: number[] = []

          for (let sIdx = 0; sIdx < 6; sIdx++) {
            const slot = voicing.strings[sIdx]
            expect(slot.displayStringIdx).toBe(sIdx)
            if (slot.kind === 'muted') continue

            // Note name must match exact MIDI pitch class
            const declaredChroma = Note.chroma(slot.note)
            expect(
              declaredChroma,
              `${voicing.id} s${sIdx} note ${slot.note} vs midi ${slot.midi}`,
            ).toBe(slot.midi % 12)

            // Semitone relative to chord root must be permitted by this chord quality
            const semi = (slot.midi - root.chroma + 120) % 12
            expect(
              allowed.has(semi),
              `${voicing.id} s${sIdx} produced unexpected semitone ${semi} (${slot.note})`,
            ).toBe(true)
            semitonesPresent.add(semi)

            if (slot.kind === 'fretted') {
              expect(slot.fret).toBeGreaterThanOrEqual(1)
              expect(slot.fret).toBeLessThanOrEqual(16)
              expect([1, 2, 3, 4]).toContain(slot.finger)
              frettedFrets.push(slot.fret)
            }
          }

          // Every required chord tone must be present in the voicing
          for (const req of quality.requiredSemitones) {
            expect(
              semitonesPresent.has(req),
              `${voicing.id} missing required semitone ${req}`,
            ).toBe(true)
          }

          // Playable hand span (<= 4 frets across fretted notes)
          if (frettedFrets.length > 0) {
            const span = Math.max(...frettedFrets) - Math.min(...frettedFrets)
            expect(
              span,
              `${voicing.id} span ${span} exceeds 4 frets`,
            ).toBeLessThanOrEqual(4)
          }
        }
      }
    }

    expect(totalVoicingsChecked).toBeGreaterThan(800)
  })

  it('produces authentic Cm7add9 (C, Eb, G, Bb, D) voicings across multiple neck positions', () => {
    const chips = getChordFormulaChips('C', 'm7add9')
    expect(chips.map((c) => `${c.note}:${c.interval}`)).toEqual([
      'C:R',
      'Eb:b3',
      'G:5',
      'Bb:b7',
      'D:9',
    ])

    const voicings = getChordVoicings('C', 'm7add9')
    expect(voicings.length).toBeGreaterThanOrEqual(3)
    expect(voicings[0].minFret).toBeLessThanOrEqual(3)
    expect(voicings[voicings.length - 1].minFret).toBeGreaterThanOrEqual(8)
  })

  it('tracks neck zones cleanly when moving from C to D to E in upper positions', () => {
    const cVoicings = getChordVoicings('C', 'major')
    const dVoicings = getChordVoicings('D', 'major')
    const eVoicings = getChordVoicings('E', 'major')

    const cLow = cVoicings[pickVoicingForNeckZone(cVoicings, 'low')]
    const dLow = dVoicings[pickVoicingForNeckZone(dVoicings, 'low')]
    const eLow = eVoicings[pickVoicingForNeckZone(eVoicings, 'low')]

    expect(cLow.minFret).toBeGreaterThanOrEqual(3)
    expect(dLow.minFret).toBeGreaterThanOrEqual(2)
    expect(eLow.minFret).toBeGreaterThanOrEqual(2)

    const cHigh = cVoicings[pickVoicingForNeckZone(cVoicings, 'high')]
    expect(cHigh.minFret).toBeGreaterThanOrEqual(10)

    // Zoomed window slides up cleanly for upper-neck chords
    const win = computeChordFretWindow(cHigh, false)
    expect(win.startFret).toBeGreaterThanOrEqual(7)
    expect(win.endFret).toBeGreaterThanOrEqual(cHigh.maxFret)
  })

  it('orders strum notes strictly from lowest (thickest) string to highest (thinnest) string and excludes muted strings', () => {
    const cVoicing = getBasicChord('C').voicings[0]
    const strum = getStrumNotesLowToHigh(cVoicing)
    expect(strum.length).toBe(5)
    expect(strum.map((n) => n.displayStringIdx)).toEqual([4, 3, 2, 1, 0])
    expect(strum.map((n) => n.note)).toEqual(['C', 'E', 'G', 'C', 'E'])

    for (let i = 1; i < strum.length; i++) {
      expect(strum[i].midi).toBeGreaterThan(strum[i - 1].midi)
    }
  })
})
