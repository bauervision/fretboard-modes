// src/components/Modal.tsx

import { useEffect, useId, useRef, type ReactNode } from 'react'

export type ModalSize = 'md' | 'lg'

export type ModalProps = {
  open: boolean
  title: string
  subtitle?: string
  size?: ModalSize
  footer?: ReactNode
  onClose: () => void
  clsBtn: string
  children: ReactNode
}

const SIZE_CLASSES: Record<ModalSize, string> = {
  md: 'w-[min(600px,92vw)]',
  lg: 'w-[min(680px,94vw)]',
}

export function Modal({
  open,
  title,
  subtitle,
  size = 'md',
  footer,
  onClose,
  clsBtn,
  children,
}: ModalProps) {
  const titleId = useId()
  const panelRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return

    const previousFocus = document.activeElement as HTMLElement | null
    panelRef.current?.focus()

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        onClose()
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      previousFocus?.focus?.()
    }
  }, [open, onClose])

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
    >
      <div
        className="absolute inset-0 bg-black/80 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden="true"
      />

      <div
        ref={panelRef}
        tabIndex={-1}
        className={`relative ${SIZE_CLASSES[size]} rounded-xl border shadow-2xl backdrop-blur-md overflow-hidden outline-none`}
        style={{
          borderColor: 'rgba(159, 183, 193, 0.22)',
          backgroundColor: 'rgba(18, 31, 48, 0.94)',
        }}
      >
        <div className="flex">
          {/* Shared brand rail */}
          <div
            className="w-[92px] shrink-0 flex flex-col items-center justify-between py-4 border-r"
            style={{
              borderRightColor: 'rgba(159, 183, 193, 0.16)',
              backgroundColor: 'rgba(15, 76, 92, 0.24)',
            }}
          >
            <div
              className="rounded-2xl border grid place-items-center"
              style={{
                width: 64,
                height: 64,
                borderColor: 'rgba(159, 183, 193, 0.22)',
                backgroundColor: 'rgba(255, 255, 255, 0.06)',
                boxShadow: '0 10px 28px rgba(0, 0, 0, 0.28)',
              }}
            >
              <img
                src="/Icon.png"
                alt=""
                style={{ width: 48, height: 48 }}
                draggable={false}
              />
            </div>

            <span className="text-[11px] font-medium tracking-wide text-white/45 select-none">
              v{__APP_VERSION__}
            </span>
          </div>

          {/* Main modal body */}
          <div className="flex-1 min-w-0 p-5">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2
                  id={titleId}
                  className="text-lg font-semibold leading-snug text-[color:var(--brand-surface)]"
                >
                  {title}
                </h2>
                {subtitle ? (
                  <p className="mt-0.5 text-sm text-white/60">{subtitle}</p>
                ) : null}
              </div>

              <button type="button" onClick={onClose} className={clsBtn}>
                Close
              </button>
            </div>

            <div className="mt-4">{children}</div>

            {footer ? (
              <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between gap-3 text-xs text-white/50">
                {footer}
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  )
}
