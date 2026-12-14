// src/components/HeaderBar.tsx

import { ScaleControls } from './ScaleControls'
import type { KeyName } from '../utils/keys'
import type { ScaleKey } from '../utils/scales'

export type HeaderBarProps = {
  focusMode: boolean

  root: KeyName
  scale: ScaleKey
  onRootChange: (k: KeyName) => void
  onScaleChange: (s: ScaleKey) => void

  modeLabel: string

  patternEnabled: boolean
  positionLabel: string

  canShift: boolean
  onLower: () => void
  onRaise: () => void

  onOpenSettings: () => void

  onEnterFocus: () => void
  onExitFocus: () => void

  btUrl: string | null
  onOpenBackingTrack: () => void

  hasBtForKey?: (k: KeyName) => boolean

  clsPanel: string
  clsChip: string
  clsBtn: string
  clsBtnPrimary: string
}

function iconBtnClass(base: string) {
  return `${base} inline-flex items-center justify-center px-2.5 py-2 cursor-pointer disabled:cursor-not-allowed`
}

function MusicNoteIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M9 18V5l12-2v13" />
      <circle cx="6" cy="18" r="3" />
      <circle cx="18" cy="16" r="3" />
    </svg>
  )
}

function ChevronLeftIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m15 18-6-6 6-6" />
    </svg>
  )
}

function ChevronRightIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m9 18 6-6-6-6" />
    </svg>
  )
}

function SettingsIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.01a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51h.01a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.01a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
    </svg>
  )
}

export function HeaderBar({
  focusMode,
  root,
  scale,
  onRootChange,
  onScaleChange,
  modeLabel,
  patternEnabled,
  positionLabel,
  canShift,
  onLower,
  onRaise,
  onOpenSettings,
  onEnterFocus,
  onExitFocus,
  btUrl,
  onOpenBackingTrack,
  hasBtForKey,
  clsPanel,
  clsChip,
  clsBtn,
  clsBtnPrimary,
}: HeaderBarProps) {
  const btDisabled = !btUrl
  const btTitle = btDisabled
    ? 'Backing track unavailable at the moment'
    : 'Open backing tracks'
  const posText = patternEnabled ? positionLabel : 'Off'
  const clsIconBtn = iconBtnClass(clsBtn)

  const brandedShell = [
    clsPanel,
    'backdrop-blur',
    'bg-[color:var(--brand-secondary)]/35',
    'border-[color:var(--border)]',
  ].join(' ')

  if (!focusMode) {
    return (
      <div className={`${brandedShell} px-3 py-2`}>
        <div className="flex items-center gap-3 whitespace-nowrap">
          {/* LEFT: key/scale + BT */}
          <div className="flex items-end gap-2">
            <ScaleControls
              root={root}
              scale={scale}
              onRootChange={onRootChange}
              onScaleChange={onScaleChange}
              compact
              hasBtForKey={hasBtForKey}
            />

            <button
              type="button"
              onClick={onOpenBackingTrack}
              disabled={btDisabled}
              className={clsIconBtn}
              title={btTitle}
              aria-label="Open backing tracks"
            >
              <MusicNoteIcon />
            </button>
          </div>

          {/* CENTER: position + arrows */}
          <div className="flex-1 flex items-center justify-center gap-2">
            <button
              type="button"
              onClick={onLower}
              disabled={!canShift}
              className={clsIconBtn}
              title="Lower position"
              aria-label="Lower position"
            >
              <ChevronLeftIcon />
            </button>

            <div className={clsChip}>
              <span className="text-sm font-medium text-white/90 min-w-[44px] text-center">
                {posText}
              </span>
            </div>

            <button
              type="button"
              onClick={onRaise}
              disabled={!canShift}
              className={clsIconBtn}
              title="Raise position"
              aria-label="Raise position"
            >
              <ChevronRightIcon />
            </button>
          </div>

          {/* RIGHT: settings + focus */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenSettings}
              className={clsIconBtn}
              title="Settings"
              aria-label="Settings"
            >
              <SettingsIcon />
            </button>

            <button
              type="button"
              onClick={onEnterFocus}
              className={`${clsBtnPrimary} cursor-pointer`}
            >
              Focus
            </button>
          </div>
        </div>
      </div>
    )
  }

  // Focus mode
  return (
    <div className={`${brandedShell} px-2 py-1.5`}>
      <div className="flex items-center whitespace-nowrap">
        {/* LEFT: mode label + BT */}
        <div className="min-w-[260px] px-2 flex items-center gap-2">
          <div
            className="inline-flex items-center rounded-lg border px-3 py-1"
            style={{
              borderColor: 'rgba(159,183,193,0.28)',
              backgroundColor: 'rgba(27,42,65,0.25)',
            }}
          >
            <span className="text-base font-semibold tracking-wide text-[color:var(--brand-surface)]/90">
              {modeLabel}
            </span>
          </div>

          <button
            type="button"
            onClick={onOpenBackingTrack}
            disabled={btDisabled}
            className={clsIconBtn}
            title={btTitle}
            aria-label="Open backing tracks"
          >
            <MusicNoteIcon />
          </button>
        </div>

        {/* CENTER: arrows + position */}
        <div className="flex-1 flex items-center justify-center gap-2">
          <button
            type="button"
            onClick={onLower}
            disabled={!canShift}
            className={clsIconBtn}
            title="Lower position"
            aria-label="Lower position"
          >
            <ChevronLeftIcon />
          </button>

          <div className={clsChip}>
            <span className="text-sm font-medium text-white/85 min-w-[44px] text-center">
              {posText}
            </span>
          </div>

          <button
            type="button"
            onClick={onRaise}
            disabled={!canShift}
            className={clsIconBtn}
            title="Raise position"
            aria-label="Raise position"
          >
            <ChevronRightIcon />
          </button>
        </div>

        {/* RIGHT: exit */}
        <div className="min-w-[180px] flex justify-end px-2">
          <button
            type="button"
            onClick={onExitFocus}
            className={`${clsBtnPrimary} cursor-pointer`}
          >
            Exit Focus
          </button>
        </div>
      </div>
    </div>
  )
}
