// src/components/BackingTrackDialog.tsx

import type { BackingTrack } from '../utils/backingTracks'
import { DRUM_GROOVES, type DrumGrooveId } from '../utils/drums'
import { Modal } from './Modal'

export type BackingTrackDialogProps = {
  open: boolean
  title: string
  tracks: BackingTrack[]
  drumJamPlaying: boolean
  drumGroove: DrumGrooveId
  drumJamBpm: number
  onToggleDrumJam: () => void
  onDrumGrooveChange: (groove: DrumGrooveId) => void
  onDrumJamBpmChange: (bpm: number) => void
  onOpenVirtualDrummer?: () => void
  onClose: () => void
  onOpenTrack: (url: string) => void
  clsBtn: string
}

export function BackingTrackDialog({
  open,
  title,
  tracks,
  drumJamPlaying,
  drumGroove,
  drumJamBpm,
  onToggleDrumJam,
  onDrumGrooveChange,
  onDrumJamBpmChange,
  onOpenVirtualDrummer,
  onClose,
  onOpenTrack,
  clsBtn,
}: BackingTrackDialogProps) {
  return (
    <Modal
      open={open}
      title={title}
      subtitle="Jam over the built-in studio drum kit or open curated YouTube backing tracks."
      size="lg"
      compact
      onClose={onClose}
      clsBtn={clsBtn}
      footer={
        <>
          <span>Built-In Drum Kit + Curated Jam Tracks</span>
          <span>Press Esc to close</span>
        </>
      }
    >
      {/* Virtual Drummer Song-Arrangement Spotlight */}
      {onOpenVirtualDrummer ? (
        <div className="shrink-0 mb-2.5 rounded-xl border border-[color:var(--accent-character)]/45 bg-[color:var(--accent-character)]/[0.1] p-3 flex items-center justify-between gap-3 flex-wrap">
          <div className="min-w-0">
            <div className="text-xs font-bold uppercase tracking-wider text-[color:var(--accent-character-glow)]">
              Virtual Drummer Jam Track (Full Song Arrangements)
            </div>
            <div className="text-[11px] text-white/70">
              5-4-3-2-1 countdown, slow-building Intro, Verse, Pre-Chorus,
              Chorus, Breakdown, drum fills &amp; key-locked bass docked below
              the neck.
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenVirtualDrummer}
            className="px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-all shrink-0 border border-[#3ce2e8]/45 bg-gradient-to-b from-[#2cd4da] to-[#1aa3a8] text-[#041418]"
          >
            Open Jam Stage →
          </button>
        </div>
      ) : null}

      {/* Built-In Standalone Studio Drum Kit Jammer */}
      <div className="shrink-0 mb-3 rounded-xl border border-[color:var(--accent-root)]/35 bg-[color:var(--accent-root)]/[0.08] p-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-[#7ef0f4]">
              🥁 Built-In Studio Drum Kit
            </div>
            <div className="text-[11px] text-white/60">
              Stays playing after you close this modal so you can jam freely
              over the fretboard.
            </div>
          </div>

          <button
            type="button"
            onClick={onToggleDrumJam}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-all shrink-0 border ${
              drumJamPlaying
                ? 'border-[color:var(--accent-character)]/60 bg-[color:var(--accent-character)]/25 text-[color:var(--accent-character-glow)]'
                : 'border-[#3ce2e8]/35 bg-gradient-to-b from-[#2cd4da] to-[#1aa3a8] text-[#041418]'
            }`}
          >
            {drumJamPlaying ? '■ Stop Drums' : '▶ Start Drums'}
          </button>
        </div>

        <div className="mt-2.5 flex items-center gap-3 flex-wrap">
          <label className="flex items-center gap-2 text-xs text-white/75">
            <span>Groove</span>
            <select
              aria-label="Standalone drum groove"
              value={drumGroove}
              onChange={(e) =>
                onDrumGrooveChange(e.target.value as DrumGrooveId)
              }
              className="bg-[#070d16] text-white text-xs font-semibold border border-white/16 rounded-lg px-2 py-1 cursor-pointer"
            >
              {DRUM_GROOVES.map((g) => (
                <option key={g.id} value={g.id} className="bg-[#0b1320]">
                  {g.label}
                </option>
              ))}
            </select>
          </label>

          <label className="flex items-center gap-2 text-xs text-white/75 flex-1 min-w-[180px]">
            <span className="font-mono font-semibold text-white min-w-[58px]">
              {drumJamBpm} BPM
            </span>
            <input
              type="range"
              aria-label="Drum jam BPM"
              min={60}
              max={200}
              step={2}
              value={drumJamBpm}
              onChange={(e) => onDrumJamBpmChange(Number(e.target.value))}
              className="flex-1 accent-[color:var(--accent-root)] cursor-pointer"
            />
          </label>
        </div>
      </div>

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
