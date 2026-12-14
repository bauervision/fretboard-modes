// src/components/SettingsDialog.tsx

import { useMemo, useState } from 'react'
import { Modal } from './Modal'
import {
  type CuratedLickDef,
  type ExerciseDifficulty,
  type ResolvedExercise,
} from '../utils/exercises'
import { GENRE_PRESETS, type GenreId } from '../utils/genres'
import type { KeyName } from '../utils/keys'
import { CURATED_LICKS } from '../utils/licks'
import { TUNING_LIST, type TuningId } from '../utils/music'
import {
  getPatternModeLabel,
  getScaleLabel,
  type ScaleKey,
} from '../utils/scales'
import {
  clampFrets,
  MAX_FRETS,
  MIN_FRETS,
  type LabelType,
} from '../utils/storage'
import { miniInputClass } from '../utils/ui'

export type SettingsTab = 'settings' | 'exercises'

export type SettingsDialogProps = {
  open: boolean
  activeTab: SettingsTab
  onTabChange: (tab: SettingsTab) => void

  root: KeyName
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

  proceduralDrills: readonly ResolvedExercise[]
  activeExerciseId: string | null
  onSelectLick: (lick: CuratedLickDef) => void
  onSelectDrill: (drill: ResolvedExercise) => void
  onClearExercise: () => void

  onResetDefaults: () => void
  onClose: () => void

  clsBtn: string
  clsBtnPrimary: string
  clsChip: string
}

const FRET_PRESETS = [12, 20, 24] as const

const DIFFICULTY_STYLES: Readonly<Record<ExerciseDifficulty, string>> = {
  beginner: 'border-emerald-400/35 bg-emerald-400/12 text-emerald-300',
  intermediate:
    'border-[color:var(--accent-root)]/40 bg-[color:var(--accent-root)]/15 text-[#7ef0f4]',
  shred:
    'border-[color:var(--accent-character)]/45 bg-[color:var(--accent-character)]/16 text-[color:var(--accent-character-glow)]',
}

const GENRE_NAME_BY_ID: Readonly<Record<GenreId, string>> = Object.fromEntries(
  GENRE_PRESETS.map((g) => [g.id, g.name]),
) as Record<GenreId, string>

export function SettingsDialog({
  open,
  activeTab,
  onTabChange,
  root,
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
  proceduralDrills,
  activeExerciseId,
  onSelectLick,
  onSelectDrill,
  onClearExercise,
  onResetDefaults,
  onClose,
  clsBtn,
  clsBtnPrimary,
  clsChip,
}: SettingsDialogProps) {
  const [fretsDraft, setFretsDraft] = useState<string | null>(null)
  const [kindFilter, setKindFilter] = useState<'all' | 'lick' | 'drill'>('all')
  const [genreFilter, setGenreFilter] = useState<GenreId | 'all'>('all')
  const [difficultyFilter, setDifficultyFilter] = useState<
    ExerciseDifficulty | 'all'
  >('all')
  const [matchModeOnly, setMatchModeOnly] = useState<boolean>(false)

  const displayFrets = fretsDraft ?? String(fretsCount)
  const patternModeLabel = getPatternModeLabel(scale)

  const filteredLicks = useMemo(() => {
    if (kindFilter === 'drill') return []
    return CURATED_LICKS.filter((lick) => {
      if (genreFilter !== 'all' && lick.genre !== genreFilter) return false
      if (difficultyFilter !== 'all' && lick.difficulty !== difficultyFilter)
        return false
      if (matchModeOnly && lick.scale !== scale) return false
      return true
    })
  }, [kindFilter, genreFilter, difficultyFilter, matchModeOnly, scale])

  const filteredDrills = useMemo(() => {
    if (kindFilter === 'lick' || genreFilter !== 'all') return []
    return proceduralDrills.filter((drill) => {
      if (difficultyFilter !== 'all' && drill.difficulty !== difficultyFilter)
        return false
      return true
    })
  }, [kindFilter, genreFilter, difficultyFilter, proceduralDrills])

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

  const isExercisesTab = activeTab === 'exercises'

  return (
    <Modal
      open={open}
      title={isExercisesTab ? 'Licks & Mode Drills' : 'Settings'}
      subtitle={
        isExercisesTab
          ? `All licks auto-transpose to ${root} · Drills adapt to ${root} ${getScaleLabel(scale)}`
          : undefined
      }
      size={isExercisesTab ? 'xl' : 'md'}
      onClose={() => {
        handleFretsBlur()
        onClose()
      }}
      clsBtn={clsBtn}
      footer={
        <>
          <span>
            {isExercisesTab
              ? `${filteredLicks.length} genre licks · ${filteredDrills.length} mode drills`
              : 'Preferences save automatically.'}
          </span>
          <span>Press Esc to close</span>
        </>
      }
    >
      {/* Top tab bar inside modal */}
      <div className="flex items-center justify-between gap-3 mb-4 pb-3 border-b border-white/10">
        <div
          className="inline-flex items-center rounded-xl border border-white/12 bg-[#070d16] p-0.5"
          role="tablist"
          aria-label="Settings sections"
        >
          <button
            type="button"
            role="tab"
            aria-selected={!isExercisesTab}
            onClick={() => onTabChange('settings')}
            className={`px-3 py-1.5 rounded-[9px] text-xs font-semibold transition-colors cursor-pointer ${
              !isExercisesTab
                ? 'bg-[color:var(--accent-root)]/22 text-[#7ef0f4] border border-[color:var(--accent-root)]/40'
                : 'text-white/60 hover:text-white border border-transparent'
            }`}
          >
            Fretboard Settings
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={isExercisesTab}
            onClick={() => onTabChange('exercises')}
            className={`px-3 py-1.5 rounded-[9px] text-xs font-semibold transition-colors cursor-pointer ${
              isExercisesTab
                ? 'bg-[color:var(--accent-character)]/22 text-[color:var(--accent-character-glow)] border border-[color:var(--accent-character)]/45'
                : 'text-white/60 hover:text-white border border-transparent'
            }`}
          >
            Licks &amp; Drills
          </button>
        </div>

        {isExercisesTab && activeExerciseId ? (
          <button
            type="button"
            onClick={() => {
              onClearExercise()
            }}
            className="text-xs font-medium text-white/60 hover:text-white px-2.5 py-1 rounded-lg border border-white/12 hover:border-white/25 transition-colors cursor-pointer"
          >
            Clear Active Run
          </button>
        ) : null}
      </div>

      {!isExercisesTab ? (
        <>
          <div className="grid grid-cols-2 gap-3">
            <div className={`${clsChip} justify-between py-2 px-3`}>
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={patternEnabled}
                  onChange={(e) => onPatternEnabledChange(e.target.checked)}
                  className="accent-[color:var(--accent-root)]"
                />
                <span className="text-sm text-white/90">
                  {patternModeLabel}
                </span>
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
                <span className="text-sm text-white/90">
                  Highlight Mode Tone
                </span>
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
        </>
      ) : (
        /* LICKS & DRILLS TAB */
        <div>
          {/* Filter controls row */}
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2 flex-wrap">
              <div className="inline-flex rounded-lg border border-white/12 bg-[#070d16] p-0.5 text-xs">
                {(
                  [
                    ['all', 'All'],
                    ['lick', 'Genre Licks'],
                    ['drill', 'Mode Drills'],
                  ] as const
                ).map(([val, lbl]) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setKindFilter(val)}
                    className={`px-2.5 py-1 rounded-md font-medium transition-colors cursor-pointer ${
                      kindFilter === val
                        ? 'bg-white/12 text-white'
                        : 'text-white/55 hover:text-white/85'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>

              <select
                aria-label="Filter by genre"
                value={genreFilter}
                onChange={(e) =>
                  setGenreFilter(e.target.value as GenreId | 'all')
                }
                className="bg-[#070d16] text-white text-xs font-medium border border-white/14 rounded-lg px-2.5 py-1.5 cursor-pointer focus:outline-none focus:ring-2 focus:ring-[color:var(--accent-root)]/50"
              >
                <option value="all" className="bg-[#0b1320]">
                  All Genres
                </option>
                {GENRE_PRESETS.map((g) => (
                  <option key={g.id} value={g.id} className="bg-[#0b1320]">
                    {g.name}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter by difficulty"
                value={difficultyFilter}
                onChange={(e) =>
                  setDifficultyFilter(
                    e.target.value as ExerciseDifficulty | 'all',
                  )
                }
                className="bg-[#070d16] text-white text-xs font-medium border border-white/14 rounded-lg px-2.5 py-1.5 cursor-pointer focus:outline-none focus:ring-2 focus:ring-[color:var(--accent-root)]/50"
              >
                <option value="all" className="bg-[#0b1320]">
                  All Levels
                </option>
                <option value="beginner" className="bg-[#0b1320]">
                  Beginner
                </option>
                <option value="intermediate" className="bg-[#0b1320]">
                  Intermediate
                </option>
                <option value="shred" className="bg-[#0b1320]">
                  Shred
                </option>
              </select>
            </div>

            <label className="inline-flex items-center gap-1.5 text-xs text-white/70 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={matchModeOnly}
                onChange={(e) => setMatchModeOnly(e.target.checked)}
                className="accent-[color:var(--accent-root)]"
              />
              Current mode only
            </label>
          </div>

          {/* Bounded scrollable library list */}
          <div className="max-h-[46vh] overflow-y-auto pr-1 grid grid-cols-2 gap-2.5">
            {filteredLicks.map((lick) => {
              const isActive = activeExerciseId === lick.id
              const isDropD = lick.recommendedTuning === 'drop_d'
              return (
                <div
                  key={lick.id}
                  className={`rounded-xl border p-3 flex flex-col justify-between transition-colors ${
                    isActive
                      ? 'border-[color:var(--accent-root)]/60 bg-[color:var(--accent-root)]/10'
                      : 'border-white/12 bg-white/[0.035] hover:border-white/22'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="font-semibold text-sm text-white leading-snug">
                        {lick.title}
                      </div>
                      <span
                        className={`text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-md border shrink-0 ${DIFFICULTY_STYLES[lick.difficulty]}`}
                      >
                        {lick.difficulty}
                      </span>
                    </div>

                    <div className="mt-1.5 flex items-center gap-1.5 flex-wrap text-[10px] font-semibold">
                      <span className="px-1.5 py-0.5 rounded-md bg-white/8 text-white/80">
                        {GENRE_NAME_BY_ID[lick.genre]}
                      </span>
                      <span className="px-1.5 py-0.5 rounded-md bg-white/6 text-[#7ef0f4] font-mono">
                        {root} {getScaleLabel(lick.scale)}
                      </span>
                      <span
                        className={`px-1.5 py-0.5 rounded-md ${
                          isDropD
                            ? 'bg-[color:var(--accent-character)]/18 text-[color:var(--accent-character-glow)]'
                            : 'bg-white/6 text-white/60'
                        }`}
                      >
                        {isDropD ? 'Drop D' : 'Std'}
                      </span>
                      <span className="text-white/45 font-mono">
                        {lick.bpm} BPM
                      </span>
                    </div>

                    <p className="mt-1.5 text-xs text-white/60 leading-snug line-clamp-2">
                      {lick.whyItSounds}
                    </p>
                  </div>

                  <div className="mt-2.5 pt-2 border-t border-white/8 flex items-center justify-between gap-2">
                    <span className="text-[11px] text-white/45 font-mono">
                      {lick.steps.length} notes · {lick.feel}
                    </span>
                    <button
                      type="button"
                      onClick={() => onSelectLick(lick)}
                      className={
                        isActive
                          ? `${clsBtn} text-xs py-1 px-2.5 cursor-pointer`
                          : `${clsBtnPrimary} text-xs py-1 px-3 cursor-pointer`
                      }
                    >
                      {isActive ? 'Loaded ✓' : 'Load Lick'}
                    </button>
                  </div>
                </div>
              )
            })}

            {filteredDrills.map((drill) => {
              const isActive = activeExerciseId === drill.id
              return (
                <div
                  key={drill.id}
                  className={`rounded-xl border p-3 flex flex-col justify-between transition-colors ${
                    isActive
                      ? 'border-[color:var(--accent-root)]/60 bg-[color:var(--accent-root)]/10'
                      : 'border-white/12 bg-white/[0.035] hover:border-white/22'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="font-semibold text-sm text-white leading-snug">
                        {drill.title}
                      </div>
                      <span
                        className={`text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-md border shrink-0 ${DIFFICULTY_STYLES[drill.difficulty]}`}
                      >
                        {drill.difficulty}
                      </span>
                    </div>

                    <div className="mt-1.5 flex items-center gap-1.5 flex-wrap text-[10px] font-semibold">
                      <span className="px-1.5 py-0.5 rounded-md bg-[color:var(--accent-root)]/16 text-[#7ef0f4]">
                        Mode Drill
                      </span>
                      <span className="px-1.5 py-0.5 rounded-md bg-white/6 text-white/75 font-mono">
                        {root} {getScaleLabel(scale)}
                      </span>
                      <span className="text-white/45 font-mono">
                        {drill.bpm} BPM
                      </span>
                    </div>

                    <p className="mt-1.5 text-xs text-white/60 leading-snug line-clamp-2">
                      {drill.whyItSounds}
                    </p>
                  </div>

                  <div className="mt-2.5 pt-2 border-t border-white/8 flex items-center justify-between gap-2">
                    <span className="text-[11px] text-white/45 font-mono">
                      {drill.steps.length} steps
                    </span>
                    <button
                      type="button"
                      onClick={() => onSelectDrill(drill)}
                      className={
                        isActive
                          ? `${clsBtn} text-xs py-1 px-2.5 cursor-pointer`
                          : `${clsBtnPrimary} text-xs py-1 px-3 cursor-pointer`
                      }
                    >
                      {isActive ? 'Loaded ✓' : 'Load Drill'}
                    </button>
                  </div>
                </div>
              )
            })}

            {filteredLicks.length === 0 && filteredDrills.length === 0 ? (
              <div className="col-span-2 rounded-xl border border-white/12 bg-white/[0.03] p-5 text-center text-sm text-white/65">
                No licks or drills match these filters. Try clearing
                &ldquo;Current mode only&rdquo; or switching genre.
              </div>
            ) : null}
          </div>
        </div>
      )}
    </Modal>
  )
}
