// src/hooks/usePwaInstall.ts

import { useCallback, useEffect, useState } from 'react'
import {
  clearInstallDismissal,
  isInstallDismissed,
  isIosDevice,
  isStandaloneDisplayMode,
  resolveInstallMode,
  saveInstallDismissal,
  type BeforeInstallPromptEvent,
  type PwaInstallMode,
} from '../utils/pwaInstall'

export type PwaInstallController = {
  mode: PwaInstallMode
  isInstalled: boolean
  isDismissed: boolean
  isInstalling: boolean
  promptInstall: () => Promise<'accepted' | 'dismissed' | 'unavailable'>
  dismiss: () => void
  reopenPrompt: () => void
}

export function usePwaInstall(): PwaInstallController {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null)
  const [isInstalled, setIsInstalled] = useState<boolean>(() =>
    isStandaloneDisplayMode(),
  )
  const [isDismissed, setIsDismissed] = useState<boolean>(() =>
    isInstallDismissed(),
  )
  const [isInstalling, setIsInstalling] = useState<boolean>(false)
  const [isIos] = useState<boolean>(() => isIosDevice())

  useEffect(() => {
    const handleBeforeInstallPrompt = (event: Event) => {
      event.preventDefault()
      setDeferredPrompt(event as BeforeInstallPromptEvent)
    }

    const handleAppInstalled = () => {
      setIsInstalled(true)
      setDeferredPrompt(null)
      setIsInstalling(false)
    }

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
    window.addEventListener('appinstalled', handleAppInstalled)

    const mq =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(display-mode: standalone)')
        : null
    const handleDisplayModeChange = () => {
      if (isStandaloneDisplayMode()) {
        setIsInstalled(true)
        setDeferredPrompt(null)
      }
    }

    if (mq) {
      if (typeof mq.addEventListener === 'function') {
        mq.addEventListener('change', handleDisplayModeChange)
      } else {
        mq.addListener(handleDisplayModeChange)
      }
    }

    return () => {
      window.removeEventListener(
        'beforeinstallprompt',
        handleBeforeInstallPrompt,
      )
      window.removeEventListener('appinstalled', handleAppInstalled)
      if (mq) {
        if (typeof mq.removeEventListener === 'function') {
          mq.removeEventListener('change', handleDisplayModeChange)
        } else {
          mq.removeListener(handleDisplayModeChange)
        }
      }
    }
  }, [])

  const promptInstall = useCallback(async (): Promise<
    'accepted' | 'dismissed' | 'unavailable'
  > => {
    if (!deferredPrompt) return 'unavailable'

    setIsInstalling(true)
    try {
      await deferredPrompt.prompt()
      const choice = await deferredPrompt.userChoice
      setDeferredPrompt(null)
      if (choice.outcome === 'accepted') {
        setIsInstalled(true)
        return 'accepted'
      }
      saveInstallDismissal()
      setIsDismissed(true)
      return 'dismissed'
    } catch {
      return 'unavailable'
    } finally {
      setIsInstalling(false)
    }
  }, [deferredPrompt])

  const dismiss = useCallback(() => {
    saveInstallDismissal()
    setIsDismissed(true)
  }, [])

  const reopenPrompt = useCallback(() => {
    clearInstallDismissal()
    setIsDismissed(false)
  }, [])

  const mode = resolveInstallMode({
    isInstalled,
    hasDeferredPrompt: deferredPrompt !== null,
    isIos,
  })

  return {
    mode,
    isInstalled,
    isDismissed,
    isInstalling,
    promptInstall,
    dismiss,
    reopenPrompt,
  }
}
