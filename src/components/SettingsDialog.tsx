// src/components/SettingsDialog.tsx

import { useEffect, useMemo, useState } from 'react'
import { Modal } from './Modal'
import type { SavedRiffRecord } from '../utils/dailyRiff'
import {
  TECHNIQUE_CATEGORIES,
  type CuratedLickDef,
  type ExerciseDifficulty,
  type ResolvedExercise,
  type SongCategoryId,
  type TechniqueCategoryId,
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
import { RESOLVED_SONGS, SONG_CATEGORIES } from '../utils/songs'
import {
  clampFrets,
  MAX_FRETS,
  MIN_FRETS,
  type LabelType,
} from '../utils/storage'
import { miniInputClass } from '../utils/ui'

export type SettingsTab = 'settings' | 'exercises'
export type LibraryKindFilter = 'all' | 'song' | 'lick' | 'drill' | 'saved'

export type SettingsDialogProps = {
  open: boolean
  activeTab: SettingsTab
  onTabChange: (tab: SettingsTab) => void
  initialLibraryKind?: LibraryKindFilter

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
  savedRiffs: readonly SavedRiffRecord[]
  activeExerciseId: string | null
  onSelectLick: (lick: CuratedLickDef) => void
  onSelectDrill: (drill: ResolvedExercise) => void
  onSelectSong: (song: ResolvedExercise) => void
  onLaunchDailyRiff: () => void
  onSelectSavedRiff: (record: SavedRiffRecord) => void
  onDeleteSavedRiff: (id: string) => void
  onClearExercise: () => void

  onResetDefaults: () => void
  onClose: () => void

  clsBtn: string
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

const TECH_NAME_BY_ID: Readonly<Record<TechniqueCategoryId, string>> =
  Object.fromEntries(
    TECHNIQUE_CATEGORIES.map((c) => [c.id, c.shortName]),
  ) as Record<TechniqueCategoryId, string>

const SONG_CAT_NAME_BY_ID: Readonly<Record<SongCategoryId, string>> =
  Object.fromEntries(SONG_CATEGORIES.map((c) => [c.id, c.shortName])) as Record<
    SongCategoryId,
    string
  >

export function SettingsDialog({
  open,
  activeTab,
  onTabChange,
  initialLibraryKind = 'all',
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
  savedRiffs,
  activeExerciseId,
  onSelectLick,
  onSelectDrill,
  onSelectSong,
  onLaunchDailyRiff,
  onSelectSavedRiff,
  onDeleteSavedRiff,
  onClearExercise,
  onResetDefaults,
  onClose,
  clsBtn,
  clsChip,
}: SettingsDialogProps) {
  const [fretsDraft, setFretsDraft] = useState<string | null>(null)
  const [kindFilter, setKindFilter] =
    useState<LibraryKindFilter>(initialLibraryKind)
  const [genreFilter, setGenreFilter] = useState<GenreId | 'all'>('all')
  const [techFilter, setTechFilter] = useState<TechniqueCategoryId | 'all'>(
    'all',
  )
  const [songCatFilter, setSongCatFilter] = useState<SongCategoryId | 'all'>(
    'all',
  )
  const [difficultyFilter, setDifficultyFilter] = useState<
    ExerciseDifficulty | 'all'
  >('all')
  const [matchModeOnly, setMatchModeOnly] = useState<boolean>(false)

  useEffect(() => {
    if (open) {
      setKindFilter(initialLibraryKind)
      if (initialLibraryKind === 'song') {
        setGenreFilter('all')
        setTechFilter('all')
      }
    }
  }, [open, initialLibraryKind])

  const displayFrets = fretsDraft ?? String(fretsCount)
  const patternModeLabel = getPatternModeLabel(scale)

  const filteredSongs = useMemo(() => {
    if (
      kindFilter === 'lick' ||
      kindFilter === 'drill' ||
      kindFilter === 'saved' ||
      genreFilter !== 'all' ||
      techFilter !== 'all'
    ) {
      return []
    }
    return RESOLVED_SONGS.filter((song) => {
      if (songCatFilter !== 'all' && song.songCategory !== songCatFilter) {
        return false
      }
      if (difficultyFilter !== 'all' && song.difficulty !== difficultyFilter) {
        return false
      }
      return true
    })
  }, [kindFilter, genreFilter, techFilter, songCatFilter, difficultyFilter])

  const filteredLicks = useMemo(() => {
    if (
      kindFilter === 'song' ||
      kindFilter === 'drill' ||
      kindFilter === 'saved' ||
      techFilter !== 'all' ||
      songCatFilter !== 'all'
    )
      return []
    return CURATED_LICKS.filter((lick) => {
      if (genreFilter !== 'all' && lick.genre !== genreFilter) return false
      if (difficultyFilter !== 'all' && lick.difficulty !== difficultyFilter)
        return false
      if (matchModeOnly && lick.scale !== scale) return false
      return true
    })
  }, [
    kindFilter,
    genreFilter,
    techFilter,
    songCatFilter,
    difficultyFilter,
    matchModeOnly,
    scale,
  ])

  const filteredDrills = useMemo(() => {
    if (
      kindFilter === 'song' ||
      kindFilter === 'lick' ||
      kindFilter === 'saved' ||
      genreFilter !== 'all' ||
      songCatFilter !== 'all'
    )
      return []
    return proceduralDrills.filter((drill) => {
      if (techFilter !== 'all' && drill.techniqueCategory !== techFilter)
        return false
      if (difficultyFilter !== 'all' && drill.difficulty !== difficultyFilter)
        return false
      return true
    })
  }, [
    kindFilter,
    genreFilter,
    techFilter,
    songCatFilter,
    difficultyFilter,
    proceduralDrills,
  ])

  const filteredSaved = useMemo(() => {
    if (kindFilter !== 'saved' && kindFilter !== 'all') return []
    if (techFilter !== 'all' || songCatFilter !== 'all') return []
    return savedRiffs.filter((rec) => {
      if (genreFilter !== 'all' && rec.lick.genre !== genreFilter) return false
      if (
        difficultyFilter !== 'all' &&
        rec.lick.difficulty !== difficultyFilter
      )
        return false
      return true
    })
  }, [
    kindFilter,
    genreFilter,
    techFilter,
    songCatFilter,
    difficultyFilter,
    savedRiffs,
  ])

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
      title={isExercisesTab ? 'Songbook, Licks & Drills' : 'Settings'}
      size={isExercisesTab ? 'xl' : 'md'}
      compact
      headerContent={
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className="inline-flex items-center rounded-lg border border-white/12 bg-[#070d16] p-0.5 shrink-0"
              role="tablist"
              aria-label="Settings sections"
            >
              <button
                type="button"
                role="tab"
                aria-selected={!isExercisesTab}
                onClick={() => onTabChange('settings')}
                className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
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
                className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                  isExercisesTab
                    ? 'bg-[color:var(--accent-character)]/22 text-[color:var(--accent-character-glow)] border border-[color:var(--accent-character)]/45'
                    : 'text-white/60 hover:text-white border border-transparent'
                }`}
              >
                Songs, Licks &amp; Drills
              </button>
            </div>

            {isExercisesTab ? (
              <span className="hidden md:inline-flex items-center gap-1.5 text-[11px] text-white/55 font-mono truncate">
                <span className="w-1.5 h-1.5 rounded-full bg-[color:var(--accent-root)] shrink-0" />
                {root} {getScaleLabel(scale)}
              </span>
            ) : null}
          </div>

          {isExercisesTab && activeExerciseId ? (
            <button
              type="button"
              onClick={() => {
                onClearExercise()
              }}
              className="text-[11px] font-medium text-white/60 hover:text-white px-2 py-1 rounded-md border border-white/12 hover:border-white/25 transition-colors cursor-pointer shrink-0"
            >
              Clear Active
            </button>
          ) : null}
        </div>
      }
      onClose={() => {
        handleFretsBlur()
        onClose()
      }}
      clsBtn={clsBtn}
      footer={
        <>
          <span>
            {isExercisesTab
              ? `${filteredSongs.length} songs & fingerstyle · ${filteredLicks.length} genre licks · ${filteredDrills.length} drills${savedRiffs.length > 0 ? ` · ${savedRiffs.length} saved` : ''}`
              : 'Preferences save automatically.'}
          </span>
          <span>Press Esc to close</span>
        </>
      }
    >
      {!isExercisesTab ? (
        <div className="flex-1 min-h-0 overflow-y-auto pr-0.5">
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
        </div>
      ) : (
        /* LICKS & DRILLS TAB */
        <div className="flex-1 min-h-0 flex flex-col">
          {/* Compact filter controls row */}
          <div className="shrink-0 flex flex-wrap items-center justify-between gap-1.5 mb-2 pb-2 border-b border-white/10">
            <div className="flex items-center gap-1.5 flex-wrap">
              <div className="inline-flex rounded-lg border border-white/12 bg-[#070d16] p-0.5 text-[11px]">
                {(
                  [
                    ['all', 'All'],
                    ['song', `Songbook (${RESOLVED_SONGS.length})`],
                    ['lick', 'Genre Licks'],
                    ['drill', 'Techniques'],
                    ['saved', `Saved (${savedRiffs.length})`],
                  ] as const
                ).map(([val, lbl]) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => {
                      setKindFilter(val)
                      if (val === 'song') {
                        setGenreFilter('all')
                        setTechFilter('all')
                      }
                      if (val === 'lick' || val === 'saved') {
                        setTechFilter('all')
                        setSongCatFilter('all')
                      }
                      if (val === 'drill') {
                        setGenreFilter('all')
                        setSongCatFilter('all')
                      }
                    }}
                    className={`px-2 py-0.5 rounded-md font-medium transition-colors cursor-pointer ${
                      kindFilter === val
                        ? val === 'song'
                          ? 'bg-[color:var(--accent-root)]/22 text-[#7ef0f4]'
                          : 'bg-white/12 text-white'
                        : 'text-white/55 hover:text-white/85'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={onLaunchDailyRiff}
                className="px-2 py-1 rounded-lg border border-[color:var(--accent-character)]/45 bg-[color:var(--accent-character)]/14 hover:bg-[color:var(--accent-character)]/24 text-[11px] font-semibold text-[color:var(--accent-character-glow)] cursor-pointer transition-colors"
                title="Load today's Riff of the Day"
              >
                ★ Daily Riff
              </button>

              {kindFilter === 'song' || kindFilter === 'all' ? (
                <select
                  aria-label="Filter by songbook category"
                  value={songCatFilter}
                  onChange={(e) => {
                    const v = e.target.value as SongCategoryId | 'all'
                    setSongCatFilter(v)
                    if (v !== 'all') {
                      setGenreFilter('all')
                      setTechFilter('all')
                    }
                  }}
                  className="bg-[#070d16] text-white text-[11px] font-medium border border-white/14 rounded-lg px-2 py-1 cursor-pointer focus:outline-none focus:ring-2 focus:ring-[color:var(--accent-root)]/50"
                >
                  <option value="all" className="bg-[#0b1320]">
                    All Songbook
                  </option>
                  {SONG_CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id} className="bg-[#0b1320]">
                      {c.name}
                    </option>
                  ))}
                </select>
              ) : null}

              {kindFilter !== 'drill' && kindFilter !== 'song' ? (
                <select
                  aria-label="Filter by genre"
                  value={genreFilter}
                  onChange={(e) => {
                    const v = e.target.value as GenreId | 'all'
                    setGenreFilter(v)
                    if (v !== 'all') {
                      setTechFilter('all')
                      setSongCatFilter('all')
                    }
                  }}
                  className="bg-[#070d16] text-white text-[11px] font-medium border border-white/14 rounded-lg px-2 py-1 cursor-pointer focus:outline-none focus:ring-2 focus:ring-[color:var(--accent-root)]/50"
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
              ) : null}

              {kindFilter !== 'lick' &&
              kindFilter !== 'song' &&
              kindFilter !== 'saved' ? (
                <select
                  aria-label="Filter by technique"
                  value={techFilter}
                  onChange={(e) => {
                    const v = e.target.value as TechniqueCategoryId | 'all'
                    setTechFilter(v)
                    if (v !== 'all') {
                      setGenreFilter('all')
                      setSongCatFilter('all')
                    }
                  }}
                  className="bg-[#070d16] text-white text-[11px] font-medium border border-white/14 rounded-lg px-2 py-1 cursor-pointer focus:outline-none focus:ring-2 focus:ring-[color:var(--accent-root)]/50"
                >
                  <option value="all" className="bg-[#0b1320]">
                    All Techniques
                  </option>
                  {TECHNIQUE_CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id} className="bg-[#0b1320]">
                      {c.name}
                    </option>
                  ))}
                </select>
              ) : null}

              <select
                aria-label="Filter by difficulty"
                value={difficultyFilter}
                onChange={(e) =>
                  setDifficultyFilter(
                    e.target.value as ExerciseDifficulty | 'all',
                  )
                }
                className="bg-[#070d16] text-white text-[11px] font-medium border border-white/14 rounded-lg px-2 py-1 cursor-pointer focus:outline-none focus:ring-2 focus:ring-[color:var(--accent-root)]/50"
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

            {kindFilter !== 'song' ? (
              <label className="inline-flex items-center gap-1.5 text-[11px] text-white/70 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={matchModeOnly}
                  onChange={(e) => setMatchModeOnly(e.target.checked)}
                  className="accent-[color:var(--accent-root)]"
                />
                Current mode only
              </label>
            ) : null}
          </div>

          {/* Compact scrollable library grid — fits multiple full rows even on short screens */}
          <div className="flex-1 min-h-0 overflow-y-auto pr-1 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 content-start">
            {filteredSongs.map((song) => {
              const isActive = activeExerciseId === song.id
              const cat = song.songCategory ?? 'christmas'
              const isChristmas = cat === 'christmas'
              return (
                <button
                  key={song.id}
                  type="button"
                  title={song.whyItSounds}
                  onClick={() => onSelectSong(song)}
                  className={`group text-left rounded-lg border px-2.5 py-2 flex flex-col gap-1.5 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--accent-root)] ${
                    isActive
                      ? 'border-[color:var(--accent-root)]/75 bg-[color:var(--accent-root)]/16'
                      : isChristmas
                        ? 'border-emerald-400/25 bg-emerald-400/[0.04] hover:border-emerald-400/55 hover:bg-emerald-400/[0.08]'
                        : 'border-[color:var(--accent-root)]/24 bg-[color:var(--accent-root)]/[0.04] hover:border-[color:var(--accent-root)]/55 hover:bg-[color:var(--accent-root)]/[0.08]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 w-full">
                    <span className="font-semibold text-[12.5px] text-white leading-tight truncate">
                      {song.title}
                    </span>
                    <span
                      className={`text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded border shrink-0 ${DIFFICULTY_STYLES[song.difficulty]}`}
                    >
                      {song.difficulty}
                    </span>
                  </div>

                  {song.composer ? (
                    <span className="text-[10.5px] text-white/50 truncate leading-none">
                      {song.composer}
                    </span>
                  ) : null}

                  <div className="flex items-center justify-between gap-1.5 w-full">
                    <div className="flex items-center gap-1 flex-wrap text-[10px] font-semibold min-w-0">
                      <span
                        className={`px-1.5 py-0.5 rounded ${
                          isChristmas
                            ? 'bg-emerald-400/18 text-emerald-300'
                            : cat === 'classical'
                              ? 'bg-[color:var(--accent-character)]/18 text-[color:var(--accent-character-glow)]'
                              : 'bg-[color:var(--accent-root)]/18 text-[#7ef0f4]'
                        }`}
                      >
                        {SONG_CAT_NAME_BY_ID[cat]}
                      </span>
                      <span className="px-1.5 py-0.5 rounded bg-white/6 text-[#7ef0f4] font-mono">
                        {song.root} {song.scale === 'major' ? 'Maj' : 'Min'}
                      </span>
                      {song.timeSignature ? (
                        <span className="px-1.5 py-0.5 rounded bg-white/8 text-white/75 font-mono">
                          {song.timeSignature}
                        </span>
                      ) : null}
                      <span className="text-white/50 font-mono">
                        {song.bpm} BPM
                      </span>
                    </div>

                    <span
                      className={`shrink-0 text-[10px] font-semibold px-1.5 py-0.5 rounded ${
                        isActive
                          ? 'bg-[color:var(--accent-root)]/25 text-[#7ef0f4]'
                          : 'text-[color:var(--accent-root)] group-hover:bg-[color:var(--accent-root)]/18'
                      }`}
                    >
                      {isActive ? 'Loaded ✓' : 'Play →'}
                    </span>
                  </div>
                </button>
              )
            })}

            {filteredSaved.map((rec) => {
              const isActive = activeExerciseId === rec.lick.id
              const isDropD = rec.tuning === 'drop_d'
              return (
                <div
                  key={`saved-${rec.lick.id}`}
                  className={`group rounded-lg border px-2.5 py-2 flex flex-col gap-1.5 transition-colors ${
                    isActive
                      ? 'border-[color:var(--accent-character)]/75 bg-[color:var(--accent-character)]/14'
                      : 'border-[color:var(--accent-character)]/28 bg-[color:var(--accent-character)]/[0.05] hover:border-[color:var(--accent-character)]/55'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 w-full">
                    <button
                      type="button"
                      title={rec.lick.whyItSounds}
                      onClick={() => onSelectSavedRiff(rec)}
                      className="text-left font-semibold text-[12.5px] text-white leading-tight truncate cursor-pointer flex-1"
                    >
                      ★ {rec.lick.title}
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteSavedRiff(rec.lick.id)}
                      aria-label={`Remove ${rec.lick.title} from saved`}
                      title="Remove saved riff"
                      className="text-white/40 hover:text-white text-xs px-1 cursor-pointer shrink-0"
                    >
                      ×
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-1.5 w-full">
                    <div className="flex items-center gap-1 flex-wrap text-[10px] font-semibold min-w-0">
                      <span className="px-1.5 py-0.5 rounded bg-[color:var(--accent-character)]/18 text-[color:var(--accent-character-glow)]">
                        {GENRE_NAME_BY_ID[rec.lick.genre]}
                      </span>
                      <span className="px-1.5 py-0.5 rounded bg-white/6 text-[#7ef0f4] font-mono">
                        {rec.root} {getScaleLabel(rec.lick.scale)}
                      </span>
                      {isDropD ? (
                        <span className="px-1.5 py-0.5 rounded bg-white/8 text-white/70">
                          Drop D
                        </span>
                      ) : null}
                      <span className="text-white/50 font-mono">
                        {rec.lick.bpm} BPM
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => onSelectSavedRiff(rec)}
                      className={`shrink-0 text-[10px] font-semibold px-1.5 py-0.5 rounded cursor-pointer ${
                        isActive
                          ? 'bg-[color:var(--accent-character)]/25 text-[color:var(--accent-character-glow)]'
                          : 'text-[color:var(--accent-character-glow)] hover:bg-[color:var(--accent-character)]/18'
                      }`}
                    >
                      {isActive ? 'Loaded ✓' : 'Load →'}
                    </button>
                  </div>
                </div>
              )
            })}

            {filteredLicks.map((lick) => {
              const isActive = activeExerciseId === lick.id
              const isDropD = lick.recommendedTuning === 'drop_d'
              return (
                <button
                  key={lick.id}
                  type="button"
                  title={lick.whyItSounds}
                  onClick={() => onSelectLick(lick)}
                  className={`group text-left rounded-lg border px-2.5 py-2 flex flex-col gap-1.5 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--accent-root)] ${
                    isActive
                      ? 'border-[color:var(--accent-root)]/70 bg-[color:var(--accent-root)]/14'
                      : 'border-white/12 bg-white/[0.035] hover:border-[color:var(--accent-root)]/45 hover:bg-white/[0.065]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 w-full">
                    <span className="font-semibold text-[12.5px] text-white leading-tight truncate">
                      {lick.title}
                    </span>
                    <span
                      className={`text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded border shrink-0 ${DIFFICULTY_STYLES[lick.difficulty]}`}
                    >
                      {lick.difficulty}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-1.5 w-full">
                    <div className="flex items-center gap-1 flex-wrap text-[10px] font-semibold min-w-0">
                      <span className="px-1.5 py-0.5 rounded bg-white/8 text-white/80">
                        {GENRE_NAME_BY_ID[lick.genre]}
                      </span>
                      <span className="px-1.5 py-0.5 rounded bg-white/6 text-[#7ef0f4] font-mono">
                        {root} {getScaleLabel(lick.scale)}
                      </span>
                      {isDropD ? (
                        <span className="px-1.5 py-0.5 rounded bg-[color:var(--accent-character)]/18 text-[color:var(--accent-character-glow)]">
                          Drop D
                        </span>
                      ) : null}
                      <span className="text-white/50 font-mono">
                        {lick.bpm} BPM
                      </span>
                    </div>

                    <span
                      className={`shrink-0 text-[10px] font-semibold px-1.5 py-0.5 rounded ${
                        isActive
                          ? 'bg-[color:var(--accent-root)]/25 text-[#7ef0f4]'
                          : 'text-[color:var(--accent-root)] group-hover:bg-[color:var(--accent-root)]/18'
                      }`}
                    >
                      {isActive ? 'Loaded ✓' : 'Load →'}
                    </span>
                  </div>
                </button>
              )
            })}

            {filteredDrills.map((drill) => {
              const isActive = activeExerciseId === drill.id
              return (
                <button
                  key={drill.id}
                  type="button"
                  title={drill.whyItSounds}
                  onClick={() => onSelectDrill(drill)}
                  className={`group text-left rounded-lg border px-2.5 py-2 flex flex-col gap-1.5 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--accent-root)] ${
                    isActive
                      ? 'border-[color:var(--accent-root)]/70 bg-[color:var(--accent-root)]/14'
                      : 'border-white/12 bg-white/[0.035] hover:border-[color:var(--accent-root)]/45 hover:bg-white/[0.065]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 w-full">
                    <span className="font-semibold text-[12.5px] text-white leading-tight truncate">
                      {drill.title}
                    </span>
                    <span
                      className={`text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded border shrink-0 ${DIFFICULTY_STYLES[drill.difficulty]}`}
                    >
                      {drill.difficulty}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-1.5 w-full">
                    <div className="flex items-center gap-1 flex-wrap text-[10px] font-semibold min-w-0">
                      <span className="px-1.5 py-0.5 rounded bg-[color:var(--accent-root)]/16 text-[#7ef0f4]">
                        {drill.techniqueCategory
                          ? TECH_NAME_BY_ID[drill.techniqueCategory]
                          : 'Technique'}
                      </span>
                      <span className="px-1.5 py-0.5 rounded bg-white/6 text-white/75 font-mono">
                        {root} {getScaleLabel(scale)}
                      </span>
                      <span className="text-white/50 font-mono">
                        {drill.bpm} BPM
                      </span>
                    </div>

                    <span
                      className={`shrink-0 text-[10px] font-semibold px-1.5 py-0.5 rounded ${
                        isActive
                          ? 'bg-[color:var(--accent-root)]/25 text-[#7ef0f4]'
                          : 'text-[color:var(--accent-root)] group-hover:bg-[color:var(--accent-root)]/18'
                      }`}
                    >
                      {isActive ? 'Loaded ✓' : 'Load →'}
                    </span>
                  </div>
                </button>
              )
            })}

            {filteredSongs.length === 0 &&
            filteredSaved.length === 0 &&
            filteredLicks.length === 0 &&
            filteredDrills.length === 0 ? (
              <div className="col-span-full rounded-xl border border-white/12 bg-white/[0.03] p-4 text-center text-xs text-white/65">
                {kindFilter === 'saved'
                  ? 'No saved riffs yet — click ★ Daily Riff and hit ☆ Save on any riff you love!'
                  : 'No licks or drills match these filters. Try clearing “Current mode only” or switching genre.'}
              </div>
            ) : null}
          </div>
        </div>
      )}
    </Modal>
  )
}
