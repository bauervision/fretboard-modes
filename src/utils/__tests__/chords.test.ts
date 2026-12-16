import Note from '@tonaljs/note'
import { describe, expect, it } from 'vitest'
import { BASIC_CHORDS, getBasicChord, getStrumNotesLowToHigh } from '../chords'

describe('basic chords data model (C, D, E, F, G, A, B)', () => {
  it('defines the 7 foundational major chords in exact order C through B', () => {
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
  })

  it('guarantees every fretted and open string MIDI pitch matches its declared note and major triad formula', () => {
    for (const chord of BASIC_CHORDS) {
      const triadChromas = new Set(
        chord.formulaNotes.map((n) => Note.chroma(n)),
      )
      expect(triadChromas.size).toBe(3)

      for (const voicing of chord.voicings) {
        expect(voicing.strings.length).toBe(6)

        const rolesPresent = new Set<string>()

        for (let sIdx = 0; sIdx < voicing.strings.length; sIdx++) {
          const slot = voicing.strings[sIdx]
          expect(slot.displayStringIdx).toBe(sIdx)

          if (slot.kind === 'muted') continue

          const declaredChroma = Note.chroma(slot.note)
          expect(declaredChroma).toBe(slot.midi % 12)
          expect(triadChromas.has(declaredChroma)).toBe(true)
          rolesPresent.add(slot.role)

          if (slot.kind === 'fretted') {
            expect(slot.fret).toBeGreaterThanOrEqual(1)
            expect(slot.fret).toBeLessThanOrEqual(7)
            expect([1, 2, 3, 4]).toContain(slot.finger)
          }
        }

        // Every voicing must sound all 3 tones of the major triad (root, 3rd, 5th)
        expect(rolesPresent.has('root')).toBe(true)
        expect(rolesPresent.has('third')).toBe(true)
        expect(rolesPresent.has('fifth')).toBe(true)
      }
    }
  })

  it('orders strum notes strictly from lowest (thickest) string to highest (thinnest) string and excludes muted strings', () => {
    const cVoicing = getBasicChord('C').voicings[0]
    const strum = getStrumNotesLowToHigh(cVoicing)
    // C major open has 5 played strings (A, D, G, B, e — skipping low E)
    expect(strum.length).toBe(5)
    expect(strum.map((n) => n.displayStringIdx)).toEqual([4, 3, 2, 1, 0])
    expect(strum.map((n) => n.note)).toEqual(['C', 'E', 'G', 'C', 'E'])

    for (let i = 1; i < strum.length; i++) {
      expect(strum[i].midi).toBeGreaterThan(strum[i - 1].midi)
    }
  })
})
