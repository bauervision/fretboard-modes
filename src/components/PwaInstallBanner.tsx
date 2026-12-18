// src/components/PwaInstallBanner.tsx

import type { PwaInstallMode } from '../utils/pwaInstall'

export type PwaInstallBannerProps = {
  mode: PwaInstallMode
  isInstalling: boolean
  onInstall: () => void
  onDismiss: () => void
}

function DownloadAppIcon() {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="shrink-0"
    >
      <path d="M12 3v12" />
      <path d="m7 10 5 5 5-5" />
      <path d="M5 21h14" />
    </svg>
  )
}

function IosShareIcon() {
  return (
    <svg
      width="13"
      height="13"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="inline-block align-[-2px] text-[#7ef0f4]"
    >
      <path d="M12 3v12" />
      <path d="m7 8 5-5 5 5" />
      <path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" />
    </svg>
  )
}

function CloseIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M18 6 6 18" />
      <path d="m6 6 12 12" />
    </svg>
  )
}

export function PwaInstallBanner({
  mode,
  isInstalling,
  onInstall,
  onDismiss,
}: PwaInstallBannerProps) {
  if (mode === 'none') return null

  return (
    <aside
      aria-label="Install Fretboard Studio app"
      className="shrink-0 rounded-2xl border border-[color:var(--accent-root)]/35 bg-gradient-to-r from-[color:var(--accent-root)]/14 via-[#0d1828]/92 to-[color:var(--accent-character)]/10 px-4 py-2.5 flex items-center justify-between gap-3 shadow-[0_8px_28px_rgba(0,0,0,0.28)]"
    >
      <div className="flex items-center gap-3 min-w-0">
        <div className="w-8 h-8 rounded-xl border border-[color:var(--accent-root)]/40 bg-[color:var(--accent-root)]/18 text-[#7ef0f4] flex items-center justify-center shrink-0">
          <DownloadAppIcon />
        </div>

        <div className="min-w-0 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
          <span className="text-xs sm:text-sm font-semibold text-white whitespace-nowrap">
            Install Fretboard Studio
          </span>
          {mode === 'native' ? (
            <span className="text-xs text-white/65 truncate">
              Launch fullscreen in one tap and practice licks, drills &amp;
              drums completely offline.
            </span>
          ) : (
            <span className="text-xs text-white/70">
              Tap <strong className="text-white font-semibold">Share</strong>{' '}
              <IosShareIcon /> then{' '}
              <strong className="text-white font-semibold">
                Add to Home Screen
              </strong>{' '}
              for fullscreen offline practice.
            </span>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {mode === 'native' ? (
          <button
            type="button"
            onClick={onInstall}
            disabled={isInstalling}
            className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold text-[#041115] bg-gradient-to-b from-[#3ad6dc] to-[#1fa4a9] hover:from-[#52e3e8] hover:to-[#24b5ba] active:scale-[0.98] disabled:opacity-60 transition-all shadow-[0_0_16px_rgba(31,164,169,0.32)] cursor-pointer whitespace-nowrap"
          >
            <DownloadAppIcon />
            <span>{isInstalling ? 'Installing…' : 'Install App'}</span>
          </button>
        ) : null}

        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss install prompt"
          className="inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-medium text-white/60 hover:text-white hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap"
        >
          <span>{mode === 'ios' ? 'Got it' : 'Not now'}</span>
          <CloseIcon />
        </button>
      </div>
    </aside>
  )
}
