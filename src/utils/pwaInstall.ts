// src/utils/pwaInstall.ts

export interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[]
  readonly userChoice: Promise<{
    outcome: 'accepted' | 'dismissed'
    platform: string
  }>
  prompt: () => Promise<void>
}

export type PwaInstallMode = 'native' | 'ios' | 'none'

export const PWA_DISMISS_STORAGE_KEY = 'fm_pwa_install_dismissed_v1'
export const PWA_DISMISS_TTL_MS = 14 * 24 * 60 * 60 * 1000 // 14 days

/**
 * Returns true when running as an installed standalone/fullscreen PWA.
 */
export function isStandaloneDisplayMode(win?: Window): boolean {
  const target = win ?? (typeof window !== 'undefined' ? window : undefined)
  if (!target) return false

  try {
    if (typeof target.matchMedia === 'function') {
      if (
        target.matchMedia('(display-mode: standalone)').matches ||
        target.matchMedia('(display-mode: fullscreen)').matches ||
        target.matchMedia('(display-mode: minimal-ui)').matches
      ) {
        return true
      }
    }
  } catch {
    // ignore matchMedia errors in non-standard environments
  }

  const nav = target.navigator as
    (Navigator & { standalone?: boolean }) | undefined
  return nav?.standalone === true
}

/**
 * Detects iPhone, iPad (including iPadOS desktop-class UA), and iPod devices,
 * where browsers do not fire `beforeinstallprompt` and instead install via Share -> Add to Home Screen.
 */
export function isIosDevice(
  userAgent?: string,
  maxTouchPoints?: number,
): boolean {
  const ua =
    userAgent ?? (typeof navigator !== 'undefined' ? navigator.userAgent : '')
  if (!ua) return false

  if (/iPhone|iPad|iPod/i.test(ua)) return true

  const touchPoints =
    maxTouchPoints ??
    (typeof navigator !== 'undefined' ? navigator.maxTouchPoints : 0)
  return /Macintosh/i.test(ua) && touchPoints > 1
}

export function isInstallDismissed(nowMs: number = Date.now()): boolean {
  if (typeof window === 'undefined') return false

  try {
    const raw = window.localStorage.getItem(PWA_DISMISS_STORAGE_KEY)
    if (!raw) return false
    const dismissedAt = Number(raw)
    if (!Number.isFinite(dismissedAt)) return false
    return nowMs - dismissedAt < PWA_DISMISS_TTL_MS
  } catch {
    return false
  }
}

export function saveInstallDismissal(nowMs: number = Date.now()): void {
  if (typeof window === 'undefined') return

  try {
    window.localStorage.setItem(PWA_DISMISS_STORAGE_KEY, String(nowMs))
  } catch {
    // ignore storage quota / private mode
  }
}

export function clearInstallDismissal(): void {
  if (typeof window === 'undefined') return

  try {
    window.localStorage.removeItem(PWA_DISMISS_STORAGE_KEY)
  } catch {
    // ignore
  }
}

export function resolveInstallMode(params: {
  isInstalled: boolean
  hasDeferredPrompt: boolean
  isIos: boolean
}): PwaInstallMode {
  if (params.isInstalled) return 'none'
  if (params.hasDeferredPrompt) return 'native'
  if (params.isIos) return 'ios'
  return 'none'
}
