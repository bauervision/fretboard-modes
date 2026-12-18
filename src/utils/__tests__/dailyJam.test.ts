import { describe, expect, it } from 'vitest'
import { generateDailyJam, getDayTimeSlot } from '../dailyJam'
import { getJamSong, VirtualDrummerEngine } from '../jamTracks'

describe('daily jam and daytime rotation', () => {
  it('rotates across all 7 genres and varied BPMs throughout the day', () => {
    const sampleDate = new Date(2026, 11, 18, 9, 0, 0)
    const genres = new Set<string>()
    const bpms = new Set<number>()
    let prevGenre: string | null = null

    for (let slot = 0; slot < 7; slot++) {
      const jam = generateDailyJam({ date: sampleDate, slotIndex: slot })
      const song = getJamSong(jam.genreId)
      expect(jam.genreId).not.toBe(prevGenre)
      expect(jam.bpm).toBeGreaterThanOrEqual(song.minBpm)
      expect(jam.bpm).toBeLessThanOrEqual(song.maxBpm)
      expect(jam.title.length).toBeGreaterThan(4)
      expect(jam.prompt.length).toBeGreaterThan(10)

      genres.add(jam.genreId)
      bpms.add(jam.bpm)
      prevGenre = jam.genreId
    }

    expect(genres.size).toBe(7)
    expect(bpms.size).toBeGreaterThanOrEqual(4)
  })

  it('cycles through all 7 genres on successive manual rolls without repeating', () => {
    const sampleDate = new Date(2026, 11, 18, 14, 30, 0)
    const rolledGenres = new Set<string>()
    for (let roll = 0; roll < 7; roll++) {
      const jam = generateDailyJam({ date: sampleDate, rollIndex: roll })
      rolledGenres.add(jam.genreId)
    }
    expect(rolledGenres.size).toBe(7)
  })

  it('computes 8 three-hour daytime slots accurately', () => {
    expect(getDayTimeSlot(new Date(2026, 11, 18, 0, 15))).toBe(0)
    expect(getDayTimeSlot(new Date(2026, 11, 18, 7, 45))).toBe(2)
    expect(getDayTimeSlot(new Date(2026, 11, 18, 15, 0))).toBe(5)
    expect(getDayTimeSlot(new Date(2026, 11, 18, 22, 30))).toBe(7)
  })

  it('loads a custom Daily Jam genre and BPM cleanly via VirtualDrummerEngine.loadSession', () => {
    const engine = new VirtualDrummerEngine()
    engine.setLoopSection(true)
    engine.loadSession('funk', 112)

    const snap = engine.getSnapshot()
    expect(snap.genreId).toBe('funk')
    expect(snap.bpm).toBe(112)
    expect(snap.sectionIndex).toBe(0)
    expect(snap.loopSection).toBe(false)
  })
})
