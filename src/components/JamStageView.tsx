// src/components/JamStageView.tsx
//
// Fullscreen Visual Jam Stage (Loaded / Audite inspired):
// - Real-time Web Audio AnalyserNode + per-drum-hit reactive canvas visualizer
// - Hero centerpiece for 5-4-3-2-1 countdown, active section, bar/beat pulse & fill cue
// - Ultra-clean single-row top controls (with compact popover for extra options)
// - Discreet segmented song-section meter pinned cleanly along the bottom edge

import { useEffect, useRef, useState } from 'react'
import { drumEngine } from '../utils/drums'
import type { DailyJamBundle } from '../utils/dailyJam'
import { GENRE_PRESETS, type GenreId } from '../utils/genres'
import {
  getJamSong,
  type JamPlaybackSnapshot,
  type JamSectionRole,
} from '../utils/jamTracks'
import type { KeyName } from '../utils/keys'
import { getTuningDef, type TuningId } from '../utils/music'
import { getScaleLabel, type ScaleKey } from '../utils/scales'

export type JamStageViewProps = {
  snapshot: JamPlaybackSnapshot
  root: KeyName
  scale: ScaleKey
  tuning: TuningId
  activeDailyJam?: DailyJamBundle | null
  screenAwake?: boolean
  onTogglePauseResume: () => void
  onStopReset: () => void
  onRollDailyJam: () => void
  onGenreChange: (genreId: GenreId) => void
  onMatchNeckToGenre: (genreId: GenreId) => void
  onBpmChange: (bpm: number) => void
  onToggleBass: () => void
  onToggleLoopSection: () => void
  onToggleLoopSong: () => void
  onSelectSection: (index: number) => void
  onOpenBackingTracks: () => void
  onShowNeck: () => void
  onGoHome: () => void
}

type Rgb = readonly [number, number, number]

function getRoleRgb(role: JamSectionRole, isFillBar: boolean): Rgb {
  if (isFillBar) return [251, 191, 73]
  switch (role) {
    case 'intro':
    case 'outro':
      return [40, 211, 217]
    case 'prechorus':
      return [242, 165, 65]
    case 'chorus':
    case 'solo':
      return [251, 191, 73]
    case 'breakdown':
      return [244, 63, 94]
    case 'verse':
    default:
      return [31, 164, 169]
  }
}

function getRoleAccentText(role: JamSectionRole, isFillBar: boolean): string {
  if (isFillBar) return 'text-[#ffe09a]'
  switch (role) {
    case 'intro':
    case 'outro':
      return 'text-[#8ef5f8]'
    case 'prechorus':
      return 'text-[#ffd080]'
    case 'chorus':
    case 'solo':
      return 'text-[#ffe29e]'
    case 'breakdown':
      return 'text-rose-300'
    case 'verse':
    default:
      return 'text-[#7ef0f4]'
  }
}

function getRoleBarColor(role: JamSectionRole): string {
  switch (role) {
    case 'intro':
    case 'outro':
      return '#28d3d9'
    case 'prechorus':
      return '#f2a541'
    case 'chorus':
    case 'solo':
      return '#fbbf49'
    case 'breakdown':
      return '#f43f5e'
    case 'verse':
    default:
      return '#1fa4a9'
  }
}

function HomeIcon() {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M3 10.5 12 3l9 7.5" />
      <path d="M5 9.5V20a1 1 0 0 0 1 1h4.5v-6h3v6H18a1 1 0 0 0 1-1V9.5" />
    </svg>
  )
}

function NeckIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="2" y="6" width="20" height="12" rx="2" />
      <path d="M7 6v12M12 6v12M17 6v12" />
      <path d="M2 10h20M2 14h20" />
    </svg>
  )
}

function PlayIcon({ size = 12 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M6 4l15 8-15 8V4z" />
    </svg>
  )
}

function PauseIcon({ size = 16 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <rect x="6" y="4" width="4" height="16" rx="1.2" />
      <rect x="14" y="4" width="4" height="16" rx="1.2" />
    </svg>
  )
}

function StopIcon() {
  return (
    <svg
      width="11"
      height="11"
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <rect x="5" y="5" width="14" height="14" rx="2" />
    </svg>
  )
}

function LoopIcon({ size = 14 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M17 2l4 4-4 4" />
      <path d="M3 11V9a4 4 0 0 1 4-4h14" />
      <path d="M7 22l-4-4 4-4" />
      <path d="M21 13v2a4 4 0 0 1-4 4H3" />
    </svg>
  )
}

function SlidersIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <line x1="4" y1="6" x2="20" y2="6" />
      <line x1="4" y1="12" x2="20" y2="12" />
      <line x1="4" y1="18" x2="20" y2="18" />
      <circle cx="9" cy="6" r="2" fill="currentColor" />
      <circle cx="15" cy="12" r="2" fill="currentColor" />
      <circle cx="11" cy="18" r="2" fill="currentColor" />
    </svg>
  )
}

/**
 * Full-bleed 60fps drum-reactive visualizer canvas driven by the real Web Audio
 * AnalyserNode + isolated kick/snare/tom/cymbal visual pulse telemetry.
 */
function DrumReactiveCanvas({
  role,
  isFillBar,
  status,
  bpm,
}: {
  role: JamSectionRole
  isFillBar: boolean
  status: JamPlaybackSnapshot['status']
  bpm: number
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const targetRgbRef = useRef<Rgb>(getRoleRgb(role, isFillBar))
  const currentRgbRef = useRef<[number, number, number]>([
    ...getRoleRgb(role, isFillBar),
  ])
  const statusRef = useRef(status)
  const bpmRef = useRef(bpm)

  targetRgbRef.current = getRoleRgb(role, isFillBar)
  statusRef.current = status
  bpmRef.current = bpm

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx2d = canvas.getContext('2d')
    if (!ctx2d) return

    let rafId = 0
    let freqData: Uint8Array<ArrayBuffer> | null = null
    let shockwave = 0
    let prevKick = 0
    const smoothedBars = new Float32Array(32)

    const resize = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      const rect = canvas.getBoundingClientRect()
      const w = Math.max(1, Math.round(rect.width * dpr))
      const h = Math.max(1, Math.round(rect.height * dpr))
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w
        canvas.height = h
      }
      ctx2d.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    resize()
    window.addEventListener('resize', resize)

    const draw = (nowMs: number) => {
      const rect = canvas.getBoundingClientRect()
      const w = rect.width
      const h = rect.height
      if (w <= 0 || h <= 0) {
        rafId = window.requestAnimationFrame(draw)
        return
      }

      // Smoothly transition section theme color
      const [tr, tg, tb] = targetRgbRef.current
      const cur = currentRgbRef.current
      cur[0] += (tr - cur[0]) * 0.08
      cur[1] += (tg - cur[1]) * 0.08
      cur[2] += (tb - cur[2]) * 0.08
      const r = Math.round(cur[0])
      const g = Math.round(cur[1])
      const b = Math.round(cur[2])

      const pulse = drumEngine.getVisualPulse(nowMs)
      const analyser = drumEngine.getAnalyser()
      if (analyser) {
        if (!freqData || freqData.length !== analyser.frequencyBinCount) {
          freqData = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount))
        }
        analyser.getByteFrequencyData(freqData)
      }

      // Trigger expanding ring shockwave on kick onset
      if (pulse.kick > 0.55 && pulse.kick > prevKick + 0.14) {
        shockwave = 0.02
      }
      prevKick = pulse.kick
      if (shockwave > 0) {
        shockwave += 0.024
        if (shockwave >= 1) shockwave = 0
      }

      ctx2d.clearRect(0, 0, w, h)

      const cx = w * 0.5
      const cy = h * 0.48
      const minDim = Math.min(w, h)
      const isQuietState =
        statusRef.current === 'idle' || statusRef.current === 'paused'
      const idleBreath = isQuietState
        ? 0.06 + 0.03 * Math.sin(nowMs * 0.0018)
        : 0.08
      const energy = Math.max(idleBreath, pulse.energy)

      // 1. Center ambient stage radial glow (breathes & thumps with kick + snare)
      const haloRadius =
        minDim * (0.44 + pulse.kick * 0.22 + pulse.cymbal * 0.1)
      const halo = ctx2d.createRadialGradient(cx, cy, 8, cx, cy, haloRadius)
      halo.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${0.22 + energy * 0.24})`)
      halo.addColorStop(
        0.48,
        `rgba(${r}, ${g}, ${b}, ${0.07 + pulse.snare * 0.1})`,
      )
      halo.addColorStop(1, 'rgba(6, 11, 18, 0)')
      ctx2d.fillStyle = halo
      ctx2d.fillRect(0, 0, w, h)

      // 2. Subtle outer studio ring + kick shockwave ring
      const baseRingR = minDim * (0.31 + pulse.kick * 0.045)
      ctx2d.beginPath()
      ctx2d.arc(cx, cy, baseRingR, 0, Math.PI * 2)
      ctx2d.strokeStyle = `rgba(${r}, ${g}, ${b}, ${0.14 + pulse.snare * 0.28 + pulse.kick * 0.18})`
      ctx2d.lineWidth = 1.5 + pulse.kick * 2.5
      ctx2d.stroke()

      if (shockwave > 0) {
        const ringR = baseRingR + shockwave * minDim * 0.38
        const alpha = (1 - shockwave) * 0.42
        ctx2d.beginPath()
        ctx2d.arc(cx, cy, ringR, 0, Math.PI * 2)
        ctx2d.strokeStyle = `rgba(${r}, ${g}, ${b}, ${alpha})`
        ctx2d.lineWidth = 2.4 * (1 - shockwave * 0.6)
        ctx2d.stroke()
      }

      // 3. Symmetrical mirrored spectrum visualizer bars along lower stage horizon
      const barCount = smoothedBars.length
      const spanW = Math.min(w * 0.92, 1160)
      const halfCount = barCount
      const stepX = (spanW * 0.5) / halfCount
      const barW = Math.max(2.5, stepX * 0.52)
      const maxBarH = Math.min(h * 0.32, 140)
      const baselineY = h - 54

      const phase = (nowMs / 1000) * (bpmRef.current / 60) * Math.PI

      for (let i = 0; i < halfCount; i++) {
        const normPos = i / halfCount // 0 = center (sub/kick), 1 = outer edge (cymbals)
        let targetVal = 0

        if (freqData && !isQuietState) {
          // Map log-ish bins across 2..78 so low kick sits center and crisp cymbals shimmer outside
          const binIdx = Math.min(
            freqData.length - 1,
            Math.floor(1 + Math.pow(normPos, 1.45) * 68),
          )
          targetVal = (freqData[binIdx] ?? 0) / 255
        }

        // Blend with real drum hit pulse telemetry so hits pop crisply even on quiet speakers
        const kickShape = Math.exp(-Math.pow(normPos / 0.34, 2)) * pulse.kick
        const snareShape =
          Math.exp(-Math.pow((normPos - 0.38) / 0.28, 2)) * pulse.snare
        const tomShape =
          Math.exp(-Math.pow((normPos - 0.25) / 0.25, 2)) * pulse.tom
        const cymShape =
          Math.exp(-Math.pow((normPos - 0.78) / 0.28, 2)) * pulse.cymbal
        const pulseBoost = Math.min(
          1,
          kickShape * 0.95 +
            snareShape * 0.85 +
            tomShape * 0.75 +
            cymShape * 0.8,
        )

        const idleWave = isQuietState
          ? 0.04 + 0.03 * Math.sin(phase * 0.35 + i * 0.35)
          : 0.035

        const combined = Math.max(
          idleWave,
          Math.min(1, targetVal * 0.78 + pulseBoost * 0.65),
        )
        smoothedBars[i] += (combined - smoothedBars[i]) * 0.34

        const barH = Math.max(3, smoothedBars[i] * maxBarH)
        const alpha = 0.2 + smoothedBars[i] * 0.62

        const grad = ctx2d.createLinearGradient(
          0,
          baselineY - barH,
          0,
          baselineY,
        )
        grad.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${alpha})`)
        grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, ${alpha * 0.12})`)
        ctx2d.fillStyle = grad

        const offset = (i + 0.5) * stepX
        const rx = cx + offset - barW * 0.5
        const lx = cx - offset - barW * 0.5
        const y = baselineY - barH

        ctx2d.beginPath()
        ctx2d.roundRect(rx, y, barW, barH, 2)
        ctx2d.roundRect(lx, y, barW, barH, 2)
        ctx2d.fill()
      }

      rafId = window.requestAnimationFrame(draw)
    }

    rafId = window.requestAnimationFrame(draw)
    return () => {
      window.cancelAnimationFrame(rafId)
      window.removeEventListener('resize', resize)
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    />
  )
}

export function JamStageView({
  snapshot,
  root,
  scale,
  tuning,
  activeDailyJam = null,
  screenAwake = false,
  onTogglePauseResume,
  onStopReset,
  onRollDailyJam,
  onGenreChange,
  onMatchNeckToGenre,
  onBpmChange,
  onToggleBass,
  onToggleLoopSection,
  onToggleLoopSong,
  onSelectSection,
  onOpenBackingTracks,
  onShowNeck,
  onGoHome,
}: JamStageViewProps) {
  const [optionsOpen, setOptionsOpen] = useState(false)
  const tapTimesRef = useRef<number[]>([])

  const song = getJamSong(snapshot.genreId)
  const genrePreset = GENRE_PRESETS.find((g) => g.id === snapshot.genreId)
  const tuningDef = getTuningDef(tuning)

  const isActive = snapshot.status !== 'idle'
  const isPlaying = snapshot.status === 'playing'
  const isPaused = snapshot.status === 'paused'
  const isCountdown = snapshot.status === 'countdown'

  const neckMatchesGenre =
    genrePreset !== undefined &&
    scale === genrePreset.scale &&
    tuning === genrePreset.tuning

  const isUrgentChange =
    isPlaying &&
    snapshot.nextSectionName !== null &&
    snapshot.barsRemainingInSection === 1 &&
    (!snapshot.loopSection || snapshot.queuedSectionIndex !== null)
  const isHeadsUpChange =
    isPlaying &&
    snapshot.nextSectionName !== null &&
    snapshot.barsRemainingInSection === 2 &&
    (!snapshot.loopSection || snapshot.queuedSectionIndex !== null)

  function handleTapTempo() {
    const now = performance.now()
    const recent = tapTimesRef.current.filter((t) => now - t < 2000)
    recent.push(now)
    tapTimesRef.current = recent.slice(-5)
    if (recent.length >= 2) {
      let sum = 0
      for (let i = 1; i < recent.length; i++) {
        sum += recent[i] - recent[i - 1]
      }
      const avgMs = sum / (recent.length - 1)
      if (avgMs > 200) {
        onBpmChange(Math.round(60000 / avgMs))
      }
    }
  }

  const accentText = getRoleAccentText(snapshot.sectionRole, snapshot.isFillBar)

  return (
    <div
      className="relative h-screen w-full overflow-hidden fm-studio-bg text-white flex flex-col select-none"
      aria-label="Fullscreen Virtual Drummer Jam Stage"
    >
      {/* FULL-BLEED AUDIO-REACTIVE DRUM VISUALIZER */}
      <DrumReactiveCanvas
        role={snapshot.sectionRole}
        isFillBar={snapshot.isFillBar}
        status={snapshot.status}
        bpm={snapshot.bpm}
      />

      {/* DISCREET SINGLE-ROW TOP CONTROLS */}
      <header className="relative z-20 shrink-0 px-3 pt-2 pb-1 flex items-center justify-between gap-2">
        {/* Left: Home + Show Fretboard Neck */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onGoHome}
            title="Back to Home"
            aria-label="Back to Home"
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/12 bg-[#070d16]/75 hover:bg-white/[0.1] px-2.5 py-1.5 text-xs font-semibold text-white/80 hover:text-white backdrop-blur-md transition-colors cursor-pointer"
          >
            <HomeIcon />
            <span className="hidden md:inline">Home</span>
          </button>

          <button
            type="button"
            onClick={onShowNeck}
            title="Show interactive fretboard neck with slim jam bar"
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/12 bg-[#070d16]/75 hover:border-[color:var(--accent-root)]/50 hover:text-[#7ef0f4] px-2.5 py-1.5 text-xs font-semibold text-white/85 backdrop-blur-md transition-colors cursor-pointer whitespace-nowrap"
          >
            <NeckIcon />
            <span>Neck</span>
          </button>
        </div>

        {/* Center: Genre + Inline BPM Slider + Tap + Bass (compact single row, zero wrap!) */}
        <div className="flex items-center gap-1.5 min-w-0">
          <select
            aria-label="Virtual drummer genre"
            value={snapshot.genreId}
            onChange={(e) => onGenreChange(e.target.value as GenreId)}
            className="rounded-xl border border-white/14 bg-[#070d16]/80 px-2 py-1.5 text-xs font-bold text-white backdrop-blur-md focus:outline-none focus:ring-1 focus:ring-[color:var(--accent-root)] cursor-pointer"
          >
            {GENRE_PRESETS.map((g) => (
              <option key={g.id} value={g.id} className="bg-[#0b1320]">
                {g.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={onRollDailyJam}
            title="Roll a fresh Daily Jam (new genre, key, scale & BPM)"
            aria-label="Roll new jam"
            className="inline-flex items-center gap-1 rounded-xl border border-[color:var(--accent-character)]/40 bg-[color:var(--accent-character)]/12 hover:bg-[color:var(--accent-character)]/22 px-2 py-1.5 text-xs font-bold text-[color:var(--accent-character-glow)] backdrop-blur-md transition-colors cursor-pointer shrink-0 whitespace-nowrap"
          >
            <span aria-hidden="true">↻</span>
            <span className="hidden lg:inline">New Jam</span>
          </button>

          <div className="inline-flex items-center gap-2 rounded-xl border border-white/14 bg-[#070d16]/80 px-2.5 py-1 backdrop-blur-md">
            <span className="font-mono text-xs font-bold text-white whitespace-nowrap min-w-[52px]">
              {snapshot.bpm}{' '}
              <span className="text-[10px] text-white/45">BPM</span>
            </span>
            <input
              type="range"
              aria-label="Virtual drummer BPM slider"
              min={song.minBpm}
              max={song.maxBpm}
              step={1}
              value={snapshot.bpm}
              onChange={(e) => onBpmChange(Number(e.target.value))}
              className="w-24 sm:w-32 md:w-40 h-5 accent-[color:var(--accent-root)] cursor-pointer"
            />
            <button
              type="button"
              onClick={handleTapTempo}
              title="Tap repeatedly to set custom BPM"
              className="hidden sm:inline-flex px-1.5 py-0.5 rounded-md border border-white/12 bg-white/[0.06] hover:bg-white/[0.15] text-[10px] font-bold uppercase tracking-wider text-white/80 cursor-pointer"
            >
              Tap
            </button>
          </div>

          <button
            type="button"
            onClick={onToggleBass}
            aria-pressed={snapshot.bassEnabled}
            title={`Toggle key-locked bass root pulse (${root} ${getScaleLabel(scale)})`}
            className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-semibold backdrop-blur-md transition-all cursor-pointer whitespace-nowrap ${
              snapshot.bassEnabled
                ? 'border-[color:var(--accent-root)]/55 bg-[color:var(--accent-root)]/20 text-[#8ef5f8]'
                : 'border-white/12 bg-[#070d16]/75 text-white/55 hover:text-white/85'
            }`}
          >
            <span>Bass</span>
            <span className="font-mono font-bold">
              {snapshot.bassEnabled
                ? (snapshot.currentBassNote ?? 'ON')
                : 'OFF'}
            </span>
          </button>
        </div>

        {/* Right: Options Drawer (Reset lives cleanly inside popover when active) */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setOptionsOpen((v) => !v)}
            aria-expanded={optionsOpen}
            aria-label="Jam stage options"
            title="Fine Tempo, Repeat Song, Stop & Reset, Neck Sync & YouTube Tracks"
            className={`inline-flex items-center justify-center rounded-xl border px-2.5 py-1.5 text-xs font-semibold backdrop-blur-md transition-colors cursor-pointer ${
              optionsOpen
                ? 'border-[color:var(--accent-root)]/60 bg-[color:var(--accent-root)]/20 text-[#8ef5f8]'
                : 'border-white/12 bg-[#070d16]/75 text-white/75 hover:text-white'
            }`}
          >
            <SlidersIcon />
          </button>
        </div>
      </header>

      {/* COMPACT FLOATING OPTIONS POPOVER (zero stage clutter!) */}
      {optionsOpen ? (
        <div
          role="region"
          aria-label="Jam options panel"
          className="absolute right-3 top-14 z-30 w-72 rounded-2xl border border-white/16 bg-[#08111e]/95 p-3 shadow-[0_18px_48px_rgba(0,0,0,0.65)] backdrop-blur-xl flex flex-col gap-2.5"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-widest text-white/60">
              Jam Controls
            </span>
            <button
              type="button"
              onClick={() => setOptionsOpen(false)}
              className="text-xs text-white/55 hover:text-white px-1 cursor-pointer"
              aria-label="Close options"
            >
              ✕
            </button>
          </div>

          <div className="flex items-center justify-between gap-2 text-xs text-white/75">
            <span>Fine Tempo</span>
            <div className="inline-flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onBpmChange(snapshot.bpm - 5)}
                className="px-2 py-1 rounded-lg border border-white/12 bg-white/[0.06] hover:bg-white/[0.14] font-mono text-[11px] font-bold text-white cursor-pointer"
              >
                −5
              </button>
              <span className="font-mono font-bold text-white min-w-[56px] text-center">
                {snapshot.bpm} BPM
              </span>
              <button
                type="button"
                onClick={() => onBpmChange(snapshot.bpm + 5)}
                className="px-2 py-1 rounded-lg border border-white/12 bg-white/[0.06] hover:bg-white/[0.14] font-mono text-[11px] font-bold text-white cursor-pointer"
              >
                +5
              </button>
            </div>
          </div>

          {isActive ? (
            <button
              type="button"
              onClick={() => {
                onStopReset()
                setOptionsOpen(false)
              }}
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-rose-400/55 bg-rose-500/20 hover:bg-rose-500/30 px-2.5 py-1.5 text-xs font-bold text-rose-100 cursor-pointer"
            >
              <StopIcon />
              <span>Stop &amp; Reset to Intro</span>
            </button>
          ) : null}

          <button
            type="button"
            onClick={() => {
              onRollDailyJam()
              setOptionsOpen(false)
            }}
            className="w-full rounded-xl border border-[color:var(--accent-character)]/45 bg-[color:var(--accent-character)]/14 hover:bg-[color:var(--accent-character)]/24 px-2.5 py-1.5 text-xs font-semibold text-[color:var(--accent-character-glow)] cursor-pointer"
          >
            ↻ Roll New Daily Jam
          </button>

          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={handleTapTempo}
              className="flex-1 rounded-xl border border-white/14 bg-white/[0.06] hover:bg-white/[0.12] px-2.5 py-1.5 text-xs font-semibold text-white cursor-pointer"
            >
              Tap Tempo
            </button>

            <button
              type="button"
              onClick={onToggleLoopSong}
              aria-pressed={snapshot.loopSong}
              className={`flex-1 rounded-xl border px-2.5 py-1.5 text-xs font-semibold cursor-pointer ${
                snapshot.loopSong
                  ? 'border-[color:var(--accent-root)]/50 bg-[color:var(--accent-root)]/18 text-[#7ef0f4]'
                  : 'border-white/12 bg-white/[0.05] text-white/60'
              }`}
            >
              Repeat Song: {snapshot.loopSong ? 'ON' : 'OFF'}
            </button>
          </div>

          {!neckMatchesGenre && genrePreset ? (
            <button
              type="button"
              onClick={() => onMatchNeckToGenre(genrePreset.id)}
              className="w-full rounded-xl border border-[color:var(--accent-character)]/50 bg-[color:var(--accent-character)]/16 hover:bg-[color:var(--accent-character)]/24 px-2.5 py-1.5 text-xs font-semibold text-[color:var(--accent-character-glow)] cursor-pointer"
            >
              Sync Key &amp; Neck ({genrePreset.badge})
            </button>
          ) : null}

          <button
            type="button"
            onClick={() => {
              setOptionsOpen(false)
              onOpenBackingTracks()
            }}
            className="w-full rounded-xl border border-white/14 bg-white/[0.06] hover:bg-white/[0.12] px-2.5 py-1.5 text-xs font-semibold text-white/85 cursor-pointer"
          >
            Curated YouTube Backing Tracks ↗
          </button>

          <div className="flex items-center justify-between border-t border-white/10 pt-2 text-[11px] text-white/60">
            <span>Screen Wake Lock</span>
            <span
              className={`font-mono font-semibold ${
                screenAwake ? 'text-[#7ef0f4]' : 'text-white/45'
              }`}
            >
              {screenAwake ? '● Keeping Awake' : 'Standby'}
            </span>
          </div>
        </div>
      ) : null}

      {/* HERO CENTERPIECE STAGE (HUGE SUBTLE LEFT/RIGHT TOUCH HOTSPOTS + CENTER TAP PAUSE/RESUME) */}
      <main
        onClick={() => {
          if (optionsOpen) {
            setOptionsOpen(false)
            return
          }
          onTogglePauseResume()
        }}
        title={
          isPlaying
            ? 'Tap anywhere in center or left zone to pause'
            : isPaused
              ? 'Tap anywhere in center or left zone to resume'
              : 'Tap anywhere in center or left zone to start jam'
        }
        className="relative z-10 flex-1 min-h-0 flex flex-col items-center justify-center px-24 sm:px-36 text-center cursor-pointer"
      >
        {/* HUGE SUBTLE LEFT TOUCH HOTSPOT (~34% width, full stage height): PAUSE / RESUME / PLAY */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            if (optionsOpen) {
              setOptionsOpen(false)
              return
            }
            onTogglePauseResume()
          }}
          aria-label={
            isPlaying
              ? 'Pause jam'
              : isPaused
                ? 'Resume jam'
                : isCountdown
                  ? 'Cancel countdown'
                  : 'Play jam'
          }
          className={`group absolute left-0 inset-y-1 z-20 w-[34%] rounded-r-3xl border-r flex items-center justify-start pl-5 sm:pl-9 transition-all cursor-pointer focus-visible:outline-none ${
            isPaused
              ? 'border-[#3ce2e8]/30 bg-gradient-to-r from-[#1fa4a9]/18 via-[#1fa4a9]/6 to-transparent text-[#9cf7fa]'
              : isPlaying
                ? 'border-white/[0.04] bg-gradient-to-r from-[#070e19]/22 via-transparent to-transparent text-white/50 hover:border-white/[0.1] hover:from-[#070e19]/45 hover:text-white/90 active:from-[#1fa4a9]/15'
                : 'border-[#3ce2e8]/15 bg-gradient-to-r from-[#1fa4a9]/10 via-transparent to-transparent text-[#8ef5f8]/80 hover:border-[#3ce2e8]/30 hover:from-[#1fa4a9]/18'
          }`}
        >
          <span className="flex flex-col items-center justify-center gap-1.5 rounded-2xl border border-white/[0.06] bg-[#070e19]/25 px-3.5 py-3 backdrop-blur-[2px] group-hover:border-white/15 group-hover:bg-[#070e19]/45 transition-all">
            {isPlaying || isCountdown ? (
              <PauseIcon size={20} />
            ) : (
              <PlayIcon size={19} />
            )}
            <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider leading-tight">
              {isPlaying
                ? 'Pause'
                : isPaused
                  ? 'Resume'
                  : isCountdown
                    ? 'Cancel'
                    : 'Play'}
            </span>
          </span>
        </button>

        {/* HUGE SUBTLE RIGHT TOUCH HOTSPOT (~34% width, full stage height): LOOP SECTION */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            if (optionsOpen) setOptionsOpen(false)
            onToggleLoopSection()
          }}
          aria-pressed={snapshot.loopSection}
          aria-label={
            snapshot.loopSection
              ? `Unlock loop on ${snapshot.sectionName} to flow into next section`
              : `Hold loop on ${snapshot.sectionName}`
          }
          title={
            snapshot.loopSection
              ? 'Tap right side to unloop — drummer will finish this section and flow naturally into the next'
              : 'Tap right side to hold loop on the current section'
          }
          className={`group absolute right-0 inset-y-1 z-20 w-[34%] rounded-l-3xl border-l flex items-center justify-end pr-5 sm:pr-9 transition-all cursor-pointer focus-visible:outline-none ${
            snapshot.loopSection
              ? 'border-[color:var(--accent-character-glow)]/40 bg-gradient-to-l from-[color:var(--accent-character)]/20 via-[color:var(--accent-character)]/7 to-transparent text-[#ffe29e]'
              : 'border-white/[0.04] bg-gradient-to-l from-[#070e19]/22 via-transparent to-transparent text-white/50 hover:border-white/[0.1] hover:from-[#070e19]/45 hover:text-white/90 active:from-[color:var(--accent-character)]/15'
          }`}
        >
          <span
            className={`flex flex-col items-center justify-center gap-1 rounded-2xl border px-3 py-3 backdrop-blur-[2px] transition-all max-w-[92px] ${
              snapshot.loopSection
                ? 'border-[color:var(--accent-character-glow)]/55 bg-[color:var(--accent-character)]/20 shadow-[0_0_24px_rgba(251,191,73,0.25)]'
                : 'border-white/[0.06] bg-[#070e19]/25 group-hover:border-white/15 group-hover:bg-[#070e19]/45'
            }`}
          >
            <LoopIcon size={19} />
            <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider leading-tight text-center">
              {snapshot.loopSection ? 'Looping' : 'Loop'}
            </span>
            <span className="text-[9px] font-mono opacity-75 truncate max-w-full">
              {snapshot.loopSection ? snapshot.sectionName : 'Section'}
            </span>
          </span>
        </button>

        {isCountdown && snapshot.countdownNumber !== null ? (
          <div
            role="status"
            aria-live="assertive"
            className="flex flex-col items-center"
          >
            <span className="text-[11px] sm:text-xs font-bold uppercase tracking-[0.28em] text-white/65">
              Get Ready · {genrePreset?.name ?? song.title} · {snapshot.bpm} BPM
            </span>

            <div
              key={snapshot.countdownNumber}
              className={`mt-1 text-8xl sm:text-9xl font-mono font-black leading-none tracking-tight ${
                snapshot.countdownNumber === 1
                  ? 'text-[color:var(--accent-character-glow)] drop-shadow-[0_0_32px_rgba(251,191,73,0.7)]'
                  : 'text-[#8ef6fa] drop-shadow-[0_0_28px_rgba(40,211,217,0.6)]'
              }`}
            >
              {snapshot.countdownNumber}
            </div>

            <div className="mt-2 inline-flex items-center gap-2 rounded-full border border-white/14 bg-[#070e19]/70 px-3.5 py-1 text-xs font-semibold text-white/80 backdrop-blur-md">
              <span className="font-mono text-[#7ef0f4]">
                NEXT: {snapshot.sectionName.toUpperCase()} (
                {snapshot.totalBarsInSection} bars)
              </span>
              <span className="hidden sm:inline text-white/55">
                · {snapshot.sectionCue}
              </span>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center max-w-2xl">
            {/* Genre + Daily Jam / Key Context Kicker */}
            <div className="inline-flex items-center gap-2 text-[11px] sm:text-xs font-semibold uppercase tracking-[0.2em] text-white/55 flex-wrap justify-center">
              {activeDailyJam ? (
                <>
                  <span className="text-[color:var(--accent-character-glow)]">
                    Daily Jam: {activeDailyJam.title}
                  </span>
                  <span className="opacity-40">·</span>
                </>
              ) : (
                <>
                  <span>{genrePreset?.name ?? song.title}</span>
                  <span className="opacity-40">·</span>
                </>
              )}
              <span className="font-mono text-white/75">
                {root} {getScaleLabel(scale)} ({tuningDef.shortLabel})
              </span>
            </div>

            {/* GIANT ACTIVE SECTION NAME */}
            <h1
              className={`mt-1 text-4xl sm:text-6xl lg:text-7xl font-black uppercase tracking-tight leading-none transition-all duration-200 ${accentText} ${
                isPaused ? 'opacity-65' : ''
              } drop-shadow-[0_4px_24px_rgba(0,0,0,0.65)]`}
            >
              {snapshot.sectionName}
            </h1>

            {/* BAR COUNTER + 4 LIVE BEAT PULSES + LIVE BASS ROOT */}
            <div className="mt-2.5 sm:mt-3.5 flex items-center justify-center gap-3 flex-wrap">
              <span className="font-mono text-sm sm:text-base font-bold text-white/90 tracking-wide">
                BAR {snapshot.barInSection}
                <span className="text-white/40">
                  /{snapshot.totalBarsInSection}
                </span>
              </span>

              <div
                className="inline-flex items-center gap-1.5"
                aria-label={`Beat ${snapshot.beatInBar} of 4`}
              >
                {[1, 2, 3, 4].map((b) => {
                  const lit = isPlaying && snapshot.beatInBar === b
                  const isOne = b === 1
                  return (
                    <span
                      key={b}
                      className={`inline-flex items-center justify-center rounded-full font-mono text-[10px] font-bold transition-all duration-75 ${
                        isOne ? 'w-5 h-5' : 'w-4 h-4'
                      } ${
                        lit
                          ? snapshot.isFillBar
                            ? 'bg-[color:var(--accent-character-glow)] text-[#09101a] scale-125 shadow-[0_0_16px_rgba(251,191,73,0.9)]'
                            : isOne
                              ? 'bg-[#28d3d9] text-[#051218] scale-125 shadow-[0_0_16px_rgba(40,211,217,0.85)]'
                              : 'bg-white text-[#08101a] scale-110 shadow-[0_0_12px_rgba(255,255,255,0.6)]'
                          : 'bg-white/12 text-white/40'
                      }`}
                    >
                      {b}
                    </span>
                  )
                })}
              </div>

              {snapshot.bassEnabled && snapshot.currentBassNote ? (
                <span className="rounded-full border border-[color:var(--accent-root)]/40 bg-[color:var(--accent-root)]/15 px-2.5 py-0.5 font-mono text-xs font-bold text-[#8ef5f8]">
                  {snapshot.currentBassNote}{' '}
                  <span className="opacity-70">
                    ({snapshot.currentBassInterval ?? 'R'})
                  </span>
                </span>
              ) : null}
            </div>

            {/* GUITARIST FEEL CUE */}
            <p className="mt-1.5 text-xs sm:text-sm text-white/60">
              {snapshot.sectionCue}
            </p>

            {/* UPCOMING TRANSITION / FILL ALERT OR START / PAUSED CTA */}
            <div className="relative z-30 mt-3 sm:mt-4">
              {!isActive ? (
                <div className="flex items-center justify-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      onTogglePauseResume()
                    }}
                    className="inline-flex items-center gap-2 rounded-full border border-[#3ce2e8]/55 bg-gradient-to-b from-[#2cd4da] to-[#1aa3a8] px-5 py-2 text-xs sm:text-sm font-extrabold text-[#041418] shadow-[0_8px_28px_rgba(40,211,217,0.38)] hover:brightness-105 transition-all cursor-pointer"
                  >
                    <PlayIcon />
                    <span>Start Jam (5-4-3-2-1)</span>
                  </button>

                  {!neckMatchesGenre && genrePreset ? (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        onMatchNeckToGenre(genrePreset.id)
                      }}
                      className="rounded-full border border-[color:var(--accent-character)]/50 bg-[color:var(--accent-character)]/14 hover:bg-[color:var(--accent-character)]/24 px-3.5 py-2 text-xs font-semibold text-[color:var(--accent-character-glow)] transition-colors cursor-pointer"
                    >
                      Sync Neck ({genrePreset.badge})
                    </button>
                  ) : null}
                </div>
              ) : isPaused ? (
                <div
                  role="status"
                  aria-live="polite"
                  className="inline-flex items-center gap-2 rounded-full border border-[#3ce2e8]/60 bg-[#1fa4a9]/20 px-4 py-1.5 text-xs sm:text-sm font-bold text-[#9cf7fa] shadow-[0_0_24px_rgba(40,211,217,0.28)] backdrop-blur-md"
                >
                  <PlayIcon size={11} />
                  <span>Paused · Tap center to resume</span>
                </div>
              ) : (
                <div
                  role="status"
                  aria-live="polite"
                  className={`inline-flex items-center gap-2 rounded-full border px-4 py-1 text-xs sm:text-sm font-bold backdrop-blur-md transition-all ${
                    isUrgentChange
                      ? 'border-[color:var(--accent-character-glow)] bg-[color:var(--accent-character)]/30 text-[#ffe4a3] shadow-[0_0_24px_rgba(251,191,73,0.45)] animate-pulse'
                      : isHeadsUpChange
                        ? 'border-[color:var(--accent-character)]/65 bg-[color:var(--accent-character)]/18 text-[color:var(--accent-character-glow)]'
                        : snapshot.loopSection
                          ? 'border-[color:var(--accent-character)]/55 bg-[color:var(--accent-character)]/16 text-[color:var(--accent-character-glow)]'
                          : 'border-white/12 bg-[#070e1a]/65 text-white/75'
                  }`}
                >
                  {isUrgentChange ? (
                    <>
                      <span className="rounded-full bg-[color:var(--accent-character-glow)] px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-[#08101a]">
                        FILL!
                      </span>
                      <span>{snapshot.nextSectionName} — NEXT BAR</span>
                    </>
                  ) : isHeadsUpChange ? (
                    <>
                      <span className="text-[10px] uppercase tracking-widest opacity-85">
                        Heads Up
                      </span>
                      <span>{snapshot.nextSectionName} in 2 bars</span>
                    </>
                  ) : snapshot.loopSection ? (
                    <>
                      <span className="text-[10px] uppercase tracking-widest opacity-85">
                        Loop Held
                      </span>
                      <span>{snapshot.sectionName} · unloop to continue</span>
                    </>
                  ) : (
                    <>
                      <span className="text-[10px] uppercase tracking-widest text-white/45">
                        Up Next
                      </span>
                      <span>
                        {snapshot.nextSectionName ?? 'End'}
                        {snapshot.nextSectionName !== 'End'
                          ? ` · ${snapshot.barsRemainingInSection} bars`
                          : ''}
                      </span>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      {/* DISCREET SEGMENTED SONG-SECTION METER ALONG THE BOTTOM EDGE */}
      <footer
        aria-label="Song section progress meter"
        className="relative z-20 shrink-0 px-3 sm:px-5 pb-2.5 pt-1"
      >
        <div className="mx-auto max-w-5xl flex items-end gap-1.5">
          {song.sections.map((sec, idx) => {
            const isCurrent = idx === snapshot.sectionIndex
            const isPast =
              (isPlaying || isPaused) && idx < snapshot.sectionIndex
            const isQueued = idx === snapshot.queuedSectionIndex
            const barColor = getRoleBarColor(sec.role)

            const fillPct = isCurrent
              ? isPlaying || isPaused
                ? Math.min(
                    100,
                    Math.round(
                      (((snapshot.barInSection - 1) * 4 + snapshot.beatInBar) /
                        (sec.bars * 4)) *
                        100,
                    ),
                  )
                : 18
              : isPast
                ? 100
                : 0

            return (
              <button
                key={sec.id}
                type="button"
                onClick={() => onSelectSection(idx)}
                style={{ flexGrow: sec.bars }}
                title={
                  isActive
                    ? `Jump to ${sec.name} (${sec.bars} bars) on next bar`
                    : `Start at ${sec.name} (${sec.bars} bars)`
                }
                className="group min-w-0 flex flex-col gap-1 text-left cursor-pointer focus-visible:outline-none"
              >
                <div className="flex items-center justify-between gap-1 px-0.5">
                  <span
                    className={`text-[10px] sm:text-[11px] font-bold uppercase tracking-wider truncate transition-colors ${
                      isCurrent
                        ? 'text-white'
                        : isQueued
                          ? 'text-[color:var(--accent-character-glow)]'
                          : 'text-white/45 group-hover:text-white/80'
                    }`}
                  >
                    {sec.shortName}
                  </span>
                  <span
                    className={`hidden sm:inline font-mono text-[9px] shrink-0 ${
                      isQueued
                        ? 'text-[color:var(--accent-character-glow)] font-bold'
                        : isCurrent
                          ? 'text-white/75'
                          : 'text-white/30'
                    }`}
                  >
                    {isQueued ? 'NEXT' : `${sec.bars}b`}
                  </span>
                </div>

                {/* Discreet proportional progress track */}
                <div
                  className={`relative h-2 w-full overflow-hidden rounded-full transition-all ${
                    isCurrent
                      ? 'bg-white/18 ring-1 ring-white/25'
                      : isQueued
                        ? 'bg-[color:var(--accent-character)]/25 ring-1 ring-[color:var(--accent-character-glow)]/70'
                        : 'bg-white/10 group-hover:bg-white/18'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className="absolute inset-y-0 left-0 rounded-full transition-all duration-150"
                    style={{
                      width: `${fillPct}%`,
                      backgroundColor: barColor,
                      opacity: isPast ? 0.45 : 1,
                      boxShadow: isCurrent ? `0 0 12px ${barColor}` : 'none',
                    }}
                  />
                </div>
              </button>
            )
          })}
        </div>
      </footer>
    </div>
  )
}
