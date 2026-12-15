// src/components/BackingTrackDialog.tsx

import type { BackingTrack } from '../utils/backingTracks'
import { Modal } from './Modal'

export type BackingTrackDialogProps = {
  open: boolean
  title: string
  tracks: BackingTrack[]
  onClose: () => void
  onOpenTrack: (url: string) => void
  clsBtn: string
}

export function BackingTrackDialog({
  open,
  title,
  tracks,
  onClose,
  onOpenTrack,
  clsBtn,
}: BackingTrackDialogProps) {
  return (
    <Modal
      open={open}
      title={title}
      subtitle="Opens YouTube in a new tab or app."
      size="lg"
      onClose={onClose}
      clsBtn={clsBtn}
      footer={
        <>
          <span>Curated &amp; Elevated Jam Tracks</span>
          <span>Press Esc to close</span>
        </>
      }
    >
      <div className="flex-1 min-h-0 overflow-y-auto space-y-2 pr-0.5">
        {tracks.length === 0 ? (
          <div className="rounded-lg border border-white/15 bg-white/5 p-3 text-sm text-white/80">
            Backing tracks are unavailable for this selection at the moment.
          </div>
        ) : (
          tracks.map((t) => {
            const playable = !!t.url && t.kind !== 'placeholder'

            if (!playable) {
              return (
                <div
                  key={t.id}
                  className="w-full rounded-lg border border-white/15 bg-white/[0.04] px-3.5 py-2.5 opacity-65"
                >
                  <div className="font-medium text-sm text-white/80">
                    {t.title}
                  </div>
                  <div className="mt-0.5 text-xs text-white/50">
                    {t.style ?? 'Info'}
                  </div>
                </div>
              )
            }

            return (
              <button
                key={t.id}
                type="button"
                onClick={() => onOpenTrack(t.url)}
                className="w-full text-left rounded-lg border border-white/15 bg-white/[0.05] hover:bg-white/[0.11] hover:border-white/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--accent-root)] transition-colors px-3.5 py-2.5 cursor-pointer"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="font-semibold text-sm text-white/95">
                    {t.title}
                  </div>
                  <span className="shrink-0 text-xs text-[color:var(--accent-root)] font-medium">
                    Open ↗
                  </span>
                </div>
                <div className="mt-0.5 text-xs text-white/60">
                  {t.style ? <span className="mr-2">{t.style}</span> : null}
                  {typeof t.bpm === 'number' ? <span>{t.bpm} BPM</span> : null}
                </div>
              </button>
            )
          })
        )}
      </div>
    </Modal>
  )
}
