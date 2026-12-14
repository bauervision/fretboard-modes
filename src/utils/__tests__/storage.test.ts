import { describe, expect, it } from 'vitest'
import { KEYS, normalizeKeyName, toBackingTrackKey } from '../keys'
import { getBackingTracks, hasPlayableBackingTrack } from '../backingTracks'
import { clampFrets, DEFAULT_PREFS } from '../storage'
import type { ScaleKey } from '../scales'

const ALL_SCALES: ScaleKey[] = [
  'major',
  'dorian',
  'phrygian',
  'lydian',
  'mixolydian',
  'aeolian',
  'locrian',
  'pentatonic',
  'minor_pentatonic',
  'harmonic_minor',
  'melodic_minor',
  'blues',
  'whole_tone',
  'diminished',
]

describe('storage, keys, and backing tracks', () => {
  it('clamps fret counts safely into 1..24', () => {
    expect(clampFrets(0)).toBe(1)
    expect(clampFrets(-10)).toBe(1)
    expect(clampFrets(999)).toBe(24)
    expect(clampFrets(12.6)).toBe(13)
    expect(clampFrets(Number.NaN)).toBe(DEFAULT_PREFS.fretsCount)
  })

  it('migrates legacy sharp-only keys cleanly', () => {
    expect(normalizeKeyName('D#')).toBe('Eb')
    expect(normalizeKeyName('G#')).toBe('Ab')
    expect(normalizeKeyName('A#')).toBe('Bb')
    expect(normalizeKeyName('F#')).toBe('F#')
    expect(normalizeKeyName('Gb')).toBe('Gb')
    expect(normalizeKeyName('invalid')).toBeNull()
  })

  it('maps enharmonic keys to shared backing track slots and serves tracks for all 14x14 combinations', () => {
    expect(toBackingTrackKey('Db')).toBe('C#')
    expect(toBackingTrackKey('Gb')).toBe('F#')

    for (const key of KEYS) {
      for (const scale of ALL_SCALES) {
        expect(hasPlayableBackingTrack(key, scale)).toBe(true)
        const tracks = getBackingTracks(key, scale)
        expect(tracks.length).toBeGreaterThan(0)
      }
    }
  })
})
