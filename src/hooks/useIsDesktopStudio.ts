// src/hooks/useIsDesktopStudio.ts

import { useEffect, useState } from 'react'

const DESKTOP_STUDIO_QUERY = '(min-width: 1024px) and (min-height: 620px)'

function readMatches(): boolean {
  if (
    typeof window === 'undefined' ||
    typeof window.matchMedia !== 'function'
  ) {
    return false
  }
  return window.matchMedia(DESKTOP_STUDIO_QUERY).matches
}

/**
 * True only on genuine desktop viewports (>= 1024px wide AND >= 620px tall),
 * ensuring short mobile/tablet landscape screens keep the ultra-compact layout.
 */
export function useIsDesktopStudio(): boolean {
  const [isDesktop, setIsDesktop] = useState<boolean>(readMatches)

  useEffect(() => {
    if (
      typeof window === 'undefined' ||
      typeof window.matchMedia !== 'function'
    ) {
      return
    }
    const mq = window.matchMedia(DESKTOP_STUDIO_QUERY)
    const onChange = () => setIsDesktop(mq.matches)
    onChange()

    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', onChange)
      return () => mq.removeEventListener('change', onChange)
    }
    mq.addListener(onChange)
    return () => mq.removeListener(onChange)
  }, [])

  return isDesktop
}
