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

  return (
    <div className={`flex flex-wrap gap-3 ${compact ? 'mb-0' : 'mb-6'}`}>
      <label className="flex flex-col">
        <span className="mb-1 text-xs font-medium uppercase tracking-wider text-white/65">
          Key
        </span>
        <select
          value={root}
          onChange={(e) => onRootChange(e.target.value as KeyName)}
          className="bg-[color:var(--bg-fretboard)]/85 text-white border border-white/15 hover:border-white/25 focus:outline-none focus:ring-2 focus:ring-[color:var(--accent-root)]/60 rounded-lg px-2.5 py-1.5 text-sm cursor-pointer"
        >
          {KEYS.map((k) => {
            const hasBt = hasBtForKey ? hasBtForKey(k) : false
            return (
              <option key={k} value={k}>
                {k}
                {hasBt ? '  ♪' : ''}
              </option>
            )
          })}
        </select>
      </label>

      <label className="flex flex-col">
        <span className="mb-1 text-xs font-medium uppercase tracking-wider text-white/65">
          Scale
        </span>
        <select
          value={scale}
          onChange={(e) => onScaleChange(e.target.value as ScaleKey)}
          className="bg-[color:var(--bg-fretboard)]/85 text-white border border-white/15 hover:border-white/25 focus:outline-none focus:ring-2 focus:ring-[color:var(--accent-root)]/60 rounded-lg px-2.5 py-1.5 text-sm cursor-pointer"
        >
          {scaleDefs.map((def) => (
            <option key={def.key} value={def.key}>
              {def.label}
            </option>
          ))}
        </select>
      </label>
    </div>
  )
}
