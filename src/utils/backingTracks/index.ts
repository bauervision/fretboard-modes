// src/utils/backingTracks/index.ts

import { toBackingTrackKey, type KeyName } from '../keys'
import type { ScaleKey } from '../scales'
import type { BackingTrack } from './types'

import { MAJOR_TRACKS_BY_KEY } from './major'
import { DORIAN_TRACKS_BY_KEY } from './dorian'
import { PHRYGIAN_TRACKS_BY_KEY } from './phrygian'
import { LYDIAN_TRACKS_BY_KEY } from './lydian'
import { MIXOLYDIAN_TRACKS_BY_KEY } from './mixolydian'
import { AEOLIAN_TRACKS_BY_KEY } from './aeolian'
import { LOCRIAN_TRACKS_BY_KEY } from './locrian'
import { elevatedSearchTrack } from './elevated'
import { isPlaceholderTrack, isPlayableTrack } from './youtubeValidate'

type TracksByKey = Partial<Record<KeyName, BackingTrack[]>>

function getFromMap(map: TracksByKey, rootKey: KeyName): BackingTrack[] {
  return map[rootKey] ?? []
}

function getRawBackingTracks(
  rootKey: KeyName,
  scale: ScaleKey,
): BackingTrack[] {
  switch (scale) {
    case 'major':
      return MAJOR_TRACKS_BY_KEY[toBackingTrackKey(rootKey)] ?? []
    case 'dorian':
      return getFromMap(DORIAN_TRACKS_BY_KEY, rootKey)
    case 'phrygian':
      return getFromMap(PHRYGIAN_TRACKS_BY_KEY, rootKey)
    case 'lydian':
      return getFromMap(LYDIAN_TRACKS_BY_KEY, rootKey)
    case 'mixolydian':
      return getFromMap(MIXOLYDIAN_TRACKS_BY_KEY, rootKey)
    case 'aeolian':
    case 'minor':
      return getFromMap(AEOLIAN_TRACKS_BY_KEY, rootKey)
    case 'locrian':
      return getFromMap(LOCRIAN_TRACKS_BY_KEY, rootKey)
    default:
      return [elevatedSearchTrack(rootKey, scale)]
  }
}

export function getBackingTracks(
  rootKey: KeyName,
  scale: ScaleKey,
): BackingTrack[] {
  return getRawBackingTracks(rootKey, scale).filter(
    (t) => isPlaceholderTrack(t) || isPlayableTrack(t),
  )
}

export function hasPlayableBackingTrack(
  rootKey: KeyName,
  scale: ScaleKey,
): boolean {
  return getRawBackingTracks(rootKey, scale).some((t) => isPlayableTrack(t))
}

export { isPlayableTrack } from './youtubeValidate'
export type { BackingTrack } from './types'
