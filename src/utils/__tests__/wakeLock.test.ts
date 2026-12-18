import { describe, expect, it, vi } from 'vitest'
import {
  isWakeLockSupported,
  ScreenWakeLockController,
  type WakeLockEnv,
  type WakeLockSentinelLike,
} from '../wakeLock'

function createMockEnv() {
  const docListeners = new Map<string, Set<EventListener>>()
  const winListeners = new Map<string, Set<EventListener>>()
  let visibilityState: DocumentVisibilityState = 'visible'

  const doc = {
    get visibilityState() {
      return visibilityState
    },
    addEventListener(type: string, listener: EventListener) {
      if (!docListeners.has(type)) docListeners.set(type, new Set())
      docListeners.get(type)!.add(listener)
    },
    removeEventListener(type: string, listener: EventListener) {
      docListeners.get(type)?.delete(listener)
    },
  }

  const win = {
    addEventListener(type: string, listener: EventListener) {
      if (!winListeners.has(type)) winListeners.set(type, new Set())
      winListeners.get(type)!.add(listener)
    },
    removeEventListener(type: string, listener: EventListener) {
      winListeners.get(type)?.delete(listener)
    },
  }

  const sentinels: Array<{
    sentinel: WakeLockSentinelLike
    triggerExternalRelease: () => void
    releaseSpy: ReturnType<typeof vi.fn>
  }> = []

  const requestSpy = vi.fn(async () => {
    const releaseHandlers = new Set<() => void>()
    const releaseSpy = vi.fn(async () => {
      sentinel.released = true
      for (const h of releaseHandlers) h()
    })
    const sentinel: WakeLockSentinelLike = {
      released: false,
      release: releaseSpy,
      addEventListener: (_type, h) => releaseHandlers.add(h),
      removeEventListener: (_type, h) => releaseHandlers.delete(h),
    }
    sentinels.push({
      sentinel,
      releaseSpy,
      triggerExternalRelease: () => {
        sentinel.released = true
        for (const h of releaseHandlers) h()
      },
    })
    return sentinel
  })

  const env: WakeLockEnv = {
    navigator: { wakeLock: { request: requestSpy } },
    document: doc as unknown as WakeLockEnv['document'],
    window: win as unknown as WakeLockEnv['window'],
  }

  return {
    env,
    requestSpy,
    sentinels,
    setVisibility(next: DocumentVisibilityState) {
      visibilityState = next
      for (const l of docListeners.get('visibilitychange') ?? []) {
        l(new Event('visibilitychange'))
      }
    },
    firePointerDown() {
      for (const l of winListeners.get('pointerdown') ?? []) {
        l(new Event('pointerdown'))
      }
    },
  }
}

describe('ScreenWakeLockController', () => {
  it('safely reports unsupported when navigator.wakeLock is missing', async () => {
    expect(isWakeLockSupported({})).toBe(false)
    const ctrl = new ScreenWakeLockController({
      navigator: {},
      document: null,
      window: null,
    })
    expect(ctrl.getState()).toEqual({ supported: false, active: false })
    ctrl.setEnabled(true)
    expect(await ctrl.acquire()).toBe(false)
    ctrl.dispose()
  })

  it('acquires on enable, re-acquires after visibility return, and releases cleanly on disable', async () => {
    const mock = createMockEnv()
    const ctrl = new ScreenWakeLockController(mock.env)
    expect(ctrl.getState()).toEqual({ supported: true, active: false })

    ctrl.setEnabled(true)
    await vi.waitFor(() => expect(ctrl.getState().active).toBe(true))
    expect(mock.requestSpy).toHaveBeenCalledWith('screen')
    expect(mock.requestSpy).toHaveBeenCalledTimes(1)

    // Simulate OS/browser releasing wake lock when tab hides
    mock.sentinels[0].triggerExternalRelease()
    expect(ctrl.getState().active).toBe(false)

    // Returning to visible should automatically re-acquire!
    mock.setVisibility('visible')
    await vi.waitFor(() => expect(ctrl.getState().active).toBe(true))
    expect(mock.requestSpy).toHaveBeenCalledTimes(2)

    // Disabling releases the active sentinel
    ctrl.setEnabled(false)
    await vi.waitFor(() =>
      expect(mock.sentinels[1].releaseSpy).toHaveBeenCalledTimes(1),
    )
    expect(ctrl.getState().active).toBe(false)

    ctrl.dispose()
  })

  it('retries acquisition on user gesture if initial request was rejected', async () => {
    const mock = createMockEnv()
    mock.requestSpy.mockRejectedValueOnce(new Error('NotAllowedError'))

    const ctrl = new ScreenWakeLockController(mock.env)
    ctrl.setEnabled(true)
    await vi.waitFor(() => expect(mock.requestSpy).toHaveBeenCalledTimes(1))
    expect(ctrl.getState().active).toBe(false)

    mock.firePointerDown()
    await vi.waitFor(() => expect(ctrl.getState().active).toBe(true))
    expect(mock.requestSpy).toHaveBeenCalledTimes(2)

    ctrl.dispose()
  })

  it('releases an in-flight wake lock immediately if disabled before resolution', async () => {
    const mock = createMockEnv()
    let resolvePending!: (s: WakeLockSentinelLike) => void
    const releaseSpy = vi.fn(async () => {})

    mock.requestSpy.mockImplementationOnce(
      () =>
        new Promise<WakeLockSentinelLike>((resolve) => {
          resolvePending = resolve
        }),
    )

    const ctrl = new ScreenWakeLockController(mock.env)
    ctrl.setEnabled(true)
    ctrl.setEnabled(false)

    resolvePending({ released: false, release: releaseSpy })
    await vi.waitFor(() => expect(releaseSpy).toHaveBeenCalledTimes(1))
    expect(ctrl.getState().active).toBe(false)

    ctrl.dispose()
  })
})
