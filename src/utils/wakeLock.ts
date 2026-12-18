// src/utils/wakeLock.ts
//
// Screen Wake Lock controller for keeping mobile & desktop screens awake during
// Jam Stage sessions and active playback. Handles W3C visibilitychange automatic
// re-acquisition, user-gesture retry on strict mobile browsers, and race-safe release.

export type WakeLockSentinelLike = {
  released?: boolean
  release: () => Promise<void>
  addEventListener?: (type: 'release', listener: () => void) => void
  removeEventListener?: (type: 'release', listener: () => void) => void
}

export type WakeLockNavigatorLike = {
  wakeLock?: {
    request: (type: 'screen') => Promise<WakeLockSentinelLike>
  }
}

export type WakeLockState = {
  supported: boolean
  active: boolean
}

type WakeLockListener = (state: WakeLockState) => void

export type WakeLockEnv = {
  navigator?: WakeLockNavigatorLike | null
  document?: Pick<
    Document,
    'visibilityState' | 'addEventListener' | 'removeEventListener'
  > | null
  window?: Pick<Window, 'addEventListener' | 'removeEventListener'> | null
}

export function isWakeLockSupported(
  nav?: WakeLockNavigatorLike | null,
): boolean {
  const target =
    nav !== undefined
      ? nav
      : typeof navigator !== 'undefined'
        ? (navigator as unknown as WakeLockNavigatorLike)
        : null
  return typeof target?.wakeLock?.request === 'function'
}

export class ScreenWakeLockController {
  private readonly nav: WakeLockNavigatorLike | null
  private readonly doc: WakeLockEnv['document']
  private readonly win: WakeLockEnv['window']
  private readonly supported: boolean

  private enabled = false
  private disposed = false
  private requestSeq = 0
  private sentinel: WakeLockSentinelLike | null = null
  private sentinelReleaseHandler: (() => void) | null = null
  private listeners = new Set<WakeLockListener>()

  private readonly onVisibilityChange = () => {
    if (this.disposed || !this.enabled) return
    if (this.doc?.visibilityState === 'visible' && !this.isSentinelHeld()) {
      void this.acquire()
    }
  }

  private readonly onUserGesture = () => {
    if (this.disposed || !this.enabled) return
    if (!this.isSentinelHeld()) {
      void this.acquire()
    }
  }

  constructor(env?: WakeLockEnv) {
    this.nav =
      env?.navigator !== undefined
        ? env.navigator
        : typeof navigator !== 'undefined'
          ? (navigator as unknown as WakeLockNavigatorLike)
          : null
    this.doc =
      env?.document !== undefined
        ? env.document
        : typeof document !== 'undefined'
          ? document
          : null
    this.win =
      env?.window !== undefined
        ? env.window
        : typeof window !== 'undefined'
          ? window
          : null

    this.supported = isWakeLockSupported(this.nav)

    this.doc?.addEventListener('visibilitychange', this.onVisibilityChange)
    this.win?.addEventListener('pointerdown', this.onUserGesture, {
      passive: true,
    })
    this.win?.addEventListener('keydown', this.onUserGesture, {
      passive: true,
    })
  }

  getState(): WakeLockState {
    return {
      supported: this.supported,
      active: this.isSentinelHeld(),
    }
  }

  subscribe(listener: WakeLockListener): () => void {
    this.listeners.add(listener)
    listener(this.getState())
    return () => {
      this.listeners.delete(listener)
    }
  }

  setEnabled(nextEnabled: boolean): void {
    if (this.disposed) return
    if (this.enabled === nextEnabled) {
      if (nextEnabled && !this.isSentinelHeld()) {
        void this.acquire()
      }
      return
    }

    this.enabled = nextEnabled
    if (nextEnabled) {
      void this.acquire()
    } else {
      void this.release()
    }
  }

  async acquire(): Promise<boolean> {
    if (this.disposed || !this.enabled || !this.supported) return false
    if (this.doc && this.doc.visibilityState === 'hidden') return false
    if (this.isSentinelHeld()) return true

    const reqId = ++this.requestSeq
    try {
      const sentinel = await this.nav!.wakeLock!.request('screen')

      // If disabled, disposed, or superseded while the request was in-flight, release immediately
      if (this.disposed || !this.enabled || reqId !== this.requestSeq) {
        await sentinel.release().catch(() => {})
        return false
      }

      this.detachSentinelListener()
      this.sentinel = sentinel
      const handleRelease = () => {
        if (this.sentinel === sentinel) {
          this.sentinel = null
          this.sentinelReleaseHandler = null
          this.emit()
        }
      }
      this.sentinelReleaseHandler = handleRelease
      sentinel.addEventListener?.('release', handleRelease)
      this.emit()
      return true
    } catch {
      // Mobile browsers may reject before a gesture or under low-battery mode;
      // the passive pointerdown/keydown listener will seamlessly retry.
      this.emit()
      return false
    }
  }

  async release(): Promise<void> {
    this.requestSeq++
    const current = this.sentinel
    this.detachSentinelListener()
    this.sentinel = null
    this.emit()
    if (current && !current.released) {
      await current.release().catch(() => {})
    }
  }

  dispose(): void {
    this.disposed = true
    this.enabled = false
    this.doc?.removeEventListener('visibilitychange', this.onVisibilityChange)
    this.win?.removeEventListener('pointerdown', this.onUserGesture)
    this.win?.removeEventListener('keydown', this.onUserGesture)
    void this.release()
    this.listeners.clear()
  }

  private isSentinelHeld(): boolean {
    return this.sentinel !== null && !this.sentinel.released
  }

  private detachSentinelListener(): void {
    if (this.sentinel && this.sentinelReleaseHandler) {
      this.sentinel.removeEventListener?.(
        'release',
        this.sentinelReleaseHandler,
      )
    }
    this.sentinelReleaseHandler = null
  }

  private emit(): void {
    const state = this.getState()
    for (const listener of this.listeners) {
      listener(state)
    }
  }
}
