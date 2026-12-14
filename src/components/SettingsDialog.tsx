// src/components/SettingsDialog.tsx

import { useState } from 'react'
import { Modal } from './Modal'
import { TUNING_LIST, type TuningId } from '../utils/music'
import { getPatternModeLabel, type ScaleKey } from '../utils/scales'
import {
  clampFrets,
  MAX_FRETS,
  MIN_FRETS,
  type LabelType,
} from '../utils/storage'
import { miniInputClass } from '../utils/ui'

export type SettingsDialogProps = {
  open: boolean

  scale: ScaleKey
  tuning: TuningId
  onTuningChange: (t: TuningId) => void

  patternEnabled: boolean
  onPatternEnabledChange: (v: boolean) => void

  showCharacteristic: boolean
  onShowCharacteristicChange: (v: boolean) => void

  labelType: LabelType
  onLabelTypeChange: (v: LabelType) => void

  fretsCount: number
  onFretsCountChange: (v: number) => void

  onResetDefaults: () => void
  onClose: () => void

  clsBtn: string
  clsChip: string
}

const FRET_PRESETS = [12, 20, 24] as const

export function SettingsDialog({
  open,
  scale,
  tuning,
  onTuningChange,
  patternEnabled,
  onPatternEnabledChange,
  showCharacteristic,
  onShowCharacteristicChange,
  labelType,
  onLabelTypeChange,
  fretsCount,
  onFretsCountChange,
  onResetDefaults,
  onClose,
  clsBtn,
  clsChip,
}: SettingsDialogProps) {
  const [fretsDraft, setFretsDraft] = useState<string | null>(null)
  const displayFrets = fretsDraft ?? String(fretsCount)
  const patternModeLabel = getPatternModeLabel(scale)

  function handleFretsChange(raw: string) {
    setFretsDraft(raw)
    if (raw.trim() === '') return
    const parsed = Number(raw)
    if (Number.isFinite(parsed)) {
      const clamped = clampFrets(parsed)
      onFretsCountChange(clamped)
    }
  }

  function handleFretsBlur() {
    if (fretsDraft === null) return
    const parsed = Number(fretsDraft)
    const clamped =
      fretsDraft.trim() === '' || !Number.isFinite(parsed)
        ? fretsCount
        : clampFrets(parsed)
    onFretsCountChange(clamped)
    setFretsDraft(null)
  }

  function handlePresetClick(preset: number) {
    setFretsDraft(null)
    onFretsCountChange(preset)
  }

  function handleReset() {
    setFretsDraft(null)
    onResetDefaults()
  }

  return (
    <Modal
      open={open}
      title="Settings"
      size="md"
      onClose={() => {
        handleFretsBlur()
        onClose()
      }}
      clsBtn={clsBtn}
      footer={
        <>
          <span>Preferences save automatically.</span>
          <span>Press Esc to close</span>
        </>
      }
    >
      <div className="grid grid-cols-2 gap-3">
        <div className={`${clsChip} justify-between py-2 px-3`}>
          <label className="flex items-center gap-2 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={patternEnabled}
              onChange={(e) => onPatternEnabledChange(e.target.checked)}
              className="accent-[color:var(--accent-root)]"
            />
            <span className="text-sm text-white/90">{patternModeLabel}</span>
          </label>
        </div>

        <div className={`${clsChip} justify-between py-2 px-3`}>
          <label className="flex items-center gap-2 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={showCharacteristic}
              onChange={(e) => onShowCharacteristicChange(e.target.checked)}
              className="accent-[color:var(--accent-character)]"
            />
            <span className="text-sm text-white/90">Highlight Mode Tone</span>
          </label>
        </div>

        <div className={`${clsChip} col-span-2 justify-between py-2 px-3`}>
          <span className="text-sm text-white/70">Guitar Tuning</span>
          <div className="flex items-center gap-2">
            {TUNING_LIST.map((t) => {
              const active = tuning === t.id
              const isDropD = t.id === 'drop_d'
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onTuningChange(t.id)}
                  className={`px-2.5 py-1 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                    active
                      ? isDropD
                        ? 'border-[color:var(--accent-character)]/55 bg-[color:var(--accent-character)]/20 text-[color:var(--accent-character-glow)]'
                        : 'border-[color:var(--accent-root)]/55 bg-[color:var(--accent-root)]/20 text-[#7ef0f4]'
                      : 'border-white/10 bg-white/5 hover:bg-white/10 text-white/75'
                  }`}
                >
                  {t.label}
                </button>
              )
            })}
          </div>
        </div>

        <div className={`${clsChip} col-span-2 justify-between py-2 px-3`}>
          <span className="text-sm text-white/70">Note Labels</span>
          <div className="flex items-center gap-4 text-sm">
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="radio"
                name="labelTypeDialog"
                checked={labelType === 'note'}
                onChange={() => onLabelTypeChange('note')}
                className="accent-[color:var(--accent-root)]"
              />
              Notes (e.g. G, Bb, C#)
            </label>
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="radio"
                name="labelTypeDialog"
                checked={labelType === 'interval'}
                onChange={() => onLabelTypeChange('interval')}
                className="accent-[color:var(--accent-root)]"
              />
              Intervals (e.g. R, b3, #4)
            </label>
          </div>
        </div>

        <div className={`${clsChip} col-span-2 justify-between py-2 px-3`}>
          <div className="flex items-center gap-2.5">
            <label
              htmlFor="settings-frets-input"
              className="text-sm text-white/70"
            >
              Frets
            </label>
            <input
              id="settings-frets-input"
              type="number"
              min={MIN_FRETS}
              max={MAX_FRETS}
              value={displayFrets}
              onChange={(e) => handleFretsChange(e.target.value)}
              onBlur={handleFretsBlur}
              className={miniInputClass}
            />
            <span className="text-xs text-white/50">
              {MIN_FRETS}–{MAX_FRETS}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            {FRET_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => handlePresetClick(preset)}
                className={`px-2 py-1 text-xs rounded-lg border transition-colors cursor-pointer ${
                  fretsCount === preset
                    ? 'border-[color:var(--accent-root)] bg-[color:var(--accent-root)]/20 text-white'
                    : 'border-white/10 bg-white/5 hover:bg-white/10 text-white/75'
                }`}
              >
                {preset}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-4 flex justify-end">
        <button
          type="button"
          className={`${clsBtn} cursor-pointer`}
          onClick={handleReset}
        >
          Reset defaults
        </button>
      </div>
    </Modal>
  )
}
