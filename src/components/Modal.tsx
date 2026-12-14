// src/components/Modal.tsx

import { useEffect, useId, useRef, type ReactNode } from 'react'

export type ModalSize = 'md' | 'lg' | 'xl'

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
  md: 'w-[min(620px,92vw)]',
  lg: 'w-[min(700px,94vw)]',
  xl: 'w-[min(860px,94vw)]',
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
        className="absolute inset-0 bg-[#03060b]/82 backdrop-blur-xs"
        onClick={onClose}
        aria-hidden="true"
      />

      <div
        ref={panelRef}
        tabIndex={-1}
        className={`relative ${SIZE_CLASSES[size]} rounded-2xl border shadow-2xl backdrop-blur-xl overflow-hidden outline-none`}
        style={{
          borderColor: 'rgba(154, 184, 204, 0.22)',
          background:
            'linear-gradient(180deg, rgba(16, 26, 42, 0.96) 0%, rgba(9, 15, 25, 0.98) 100%)',
          boxShadow:
            'inset 0 1px 0 rgba(255, 255, 255, 0.08), 0 28px 64px rgba(0, 0, 0, 0.65)',
        }}
      >
        <div className="flex">
          {/* Shared brand rail */}
          <div
            className="w-[96px] shrink-0 flex flex-col items-center justify-between py-5 border-r"
            style={{
              borderRightColor: 'rgba(154, 184, 204, 0.14)',
              background:
                'linear-gradient(180deg, rgba(31, 164, 169, 0.14) 0%, rgba(10, 18, 30, 0.5) 100%)',
            }}
          >
            <div className="w-16 h-16 rounded-2xl overflow-hidden border border-white/15 bg-[#070d16] shadow-[0_8px_24px_rgba(0,0,0,0.45),0_0_20px_rgba(31,164,169,0.2)]">
              <img
                src="/Icon.png"
                alt=""
                className="w-full h-full object-cover"
                draggable={false}
              />
            </div>

            <span className="text-[11px] font-mono font-medium tracking-wide text-white/45 select-none">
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

              <button
                type="button"
                onClick={onClose}
                className={`${clsBtn} cursor-pointer`}
              >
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
