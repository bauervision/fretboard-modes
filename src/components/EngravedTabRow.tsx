// src/components/EngravedTabRow.tsx

import { useEffect, useRef } from 'react'
import {
  TECHNIQUE_LABEL,
  type PickingFinger,
  type ResolvedExerciseStep,
} from '../utils/exercises'
import { getTuningDef, type TuningId } from '../utils/music'
import type { TabMeasureLayout } from '../utils/tabLayout'

const FINGER_SORT_ORDER: Readonly<Record<PickingFinger, number>> = {
  p: 0,
  i: 1,
  m: 2,
  a: 3,
}

function getStepFingerBadge(step: ResolvedExerciseStep): {
  label: string
  hasThumb: boolean
} | null {
  const fingers = new Set<PickingFinger>()
  if (step.finger) fingers.add(step.finger)
  if (step.extraNotes) {
    for (const extra of step.extraNotes) {
      if (extra.finger) fingers.add(extra.finger)
    }
  }
  if (fingers.size === 0) return null
  const ordered = Array.from(fingers).sort(
    (a, b) => FINGER_SORT_ORDER[a] - FINGER_SORT_ORDER[b],
  )
  return {
    label: ordered.join('+'),
    hasThumb: fingers.has('p'),
  }
}

export type EngravedTabRowProps = {
  measures: readonly TabMeasureLayout[]
  tuning: TuningId
  activeStepIndex: number
  isPlaying: boolean
  isFinalRow: boolean
  variant: 'docked' | 'sheet'
  /** Optional target pixel width to stretch measures cleanly to fill a sheet row */
  stretchToWidth?: number
  /** Optional container width to auto-squeeze or gently expand docked TAB horizontally onscreen */
  fitToWidth?: number
  onSelectStep: (stepIdx: number) => void
}

function buildVibratoPath(startX: number, endX: number, y: number): string {
  const step = 6
  const amp = 2.2
  let d = `M ${startX} ${y}`
  let x = startX
  let up = true
  while (x + step <= endX) {
    const mid = x + step / 2
    const next = x + step
    d += ` Q ${mid} ${up ? y - amp : y + amp} ${next} ${y}`
    x = next
    up = !up
  }
  return d
}

export function EngravedTabRow({
  measures,
  tuning,
  activeStepIndex,
  isPlaying,
  isFinalRow,
  variant,
  stretchToWidth,
  fitToWidth,
  onSelectStep,
}: EngravedTabRowProps) {
  const activeHitRef = useRef<SVGRectElement | null>(null)
  const tuningDef = getTuningDef(tuning)
  const isDropD = tuning === 'drop_d'
  const isSheet = variant === 'sheet'

  const hasChordLabels = measures.some((m) =>
    m.nodes.some((n) => Boolean(n.step.chordLabel)),
  )

  const CLEF_WIDTH = isSheet ? 62 : 52
  const TOP_MARGIN = hasChordLabels ? (isSheet ? 36 : 26) : isSheet ? 30 : 21
  const STRING_GAP = isSheet ? 17 : 12.5
  const STAFF_HEIGHT = STRING_GAP * 5
  const STAFF_BOTTOM = TOP_MARGIN + STAFF_HEIGHT
  const STEM_TOP = STAFF_BOTTOM + (isSheet ? 7 : 5)
  const STEM_BOTTOM = STEM_TOP + (isSheet ? 21 : 14)
  const PICK_ROW_Y = STEM_BOTTOM + (isSheet ? 12 : 9.5)
  const TOTAL_HEIGHT = PICK_ROW_Y + (isSheet ? 11 : 8)
  const NOTE_FONT_SIZE = isSheet ? 13 : 11

  const naturalMeasuresWidth = measures.reduce((sum, m) => sum + m.width, 0)
  let scaleX = 1
  if (fitToWidth && naturalMeasuresWidth > 0) {
    const avail = Math.max(240, fitToWidth - CLEF_WIDTH - 8)
    const rawScale = avail / naturalMeasuresWidth
    scaleX = Math.max(0.56, Math.min(1.25, rawScale))
  } else if (stretchToWidth && naturalMeasuresWidth > 0) {
    scaleX = Math.max(
      1,
      (stretchToWidth - CLEF_WIDTH - 8) / naturalMeasuresWidth,
    )
  }

  const totalWidth = CLEF_WIDTH + Math.round(naturalMeasuresWidth * scaleX) + 8

  useEffect(() => {
    if (variant !== 'docked') return
    activeHitRef.current?.scrollIntoView({
      behavior: isPlaying ? 'smooth' : 'auto',
      block: 'nearest',
      inline: 'nearest',
    })
  }, [activeStepIndex, isPlaying, variant])

  const stringY = (sIdx: number) => TOP_MARGIN + sIdx * STRING_GAP

  // Compute absolute X offset for each measure in this row
  const measureOffsets: number[] = []
  let runningX = CLEF_WIDTH
  for (const m of measures) {
    measureOffsets.push(runningX)
    runningX += Math.round(m.width * scaleX)
  }

  const staffEndX = runningX

  const getAbsX = (measureIdx: number, localX: number) =>
    measureOffsets[measureIdx] + Math.round(localX * scaleX)

  const renderNoteColor = (
    isRoot: boolean,
    isCharacteristic: boolean,
    isActive: boolean,
  ): { text: string; bg: string } => {
    if (isActive) {
      if (isCharacteristic) {
        return { text: '#071019', bg: '#fcc558' }
      }
      return { text: '#041418', bg: '#35dfe5' }
    }
    if (isCharacteristic) {
      return { text: '#fccb78', bg: '#070d16' }
    }
    if (isRoot) {
      return { text: '#7ef0f4', bg: '#070d16' }
    }
    return { text: '#edf4f8', bg: '#070d16' }
  }

  return (
    <svg
      width={totalWidth}
      height={TOTAL_HEIGHT}
      viewBox={`0 0 ${totalWidth} ${TOTAL_HEIGHT}`}
      className="block select-none"
      role="img"
      aria-label="Engraved 6-string guitar tablature"
    >
      {/* 6 horizontal staff lines */}
      {tuningDef.displayLabelsHighToLow.map((_lbl, sIdx) => {
        const y = stringY(sIdx)
        const isDroppedString = isDropD && sIdx === 5
        return (
          <line
            key={`line-${sIdx}`}
            x1={2}
            y1={y}
            x2={staffEndX}
            y2={y}
            stroke={
              isDroppedString
                ? 'rgba(242, 165, 65, 0.42)'
                : 'rgba(164, 192, 212, 0.28)'
            }
            strokeWidth={isDroppedString ? 1.25 : 1}
          />
        )
      })}

      {/* Opening staff vertical bar */}
      <line
        x1={2}
        y1={TOP_MARGIN}
        x2={2}
        y2={STAFF_BOTTOM}
        stroke="rgba(210, 228, 240, 0.55)"
        strokeWidth={2}
      />

      {/* Vertical stacked T / A / B clef */}
      {(['T', 'A', 'B'] as const).map((letter, idx) => {
        const yPos =
          TOP_MARGIN +
          STAFF_HEIGHT * (idx === 0 ? 0.24 : idx === 1 ? 0.52 : 0.8)
        return (
          <text
            key={letter}
            x={isSheet ? 19 : 16}
            y={yPos}
            textAnchor="middle"
            dominantBaseline="central"
            fill="rgba(215, 232, 242, 0.82)"
            fontFamily="Inter, system-ui, sans-serif"
            fontWeight="800"
            fontSize={isSheet ? 15 : 12}
            letterSpacing="0.04em"
          >
            {letter}
          </text>
        )
      })}

      {/* Subtle right-side clef string labels (e B G D A E/D) */}
      {tuningDef.displayLabelsHighToLow.map((label, sIdx) => {
        const y = stringY(sIdx)
        const isDropped = isDropD && sIdx === 5
        return (
          <g key={`clef-str-${sIdx}`}>
            <rect
              x={isSheet ? 35 : 30}
              y={y - 5.5}
              width={14}
              height={11}
              rx={2}
              fill="#070d16"
            />
            <text
              x={isSheet ? 42 : 37}
              y={y}
              textAnchor="middle"
              dominantBaseline="central"
              fill={isDropped ? '#fbbf49' : 'rgba(154, 184, 204, 0.62)'}
              fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
              fontWeight="700"
              fontSize={isSheet ? 10 : 9}
            >
              {label}
            </text>
          </g>
        )
      })}

      {/* Clef separator bar */}
      <line
        x1={CLEF_WIDTH}
        y1={TOP_MARGIN}
        x2={CLEF_WIDTH}
        y2={STAFF_BOTTOM}
        stroke="rgba(164, 192, 212, 0.24)"
        strokeWidth={1}
      />

      {/* Measures */}
      {measures.map((measure, mIdx) => {
        const mStartX = measureOffsets[mIdx]
        const mEndX = mStartX + Math.round(measure.width * scaleX)
        const isLastMeasureOverall = isFinalRow && mIdx === measures.length - 1

        // Pre-index beamed note steps so we know which notes belong to a beam group
        const beamedStepSet = new Set<number>()
        for (const bg of measure.beamGroups) {
          for (const n of bg.nodes) beamedStepSet.add(n.step.index)
        }

        return (
          <g key={`measure-${measure.measureNumber}`}>
            {/* Measure number */}
            <text
              x={mStartX + 3}
              y={
                TOP_MARGIN -
                (hasChordLabels ? (isSheet ? 25 : 17.5) : isSheet ? 16 : 12)
              }
              fill="rgba(154, 184, 204, 0.5)"
              fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
              fontWeight="600"
              fontSize={isSheet ? 9.5 : 8.5}
            >
              {measure.measureNumber}
            </text>

            {/* Closing barline (or authentic double barline on final measure) */}
            {isLastMeasureOverall ? (
              <g>
                <line
                  x1={mEndX - 4}
                  y1={TOP_MARGIN}
                  x2={mEndX - 4}
                  y2={STAFF_BOTTOM}
                  stroke="rgba(205, 224, 236, 0.45)"
                  strokeWidth={1}
                />
                <line
                  x1={mEndX}
                  y1={TOP_MARGIN}
                  x2={mEndX}
                  y2={STAFF_BOTTOM}
                  stroke="rgba(225, 240, 248, 0.78)"
                  strokeWidth={2.5}
                />
              </g>
            ) : (
              <line
                x1={mEndX}
                y1={TOP_MARGIN}
                x2={mEndX}
                y2={STAFF_BOTTOM}
                stroke="rgba(195, 216, 230, 0.45)"
                strokeWidth={1.25}
              />
            )}

            {/* Palm Mute spans: P.M. - - - - ┐ */}
            {measure.pmSpans.map((span, sIdx) => {
              const x1 = getAbsX(mIdx, span.startX)
              const x2 = getAbsX(mIdx, span.endX)
              const pmY = TOP_MARGIN - (isSheet ? 10 : 8)
              const bracketStart = x1 + 22
              const bracketEnd = Math.max(bracketStart + 6, x2 + 8)
              return (
                <g key={`pm-${sIdx}`}>
                  <text
                    x={x1 - 4}
                    y={pmY}
                    dominantBaseline="central"
                    fill="#f8bc54"
                    fontFamily="Inter, system-ui, sans-serif"
                    fontStyle="italic"
                    fontWeight="700"
                    fontSize={isSheet ? 10 : 8.5}
                  >
                    P.M.
                  </text>
                  {x2 > x1 ? (
                    <>
                      <line
                        x1={bracketStart}
                        y1={pmY}
                        x2={bracketEnd}
                        y2={pmY}
                        stroke="rgba(248, 188, 84, 0.72)"
                        strokeWidth={1.1}
                        strokeDasharray="3 2.5"
                      />
                      <line
                        x1={bracketEnd}
                        y1={pmY}
                        x2={bracketEnd}
                        y2={pmY + 4}
                        stroke="rgba(248, 188, 84, 0.72)"
                        strokeWidth={1.1}
                      />
                    </>
                  ) : null}
                </g>
              )
            })}

            {/* Rhythm beam groups underneath 6th string */}
            {measure.beamGroups.map((bg, bgIdx) => {
              const firstX = getAbsX(mIdx, bg.nodes[0].localX)
              const lastX = getAbsX(mIdx, bg.nodes[bg.nodes.length - 1].localX)
              return (
                <g key={`beam-${bgIdx}`}>
                  <line
                    x1={firstX}
                    y1={STEM_BOTTOM}
                    x2={lastX}
                    y2={STEM_BOTTOM}
                    stroke="rgba(174, 200, 218, 0.55)"
                    strokeWidth={2.4}
                  />
                  {bg.beamCount === 2 ? (
                    <line
                      x1={firstX}
                      y1={STEM_BOTTOM - 4.5}
                      x2={lastX}
                      y2={STEM_BOTTOM - 4.5}
                      stroke="rgba(174, 200, 218, 0.55)"
                      strokeWidth={2}
                    />
                  ) : null}
                  {bg.isTriplet ? (
                    <text
                      x={(firstX + lastX) / 2}
                      y={STEM_BOTTOM + 9}
                      textAnchor="middle"
                      fill="rgba(174, 200, 218, 0.7)"
                      fontFamily="Inter, system-ui, sans-serif"
                      fontStyle="italic"
                      fontWeight="700"
                      fontSize={9}
                    >
                      3
                    </text>
                  ) : null}
                </g>
              )
            })}

            {/* Notes, playhead, slurs, slides, bends, vibrato, chords, fingers, and stems */}
            {measure.nodes.map((node) => {
              const x = getAbsX(mIdx, node.localX)
              const y = stringY(node.step.stringIdx)
              const isActive = node.step.index === activeStepIndex
              const tech = node.step.technique
              const colors = renderNoteColor(
                node.step.isRoot,
                node.step.isCharacteristic,
                isActive,
              )
              const fretText = String(node.step.fret)
              const pillW =
                fretText.length >= 2 ? (isSheet ? 22 : 19) : isSheet ? 16 : 14
              const pillH = isSheet ? 16 : 13
              const hitW = Math.max(24, Math.round(node.slotWidth * scaleX))
              const hitX = x - Math.round(hitW * 0.36)
              const fingerBadge = getStepFingerBadge(node.step)

              const isBeamed = beamedStepSet.has(node.step.index)
              const isHalfNote = node.step.durationBeats >= 1.5
              const stemTopY = isHalfNote ? STEM_TOP + 6 : STEM_TOP

              // Connecting articulations from previous note in measure
              const prev = node.prevInMeasure
              const prevX = prev ? getAbsX(mIdx, prev.localX) : x - 18
              const prevY = prev ? stringY(prev.step.stringIdx) : y
              const strLbl =
                tuningDef.displayLabelsHighToLow[node.step.stringIdx]

              return (
                <g key={`note-${node.step.index}`}>
                  {/* Chord symbol above staff on chord changes */}
                  {node.step.chordLabel ? (
                    <text
                      x={x}
                      y={TOP_MARGIN - (isSheet ? 12 : 9.5)}
                      textAnchor="middle"
                      fill={isActive ? '#ffe08a' : '#f8bc54'}
                      fontFamily="Inter, system-ui, sans-serif"
                      fontWeight="800"
                      fontSize={isSheet ? 11.5 : 9.5}
                      letterSpacing="0.01em"
                    >
                      {node.step.chordLabel}
                    </text>
                  ) : null}

                  {/* Active playhead vertical glow band */}
                  {isActive ? (
                    <rect
                      x={x - 14}
                      y={TOP_MARGIN - 4}
                      width={28}
                      height={STAFF_HEIGHT + 8}
                      rx={6}
                      fill={
                        node.step.isCharacteristic
                          ? 'rgba(242, 165, 65, 0.14)'
                          : 'rgba(40, 211, 217, 0.14)'
                      }
                      stroke={
                        node.step.isCharacteristic
                          ? 'rgba(242, 165, 65, 0.5)'
                          : 'rgba(40, 211, 217, 0.55)'
                      }
                      strokeWidth={1}
                    />
                  ) : null}

                  {/* Hammer-on / Pull-off curved slur arc + H/P label */}
                  {(tech === 'hammer' || tech === 'pull') && prev ? (
                    <g>
                      {(() => {
                        const midX = (prevX + x) / 2
                        const topY = Math.min(prevY, y) - (isSheet ? 10 : 8)
                        const ctrlY = topY - (isSheet ? 8 : 6)
                        return (
                          <>
                            <path
                              d={`M ${prevX + 4} ${prevY - 6} Q ${midX} ${ctrlY} ${x - 4} ${y - 6}`}
                              fill="none"
                              stroke="rgba(127, 227, 231, 0.72)"
                              strokeWidth={1.25}
                            />
                            <text
                              x={midX}
                              y={ctrlY + 1}
                              textAnchor="middle"
                              fill="#7ef0f4"
                              fontFamily="Inter, system-ui, sans-serif"
                              fontWeight="700"
                              fontSize={isSheet ? 9 : 8}
                            >
                              {tech === 'hammer' ? 'H' : 'P'}
                            </text>
                          </>
                        )
                      })()}
                    </g>
                  ) : null}

                  {/* Diagonal slide line (/ or \) */}
                  {tech === 'slide_up' || tech === 'slide_down' ? (
                    <line
                      x1={prev ? prevX + 8 : x - 14}
                      y1={
                        prev && prev.step.stringIdx === node.step.stringIdx
                          ? tech === 'slide_up'
                            ? y + 4
                            : y - 4
                          : tech === 'slide_up'
                            ? y + 5
                            : y - 5
                      }
                      x2={x - 9}
                      y2={tech === 'slide_up' ? y - 4 : y + 4}
                      stroke="rgba(248, 188, 84, 0.85)"
                      strokeWidth={1.5}
                      strokeLinecap="round"
                    />
                  ) : null}

                  {/* Upward curved bend arrow (full / ½) */}
                  {tech === 'bend_full' || tech === 'bend_half' ? (
                    <g>
                      {(() => {
                        const bx = x + pillW / 2 + 2
                        const tipX = bx + (isSheet ? 14 : 11)
                        const tipY = Math.max(
                          TOP_MARGIN - (isSheet ? 12 : 9),
                          y - (isSheet ? 24 : 18),
                        )
                        return (
                          <>
                            <path
                              d={`M ${bx} ${y + 1} Q ${tipX} ${y + 1} ${tipX} ${tipY + 4}`}
                              fill="none"
                              stroke="#fcc558"
                              strokeWidth={1.5}
                            />
                            <polygon
                              points={`${tipX},${tipY} ${tipX - 3.2},${tipY + 5.5} ${tipX + 3.2},${tipY + 5.5}`}
                              fill="#fcc558"
                            />
                            <text
                              x={tipX}
                              y={tipY - 3}
                              textAnchor="middle"
                              fill="#fcc558"
                              fontFamily="Inter, system-ui, sans-serif"
                              fontWeight="700"
                              fontSize={isSheet ? 9 : 8}
                            >
                              {tech === 'bend_full' ? 'full' : '½'}
                            </text>
                          </>
                        )
                      })()}
                    </g>
                  ) : null}

                  {/* Downward curved bend release arrow */}
                  {tech === 'release' ? (
                    <g>
                      {(() => {
                        const bx = x + pillW / 2 + 2
                        const endX = bx + (isSheet ? 13 : 10)
                        const startY = Math.max(TOP_MARGIN - 4, y - 14)
                        return (
                          <>
                            <path
                              d={`M ${bx} ${startY} Q ${endX} ${startY} ${endX} ${y + 1}`}
                              fill="none"
                              stroke="#fcc558"
                              strokeWidth={1.4}
                            />
                            <polygon
                              points={`${endX},${y + 4} ${endX - 3},${y - 1.5} ${endX + 3},${y - 1.5}`}
                              fill="#fcc558"
                            />
                          </>
                        )
                      })()}
                    </g>
                  ) : null}

                  {/* Wavy vibrato squiggle above staff */}
                  {tech === 'vibrato' ? (
                    <path
                      d={buildVibratoPath(
                        x - 6,
                        x +
                          Math.max(
                            22,
                            Math.round(node.slotWidth * scaleX * 0.55),
                          ),
                        TOP_MARGIN - (isSheet ? 11 : 8),
                      )}
                      fill="none"
                      stroke="#7ef0f4"
                      strokeWidth={1.4}
                      strokeLinecap="round"
                    />
                  ) : null}

                  {/* Rhythm stem underneath 6th string */}
                  <line
                    x1={x}
                    y1={stemTopY}
                    x2={x}
                    y2={STEM_BOTTOM}
                    stroke={isActive ? '#35dfe5' : 'rgba(174, 200, 218, 0.48)'}
                    strokeWidth={isActive ? 1.5 : 1.15}
                  />
                  {/* Lone eighth/sixteenth flag when not part of a beam group */}
                  {!isBeamed && node.step.durationBeats <= 0.51 ? (
                    <path
                      d={`M ${x} ${STEM_BOTTOM} Q ${x + 6} ${STEM_BOTTOM - 3} ${x + 7} ${STEM_BOTTOM - 8}`}
                      fill="none"
                      stroke={
                        isActive ? '#35dfe5' : 'rgba(174, 200, 218, 0.55)'
                      }
                      strokeWidth={1.5}
                    />
                  ) : null}

                  {/* Right-hand p-i-m-a finger guide OR electric picking arrows below beam */}
                  {fingerBadge ? (
                    <text
                      x={x}
                      y={PICK_ROW_Y}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fill={
                        isActive
                          ? '#7ef0f4'
                          : fingerBadge.hasThumb
                            ? '#f8bc54'
                            : 'rgba(155, 224, 232, 0.82)'
                      }
                      fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                      fontWeight="700"
                      fontSize={
                        fingerBadge.label.length >= 3
                          ? isSheet
                            ? 9.5
                            : 8
                          : isSheet
                            ? 10.5
                            : 9
                      }
                    >
                      {fingerBadge.label}
                    </text>
                  ) : node.step.pickStroke === 'sweep_down' ? (
                    <text
                      x={x}
                      y={PICK_ROW_Y}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fill="#fcc558"
                      fontFamily="Inter, system-ui, sans-serif"
                      fontWeight="900"
                      fontSize={isSheet ? 12 : 10}
                    >
                      ↓
                    </text>
                  ) : node.step.pickStroke === 'sweep_up' ? (
                    <text
                      x={x}
                      y={PICK_ROW_Y}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fill="#7ef0f4"
                      fontFamily="Inter, system-ui, sans-serif"
                      fontWeight="900"
                      fontSize={isSheet ? 12 : 10}
                    >
                      ↑
                    </text>
                  ) : node.step.pickStroke === 'down' ? (
                    <path
                      d={`M ${x - 3.2} ${PICK_ROW_Y + 2.5} V ${PICK_ROW_Y - 2.2} H ${x + 3.2} V ${PICK_ROW_Y + 2.5}`}
                      fill="none"
                      stroke="rgba(174, 200, 218, 0.65)"
                      strokeWidth={1.3}
                    />
                  ) : node.step.pickStroke === 'up' ? (
                    <path
                      d={`M ${x - 3.2} ${PICK_ROW_Y - 2.2} L ${x} ${PICK_ROW_Y + 2.8} L ${x + 3.2} ${PICK_ROW_Y - 2.2}`}
                      fill="none"
                      stroke="rgba(174, 200, 218, 0.65)"
                      strokeWidth={1.3}
                    />
                  ) : null}

                  {/* Primary fret number knockout pill + crisp digit */}
                  <rect
                    x={x - pillW / 2}
                    y={y - pillH / 2}
                    width={pillW}
                    height={pillH}
                    rx={isActive ? 4 : 2.5}
                    fill={colors.bg}
                  />
                  <text
                    x={x}
                    y={y + 0.5}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fill={colors.text}
                    fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                    fontWeight="800"
                    fontSize={NOTE_FONT_SIZE}
                  >
                    {fretText}
                  </text>

                  {/* Polyphonic simultaneous notes (fingerstyle pinches / chord-melody bass) */}
                  {node.step.extraNotes?.map((extra, extraIdx) => {
                    const ey = stringY(extra.stringIdx)
                    const eColors = renderNoteColor(
                      extra.isRoot,
                      extra.isCharacteristic,
                      isActive,
                    )
                    const eText = String(extra.fret)
                    const ePillW =
                      eText.length >= 2
                        ? isSheet
                          ? 22
                          : 19
                        : isSheet
                          ? 16
                          : 14
                    return (
                      <g key={`extra-${node.step.index}-${extraIdx}`}>
                        <rect
                          x={x - ePillW / 2}
                          y={ey - pillH / 2}
                          width={ePillW}
                          height={pillH}
                          rx={isActive ? 4 : 2.5}
                          fill={eColors.bg}
                        />
                        <text
                          x={x}
                          y={ey + 0.5}
                          textAnchor="middle"
                          dominantBaseline="central"
                          fill={eColors.text}
                          fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                          fontWeight="800"
                          fontSize={NOTE_FONT_SIZE}
                        >
                          {eText}
                        </text>
                      </g>
                    )
                  })}

                  {/* Full-height interactive click target */}
                  <rect
                    ref={isActive ? activeHitRef : null}
                    x={hitX}
                    y={0}
                    width={hitW}
                    height={TOTAL_HEIGHT}
                    fill="transparent"
                    className="cursor-pointer focus:outline-none"
                    role="button"
                    tabIndex={0}
                    aria-label={`Step ${node.step.index + 1}: ${node.step.note} (${node.step.interval}), ${strLbl} string fret ${node.step.fret}, ${TECHNIQUE_LABEL[tech]}`}
                    onClick={() => onSelectStep(node.step.index)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault()
                        onSelectStep(node.step.index)
                      }
                    }}
                  >
                    <title>
                      {`Step ${node.step.index + 1}: ${node.step.note} (${node.step.interval}) · ${strLbl} string fret ${node.step.fret} · ${TECHNIQUE_LABEL[tech]}`}
                    </title>
                  </rect>
                </g>
              )
            })}
          </g>
        )
      })}
    </svg>
  )
}
