import { describe, expect, it } from 'vitest'
import {
  getBeatsPerMeasure,
  getSongById,
  getSongsForCategory,
  RESOLVED_SONGS,
  SONG_CATEGORIES,
} from '../songs'
import { formatExerciseAsAsciiTab } from '../tab'
import { layoutExerciseMeasures } from '../tabLayout'

const VALID_FINGERS = new Set(['p', 'i', 'm', 'a'])

describe('public-domain fingerstyle songbook & pattern drills', () => {
  it('provides 20 Christmas classics, 5 Classical/Folk pieces, and 4 Fingerstyle drills with unique IDs', () => {
    expect(SONG_CATEGORIES).toHaveLength(3)
    expect(getSongsForCategory('christmas')).toHaveLength(20)
    expect(getSongsForCategory('classical')).toHaveLength(5)
    expect(getSongsForCategory('fingerstyle')).toHaveLength(4)
    expect(RESOLVED_SONGS).toHaveLength(29)

    const ids = new Set(RESOLVED_SONGS.map((s) => s.id))
    expect(ids.size).toBe(RESOLVED_SONGS.length)
  })

  it('resolves valid playable frets, MIDI pitches, fingers, and zero duplicate strings per step', () => {
    for (const song of RESOLVED_SONGS) {
      expect(song.kind).toBe('song')
      expect(song.polyphonic).toBe(true)
      expect(['acoustic', 'funk']).toContain(song.defaultTone)
      expect(song.steps.length).toBeGreaterThanOrEqual(12)
      expect(song.composer).toBeTruthy()
      expect(song.steps.some((s) => Boolean(s.chordLabel))).toBe(true)

      for (const step of song.steps) {
        expect(step.durationBeats).toBeGreaterThan(0)
        const usedStrings = new Set<number>()

        const allNotes = [
          {
            stringIdx: step.stringIdx,
            fret: step.fret,
            midi: step.midi,
            finger: step.finger,
          },
          ...(step.extraNotes ?? []),
        ]

        for (const note of allNotes) {
          expect(note.stringIdx).toBeGreaterThanOrEqual(0)
          expect(note.stringIdx).toBeLessThanOrEqual(5)
          expect(usedStrings.has(note.stringIdx)).toBe(false)
          usedStrings.add(note.stringIdx)

          expect(note.fret).toBeGreaterThanOrEqual(0)
          expect(note.fret).toBeLessThanOrEqual(15)
          expect(note.midi).toBeGreaterThanOrEqual(40)
          expect(note.midi).toBeLessThanOrEqual(84)
          expect(note.finger).toBeDefined()
          expect(VALID_FINGERS.has(note.finger!)).toBe(true)
        }
      }
    }
  })

  it('respects 3/4, 6/8, and 4/4 time signatures in engraved measure layout', () => {
    expect(getBeatsPerMeasure('3/4')).toBe(3)
    expect(getBeatsPerMeasure('6/8')).toBe(3)
    expect(getBeatsPerMeasure('4/4')).toBe(4)

    const silentNight = getSongById('song-silent-night')
    expect(silentNight).toBeDefined()
    const silentMeasures = layoutExerciseMeasures(silentNight!)
    expect(silentMeasures.length).toBe(16)

    const romanza = getSongById('song-spanish-romance')
    expect(romanza).toBeDefined()
    const romanzaMeasures = layoutExerciseMeasures(romanza!)
    expect(romanzaMeasures.length).toBe(8)
    // First bar of Romanza has 3 triplet beam groups
    expect(
      romanzaMeasures[0].beamGroups.filter((bg) => bg.isTriplet),
    ).toHaveLength(3)

    const carol = getSongById('song-carol-of-the-bells')
    expect(carol).toBeDefined()
    expect(layoutExerciseMeasures(carol!).length).toBe(32)

    const oHolyNight = getSongById('song-o-holy-night')
    expect(oHolyNight).toBeDefined()
    expect(layoutExerciseMeasures(oHolyNight!).length).toBe(24)

    const furElise = getSongById('song-fur-elise')
    expect(furElise).toBeDefined()
    expect(layoutExerciseMeasures(furElise!).length).toBe(16)
  })

  it('formats polyphonic chord-melody pinches and chord headers into valid 6-string ASCII TAB', () => {
    const carol = getSongById('song-carol-of-the-bells')
    expect(carol).toBeDefined()
    const ascii = formatExerciseAsAsciiTab(carol!)
    const lines = ascii.split('\n')
    // Header + Chord line + 6 string lines = 8 lines
    expect(lines).toHaveLength(8)
    expect(lines[0]).toContain('Carol of the Bells')
    expect(lines[0]).toContain('3/4')
    expect(lines[1]).toContain('Em')
    expect(lines[1]).toContain('Cmaj7')
    expect(lines[1]).toContain('B7')
    // First column stacks high e (fret 3) and low E (fret 0) on the same beat
    expect(lines[2].startsWith('e|-3')).toBe(true)
    expect(lines[7].startsWith('E|-0')).toBe(true)
  })
})
