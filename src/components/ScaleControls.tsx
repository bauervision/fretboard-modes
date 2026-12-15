// src/components/ScaleControls.tsx
import React, { useMemo } from 'react'
import { listScaleDefs, type ScaleKey } from '../utils/scales'
import { KEYS, type KeyName } from '../utils/keys'

const SCALE_KEYS_IN_UI: readonly ScaleKey[] = [
  'major',
  'dorian',
  'phrygian',
  'lydian',
  'mixolydian',
  'aeolian',
  'locrian',
  'pentatonic',
  'minor_pentatonic',
  'harmonic_minor',
  'melodic_minor',
  'blues',
  'whole_tone',
  'diminished',
] as const

type ScaleControlsProps = {
  root: KeyName
  scale: ScaleKey
  onRootChange: (newKey: KeyName) => void
  onScaleChange: (newScale: ScaleKey) => void
  compact?: boolean

  hasBtForKey?: (k: KeyName) => boolean
}

export const ScaleControls: React.FC<ScaleControlsProps> = ({
  root,
  scale,
  onRootChange,
  onScaleChange,
  compact = false,
  hasBtForKey,
}) => {
  const scaleDefs = useMemo(() => listScaleDefs(SCALE_KEYS_IN_UI), [])

  const selectClass =
    'bg-[#070d16] text-white border border-white/14 hover:border-white/25 focus:outline-none focus:ring-2 focus:ring-[color:var(--accent-root)]/55 focus:border-[color:var(--accent-root)] rounded-xl px-2 py-1 text-xs sm:text-sm font-medium cursor-pointer transition-colors'

  return (
    <div
      className={`flex items-end gap-2 ${compact ? 'flex-nowrap mb-0' : 'flex-wrap mb-6'}`}
    >
      <label className="flex flex-col shrink-0">
        <span className="mb-0.5 text-[10px] font-semibold uppercase tracking-widest text-white/45">
          Key
        </span>
        <select
          value={root}
          onChange={(e) => onRootChange(e.target.value as KeyName)}
          className={selectClass}
        >
          {KEYS.map((k) => {
            const hasBt = hasBtForKey ? hasBtForKey(k) : false
            return (
              <option key={k} value={k} className="bg-[#0b1320] text-white">
                {k}
                {hasBt ? '  ♪' : ''}
              </option>
            )
          })}
        </select>
      </label>

      <label className="flex flex-col shrink-0">
        <span className="mb-0.5 text-[10px] font-semibold uppercase tracking-widest text-white/45">
          Mode / Scale
        </span>
        <select
          value={scale}
          onChange={(e) => onScaleChange(e.target.value as ScaleKey)}
          className={`${selectClass} ${compact ? 'max-w-[144px] lg:max-w-none truncate' : ''}`}
        >
          {scaleDefs.map((def) => (
            <option
              key={def.key}
              value={def.key}
              className="bg-[#0b1320] text-white"
            >
              {def.label}
            </option>
          ))}
        </select>
      </label>
    </div>
  )
}
