// src/components/Fretboard.tsx

import { useMemo } from 'react'
import {
  DISPLAY_STRING_LABELS,
  STANDARD_TUNING_MIDI,
  getScaleData,
} from '../utils/music'
import { computePatternPositions } from '../utils/patterns'
import type { LabelType } from '../utils/storage'

export interface FretboardProps {
  root: string
  scale: string
  frets?: number
  labelType: LabelType
  theme: 'dark' | 'light'
  patternEnabled: boolean
  patternOffset: number
  showCharacteristic?: boolean
  height?: number | string
}

const SINGLE_INLAY_FRETS = new Set([3, 5, 7, 9, 15, 17, 19, 21])
const DOUBLE_INLAY_FRETS = new Set([12, 24])
const MARKER_FRETS = new Set([3, 5, 7, 9, 12, 15, 17, 19, 21, 24])

const DISPLAY_OPEN_MIDIS = STANDARD_TUNING_MIDI.slice().reverse()

function getDotSizeClass(frets: number, isInPattern: boolean): string {
  if (frets > 20) {
    return isInPattern
      ? 'w-[26px] h-[26px] text-[10px]'
      : 'w-[22px] h-[22px] text-[10px]'
  }
  if (frets > 15) {
    return isInPattern
      ? 'w-[30px] h-[30px] text-[11px]'
      : 'w-[26px] h-[26px] text-[10px]'
  }
  return isInPattern ? 'w-9 h-9 text-xs' : 'w-7 h-7 text-[11px]'
}

export default function Fretboard({
  root,
  scale,
  frets = 20,
  labelType,
  theme,
  patternEnabled,
  patternOffset,
  showCharacteristic = true,
  height = '100%',
}: FretboardProps) {
  const scaleData = useMemo(() => getScaleData(root, scale), [root, scale])

  const pattern = useMemo(() => {
    if (!patternEnabled) return null
    return computePatternPositions({
      root,
      scale,
      frets,
      offset: patternOffset,
    })
  }, [patternEnabled, root, scale, frets, patternOffset])

  const dark = theme === 'dark'
  const colCount = frets + 1
  const hasCharacteristic =
    showCharacteristic && scaleData.characteristicIntervals.length > 0

  return (
    <div
      className="w-full h-full flex flex-col min-h-0"
      style={{ height: typeof height === 'number' ? `${height}px` : height }}
    >
      {/* Main fretboard surface */}
      <div className="flex-1 min-h-0 flex items-stretch">
        {/* Left string-name gutter (separate from open-string scale notes) */}
        <div
          className="w-7 shrink-0 grid pr-1.5 select-none"
          style={{ gridTemplateRows: 'repeat(6, 1fr)' }}
          aria-hidden="true"
        >
          {DISPLAY_STRING_LABELS.map((stringLabel, idx) => (
            <div
              key={`${stringLabel}-${idx}`}
              className="flex items-center justify-end text-xs font-mono font-semibold text-white/45"
            >
              {stringLabel}
            </div>
          ))}
        </div>

        {/* Neck area: strings + frets + inlays + note dots */}
        <div className="relative flex-1 min-w-0 h-full">
          {/* Subtle wood/fingerboard backing for fretted region (columns 1..frets) */}
          <div
            className="pointer-events-none absolute top-0 bottom-0 right-0 rounded-r-lg border-y border-r"
            style={{
              left: `${(1 / colCount) * 100}%`,
              backgroundColor: dark
                ? 'rgba(255, 255, 255, 0.025)'
                : 'rgba(27, 42, 65, 0.04)',
              borderColor: dark
                ? 'rgba(159, 183, 193, 0.12)'
                : 'rgba(27, 42, 65, 0.14)',
            }}
          />

          {/* Fretboard inlays (single at 3,5,7,9,15,17,19,21; double at 12,24) */}
          <div className="pointer-events-none absolute inset-0">
            {Array.from({ length: colCount }, (_, fret) => {
              if (fret === 0) return null
              const isSingle = SINGLE_INLAY_FRETS.has(fret)
              const isDouble = DOUBLE_INLAY_FRETS.has(fret)
              if (!isSingle && !isDouble) return null

              const centerPct = ((fret + 0.5) / colCount) * 100
              const inlayColor = dark
                ? 'rgba(244, 247, 248, 0.16)'
                : 'rgba(27, 42, 65, 0.16)'

              if (isSingle) {
                return (
                  <div
                    key={`inlay-${fret}`}
                    className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-3 h-3 rounded-full"
                    style={{
                      left: `${centerPct}%`,
                      backgroundColor: inlayColor,
                    }}
                  />
                )
              }

              return (
                <div
                  key={`inlay-${fret}`}
                  className="absolute inset-y-0 -translate-x-1/2"
                  style={{ left: `${centerPct}%` }}
                >
                  <div
                    className="absolute top-[33.33%] -translate-x-1/2 -translate-y-1/2 w-3 h-3 rounded-full"
                    style={{ backgroundColor: inlayColor }}
                  />
                  <div
                    className="absolute top-[66.67%] -translate-x-1/2 -translate-y-1/2 w-3 h-3 rounded-full"
                    style={{ backgroundColor: inlayColor }}
                  />
                </div>
              )
            })}
          </div>

          {/* String lines (slightly thicker toward low E) */}
          <div
            className="pointer-events-none absolute inset-0 grid"
            style={{ gridTemplateRows: 'repeat(6, 1fr)' }}
          >
            {Array.from({ length: 6 }).map((_, sIdx) => {
              const thickness = 1 + sIdx * 0.28
              return (
                <div key={sIdx} className="relative">
                  <div
                    className="absolute left-0 right-0 top-1/2 -translate-y-1/2"
                    style={{
                      height: `${thickness.toFixed(2)}px`,
                      background: dark
                        ? 'rgba(159, 183, 193, 0.30)'
                        : 'rgba(27, 42, 65, 0.22)',
                    }}
                  />
                </div>
              )
            })}
          </div>

          {/* Nut & fret wires */}
          <div className="pointer-events-none absolute inset-0">
            {Array.from({ length: colCount }, (_, fret) => {
              if (fret === 0) return null

              const isNut = fret === 1
              const isOctave = fret === 12 || fret === 24
              const leftPct = (fret / colCount) * 100
              const widthPx = isNut ? 4 : isOctave ? 2 : 1

              const bg = isNut
                ? dark
                  ? 'rgba(244, 247, 248, 0.78)'
                  : 'rgba(27, 42, 65, 0.68)'
                : isOctave
                  ? dark
                    ? 'rgba(159, 183, 193, 0.42)'
                    : 'rgba(27, 42, 65, 0.36)'
                  : dark
                    ? 'rgba(159, 183, 193, 0.22)'
                    : 'rgba(27, 42, 65, 0.18)'

              return (
                <div
                  key={`wire-${fret}`}
                  style={{
                    position: 'absolute',
                    top: 0,
                    bottom: 0,
                    left: `${leftPct}%`,
                    width: `${widthPx}px`,
                    transform: 'translateX(-50%)',
                    background: bg,
                  }}
                />
              )
            })}
          </div>

          {/* Note dots grid */}
          <div
            className="grid w-full h-full"
            style={{
              gridTemplateColumns: `repeat(${colCount}, minmax(0, 1fr))`,
              gridTemplateRows: 'repeat(6, 1fr)',
            }}
          >
            {DISPLAY_OPEN_MIDIS.map((openMidi, sIdx) => {
              const stringLabel = DISPLAY_STRING_LABELS[sIdx]
              const patternFrets = pattern?.fretsByDisplayString[sIdx]

              return Array.from({ length: colCount }, (_, fret) => {
                const cellChroma = (openMidi + fret) % 12
                const tone = scaleData.byChroma.get(cellChroma)

                if (!tone) {
                  return <div key={`${sIdx}-${fret}`} />
                }

                const isInPattern = patternEnabled
                  ? (patternFrets?.includes(fret) ?? false)
                  : true

                const isRoot = tone.isRoot
                const isChar = showCharacteristic && tone.isCharacteristic
                const label =
                  labelType === 'interval' ? tone.interval : tone.note
                const dotSize = getDotSizeClass(frets, isInPattern)

                const dotClasses = [
                  'flex items-center justify-center rounded-full leading-none font-semibold',
                  'relative z-10 transition-transform',
                  dotSize,
                ]

                const style: React.CSSProperties = {}

                if (isInPattern) {
                  if (isRoot) {
                    dotClasses.push('text-white shadow-sm')
                    style.backgroundColor = 'var(--accent-root)'
                    style.boxShadow = '0 0 0 2px rgba(31, 164, 169, 0.28)'
                  } else if (isChar) {
                    dotClasses.push('shadow-sm')
                    style.backgroundColor = 'var(--accent-character)'
                    style.color = 'var(--text-strong)'
                    style.boxShadow = '0 0 0 2px rgba(242, 165, 65, 0.24)'
                  } else {
                    dotClasses.push('text-white')
                    style.backgroundColor = 'var(--brand-primary)'
                  }
                } else {
                  if (isRoot) {
                    dotClasses.push('border-2')
                    style.borderColor = 'rgba(31, 164, 169, 0.75)'
                    style.color = 'rgba(31, 164, 169, 0.92)'
                    style.backgroundColor = 'rgba(31, 164, 169, 0.08)'
                  } else if (isChar) {
                    dotClasses.push('border-2')
                    style.borderColor = 'rgba(242, 165, 65, 0.65)'
                    style.color = 'rgba(242, 165, 65, 0.88)'
                    style.backgroundColor = 'rgba(242, 165, 65, 0.07)'
                  } else {
                    dotClasses.push('border')
                    style.borderColor = 'rgba(159, 183, 193, 0.24)'
                    style.backgroundColor = 'rgba(255, 255, 255, 0.02)'
                    style.color = 'rgba(244, 247, 248, 0.44)'
                  }
                }

                const fretDesc = fret === 0 ? 'open' : `fret ${fret}`
                const titleText = `${tone.note} (${tone.interval}) · ${stringLabel} string, ${fretDesc}`

                return (
                  <div
                    key={`${sIdx}-${fret}`}
                    className="relative flex items-center justify-center select-none h-full"
                  >
                    <div
                      className={dotClasses.join(' ')}
                      style={style}
                      title={titleText}
                    >
                      <span>{label}</span>
                    </div>
                  </div>
                )
              })
            })}
          </div>
        </div>
      </div>

      {/* Fret numbers row */}
      <div className="flex items-center mt-1.5 select-none" aria-hidden="true">
        <div className="w-7 shrink-0" />
        <div
          className="flex-1 grid"
          style={{
            gridTemplateColumns: `repeat(${colCount}, minmax(0, 1fr))`,
          }}
        >
          {Array.from({ length: colCount }, (_, fret) => {
            const isOctave = DOUBLE_INLAY_FRETS.has(fret)
            const isMarker = MARKER_FRETS.has(fret)
            return (
              <div
                key={`num-${fret}`}
                className={`text-center font-mono text-[11px] leading-none ${
                  fret === 0
                    ? 'text-white/45'
                    : isOctave
                      ? 'text-[color:var(--accent-root)] font-bold'
                      : isMarker
                        ? 'text-white/75 font-semibold'
                        : 'text-white/30'
                }`}
              >
                {fret === 0 ? 'O' : fret}
              </div>
            )
          })}
        </div>
      </div>

      {/* Compact Scale Formula + Legend strip */}
      <div className="mt-2 px-2 py-1.5 rounded-lg border border-white/10 bg-[color:var(--brand-secondary)]/30 flex items-center justify-between gap-4 text-xs">
        <div className="flex items-center gap-1.5 min-w-0 overflow-x-auto">
          <span className="text-white/50 font-medium mr-1 shrink-0">
            Scale:
          </span>
          {scaleData.notes.map((note, idx) => {
            const interval = scaleData.intervals[idx] ?? ''
            const isRoot = idx === 0
            const isChar =
              showCharacteristic &&
              scaleData.characteristicIntervals.includes(interval)

            return (
              <span
                key={`${note}-${idx}`}
                className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 font-mono shrink-0"
                style={{
                  backgroundColor: isRoot
                    ? 'rgba(31, 164, 169, 0.22)'
                    : isChar
                      ? 'rgba(242, 165, 65, 0.22)'
                      : 'rgba(255, 255, 255, 0.06)',
                  color: isRoot
                    ? '#7fe3e7'
                    : isChar
                      ? '#f8c57a'
                      : 'rgba(244, 247, 248, 0.85)',
                }}
              >
                <span className="font-semibold">{note}</span>
                <span className="opacity-65 text-[10px]">{interval}</span>
              </span>
            )
          })}
        </div>

        <div className="flex items-center gap-3.5 shrink-0 text-white/65">
          <span className="inline-flex items-center gap-1.5">
            <span
              className="w-2.5 h-2.5 rounded-full inline-block"
              style={{ backgroundColor: 'var(--accent-root)' }}
            />
            Root
          </span>

          {hasCharacteristic ? (
            <span className="inline-flex items-center gap-1.5">
              <span
                className="w-2.5 h-2.5 rounded-full inline-block"
                style={{ backgroundColor: 'var(--accent-character)' }}
              />
              Mode tone ({scaleData.characteristicIntervals.join(', ')})
            </span>
          ) : null}

          <span className="inline-flex items-center gap-1.5">
            <span
              className="w-2.5 h-2.5 rounded-full inline-block"
              style={{ backgroundColor: 'var(--brand-primary)' }}
            />
            {patternEnabled ? 'In Position' : 'Scale Tone'}
          </span>

          {patternEnabled ? (
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full inline-block border border-white/35" />
              Outside Box
            </span>
          ) : null}
        </div>
      </div>
    </div>
  )
}
