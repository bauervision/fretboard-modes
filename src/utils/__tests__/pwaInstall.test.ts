import { afterEach, describe, expect, it } from 'vitest'
import {
  clearInstallDismissal,
  isInstallDismissed,
  isIosDevice,
  isStandaloneDisplayMode,
  PWA_DISMISS_STORAGE_KEY,
  PWA_DISMISS_TTL_MS,
  resolveInstallMode,
  saveInstallDismissal,
} from '../pwaInstall'

function installFakeWindow(overrides?: {
  standaloneMedia?: boolean
  navigatorStandalone?: boolean
}) {
  const store = new Map<string, string>()
  const fakeWindow = {
    localStorage: {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => {
        store.set(key, value)
      },
      removeItem: (key: string) => {
        store.delete(key)
      },
    },
    matchMedia: (query: string) => ({
      matches:
        Boolean(overrides?.standaloneMedia) &&
        query === '(display-mode: standalone)',
    }),
    navigator: {
      standalone: overrides?.navigatorStandalone,
    },
  }
  Object.defineProperty(globalThis, 'window', {
    value: fakeWindow,
    configurable: true,
    writable: true,
  })
  return { fakeWindow, store }
}

afterEach(() => {
  delete (globalThis as { window?: unknown }).window
})

describe('pwaInstall helpers', () => {
  it('detects iPhone, iPad, and iPadOS desktop-class user agents accurately', () => {
    expect(
      isIosDevice(
        'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15',
        5,
      ),
    ).toBe(true)
    expect(
      isIosDevice(
        'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15',
        5,
      ),
    ).toBe(true)
    expect(
      isIosDevice(
        'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15',
        0,
      ),
    ).toBe(false)
    expect(
      isIosDevice(
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131.0.0.0',
        0,
      ),
    ).toBe(false)
    expect(
      isIosDevice(
        'Mozilla/5.0 (Linux; Android 14; Pixel 8) Chrome/131.0.0.0 Mobile',
        5,
      ),
    ).toBe(false)
  })

  it('resolves the active install mode based on install state and browser capabilities', () => {
    expect(
      resolveInstallMode({
        isInstalled: true,
        hasDeferredPrompt: true,
        isIos: true,
      }),
    ).toBe('none')
    expect(
      resolveInstallMode({
        isInstalled: false,
        hasDeferredPrompt: true,
        isIos: false,
      }),
    ).toBe('native')
    expect(
      resolveInstallMode({
        isInstalled: false,
        hasDeferredPrompt: false,
        isIos: true,
      }),
    ).toBe('ios')
    expect(
      resolveInstallMode({
        isInstalled: false,
        hasDeferredPrompt: false,
        isIos: false,
      }),
    ).toBe('none')
  })

  it('detects standalone display mode across standard matchMedia and iOS navigator.standalone', () => {
    const { fakeWindow: winBrowser } = installFakeWindow()
    expect(isStandaloneDisplayMode(winBrowser as unknown as Window)).toBe(false)

    const { fakeWindow: winMedia } = installFakeWindow({
      standaloneMedia: true,
    })
    expect(isStandaloneDisplayMode(winMedia as unknown as Window)).toBe(true)

    const { fakeWindow: winIos } = installFakeWindow({
      navigatorStandalone: true,
    })
    expect(isStandaloneDisplayMode(winIos as unknown as Window)).toBe(true)
  })

  it('persists dismissal timestamps for 14 days and expires cleanly afterward', () => {
    const { store } = installFakeWindow()
    const t0 = 1_700_000_000_000

    expect(isInstallDismissed(t0)).toBe(false)
    saveInstallDismissal(t0)
    expect(store.get(PWA_DISMISS_STORAGE_KEY)).toBe(String(t0))

    expect(isInstallDismissed(t0 + 1_000)).toBe(true)
    expect(isInstallDismissed(t0 + PWA_DISMISS_TTL_MS - 1)).toBe(true)
    expect(isInstallDismissed(t0 + PWA_DISMISS_TTL_MS)).toBe(false)

    clearInstallDismissal()
    expect(isInstallDismissed(t0 + 1_000)).toBe(false)
  })
})
