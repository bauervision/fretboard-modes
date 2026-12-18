// src/hooks/useWakeLock.ts
//
// React hook wrapper around ScreenWakeLockController to prevent device sleep
// while jamming or playing back exercises.

import { useEffect, useRef, useState } from 'react'
import {
  isWakeLockSupported,
  ScreenWakeLockController,
  type WakeLockState,
} from '../utils/wakeLock'

export function useWakeLock(enabled: boolean): WakeLockState {
  const controllerRef = useRef<ScreenWakeLockController | null>(null)
  const [state, setState] = useState<WakeLockState>(() => ({
    supported: isWakeLockSupported(),
    active: false,
  }))

  useEffect(() => {
    const controller = new ScreenWakeLockController()
    controllerRef.current = controller
    const unsubscribe = controller.subscribe(setState)
    return () => {
      unsubscribe()
      controller.dispose()
      controllerRef.current = null
    }
  }, [])

  useEffect(() => {
    controllerRef.current?.setEnabled(enabled)
  }, [enabled])

  return state
}
