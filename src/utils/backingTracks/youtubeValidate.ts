// src/utils/backingTracks/youtubeValidate.ts

import type { BackingTrack } from './types'

function isYouTubeHost(h: string): boolean {
  return (
    h === 'youtube.com' ||
    h === 'www.youtube.com' ||
    h === 'm.youtube.com' ||
    h === 'youtu.be'
  )
}

function validateElevatedSearchUrl(urlStr: string): boolean {
  try {
    const u = new URL(urlStr)
    if (!isYouTubeHost(u.hostname)) return false
    if (u.hostname === 'youtu.be') return false
    if (!u.pathname.startsWith('/@ElevatedJamTracks/search')) return false
    const q = u.searchParams.get('query')
    return !!q && q.trim().length > 0
  } catch {
    return false
  }
}

function validateBasicYouTubeVideoUrl(urlStr: string): boolean {
  try {
    const u = new URL(urlStr)
    if (!isYouTubeHost(u.hostname)) return false

    if (u.hostname === 'youtu.be') {
      const id = u.pathname.replace('/', '').trim()
      return id.length > 0
    }

    if (u.pathname === '/watch') {
      const v = u.searchParams.get('v')
      return !!v && v.trim().length > 0
    }

    if (u.pathname.startsWith('/shorts/') || u.pathname.startsWith('/embed/')) {
      const parts = u.pathname.split('/').filter(Boolean)
      return parts.length >= 2 && parts[1].trim().length > 0
    }

    return false
  } catch {
    return false
  }
}

export function isPlaceholderTrack(t: BackingTrack): boolean {
  return !t.url || t.kind === 'placeholder'
}

export function isPlayableTrack(t: BackingTrack): boolean {
  if (isPlaceholderTrack(t)) return false
  if (t.kind === 'elevated_search') {
    return validateElevatedSearchUrl(t.url)
  }
  return validateBasicYouTubeVideoUrl(t.url)
}
