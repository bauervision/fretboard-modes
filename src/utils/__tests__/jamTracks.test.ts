import { describe, expect, it } from 'vitest'
import { GENRE_PRESETS } from '../genres'
import {
  getJamSong,
  getSectionBarPattern,
  JAM_SONGS,
  resolveBassPitchForDegree,
  VirtualDrummerEngine,
} from '../jamTracks'

describe('virtual drummer jam tracks', () => {
  it('defines a complete multi-section song arrangement for every genre preset', () => {
    expect(JAM_SONGS).toHaveLength(GENRE_PRESETS.length)

    for (const preset of GENRE_PRESETS) {
      const song = getJamSong(preset.id)
      expect(song.genreId).toBe(preset.id)
      expect(song.defaultBpm).toBeGreaterThanOrEqual(song.minBpm)
      expect(song.defaultBpm).toBeLessThanOrEqual(song.maxBpm)
      expect(song.sections.length).toBeGreaterThanOrEqual(5)
      expect(song.sections[0]?.role).toBe('intro')
      expect(song.sections[0]?.buildBars?.length).toBeGreaterThanOrEqual(3)
      expect(song.sections[song.sections.length - 1]?.role).toBe('outro')

      for (const sec of song.sections) {
        expect(sec.bars).toBeGreaterThanOrEqual(4)
        expect(sec.chordDegrees.length).toBeGreaterThanOrEqual(1)
        const cleanBass = sec.bassPattern.replace(/\s+/g, '')
        expect(cleanBass.length).toBe(song.stepsPerBar)

        const grids = [
          sec.grooveA,
          sec.transitionFill,
          ...(sec.grooveB ? [sec.grooveB] : []),
          ...(sec.midFill ? [sec.midFill] : []),
          ...(sec.buildBars ?? []),
        ]

        for (const grid of grids) {
          expect(grid.length).toBe(song.stepsPerBar)
          for (const step of grid) {
            for (const hit of step) {
              expect(hit.velocity).toBeGreaterThan(0)
              expect(hit.velocity).toBeLessThanOrEqual(1)
            }
          }
        }
      }
    }
  })

  it('defaults Metalcore to 130 BPM with Intro, Verse, Pre-Chorus, Chorus, Breakdown, Solo & Outro', () => {
    const mc = getJamSong('metalcore')
    expect(mc.defaultBpm).toBe(130)
    expect(mc.sections.map((s) => s.role)).toEqual([
      'intro',
      'verse',
      'prechorus',
      'chorus',
      'breakdown',
      'solo',
      'outro',
    ])
  })

  it('selects slow-building intro bars, A/B alternation, mid-fills, and transition fills properly', () => {
    const mc = getJamSong('metalcore')
    const intro = mc.sections[0]
    const verse = mc.sections[1]

    expect(getSectionBarPattern(intro, 0, false)).toBe(intro.buildBars?.[0])
    expect(getSectionBarPattern(intro, 2, false)).toBe(intro.buildBars?.[2])
    expect(getSectionBarPattern(intro, 3, true)).toBe(intro.transitionFill)

    expect(getSectionBarPattern(verse, 0, false)).toBe(verse.grooveA)
    expect(getSectionBarPattern(verse, 1, false)).toBe(verse.grooveB)
    expect(getSectionBarPattern(verse, 3, false)).toBe(verse.midFill)
    expect(getSectionBarPattern(verse, 7, true)).toBe(verse.transitionFill)
  })

  it('resolves key- and scale-locked bass pitches cleanly across modes and tunings', () => {
    const eRoot = resolveBassPitchForDegree('E', 'aeolian', 'drop_d', 0)
    expect(eRoot.noteName).toBe('E')
    expect(eRoot.intervalLabel).toBe('R')
    expect(eRoot.midi).toBeGreaterThanOrEqual(34)
    expect(eRoot.midi).toBeLessThanOrEqual(52)

    const eFlatSix = resolveBassPitchForDegree('E', 'aeolian', 'drop_d', 5)
    expect(eFlatSix.noteName).toBe('C')
    expect(eFlatSix.intervalLabel).toBe('b6')

    // Pentatonic wrap-around stays safe even when degree >= 5
    const aPent = resolveBassPitchForDegree(
      'A',
      'minor_pentatonic',
      'standard',
      6,
    )
    expect(aPent.noteName).toBeTruthy()
    expect(aPent.midi).toBeGreaterThanOrEqual(34)
  })

  it('manages VirtualDrummerEngine genre, BPM, bass, and loop state snapshots', () => {
    const engine = new VirtualDrummerEngine()
    expect(engine.getSnapshot().genreId).toBe('metalcore')
    expect(engine.getSnapshot().bpm).toBe(130)
    expect(engine.getSnapshot().status).toBe('idle')

    engine.setGenre('funk', true)
    expect(engine.getSnapshot().genreId).toBe('funk')
    expect(engine.getSnapshot().bpm).toBe(104)

    engine.setBpm(999)
    expect(engine.getSnapshot().bpm).toBe(getJamSong('funk').maxBpm)

    engine.selectSection(3)
    expect(engine.getSnapshot().sectionIndex).toBe(3)
    expect(engine.getSnapshot().sectionName).toBe('Chorus')

    engine.setBassEnabled(false)
    expect(engine.getSnapshot().bassEnabled).toBe(false)

    engine.setLoopSection(true)
    expect(engine.getSnapshot().loopSection).toBe(true)
    expect(engine.getSnapshot().nextSectionName).toContain('(Loop)')

    // Unlooping must keep the current section and flow naturally into the next (never jump immediately)
    engine.setLoopSection(false)
    expect(engine.getSnapshot().loopSection).toBe(false)
    expect(engine.getSnapshot().sectionIndex).toBe(3)
    expect(engine.getSnapshot().sectionName).toBe('Chorus')
    expect(engine.getSnapshot().nextSectionName).toBe('Breakdown Vamp')
  })
})
