// src/components/DesktopLibrarySidebar.tsx

import { useMemo, useState } from 'react'
import type { SavedRiffRecord } from '../utils/dailyRiff'
import {
  TECHNIQUE_CATEGORIES,
  type CuratedLickDef,
  type ResolvedExercise,
  type SongCategoryId,
  type TechniqueCategoryId,
} from '../utils/exercises'
import { GENRE_PRESETS, type GenreId } from '../utils/genres'
import { CURATED_LICKS } from '../utils/licks'
import { RESOLVED_SONGS, SONG_CATEGORIES } from '../utils/songs'

type SidebarSection = 'songs' | 'licks' | 'drills' | 'saved'

export type DesktopLibrarySidebarProps = {
  collapsed: boolean
  onToggleCollapse: () => void
  activeExercise: ResolvedExercise | null
  isPlaying: boolean
  proceduralDrills: readonly ResolvedExercise[]
  savedRiffs: readonly SavedRiffRecord[]
  onSelectSong: (song: ResolvedExercise) => void
  onSelectLick: (lick: CuratedLickDef) => void
  onSelectDrill: (drill: ResolvedExercise) => void
  onSelectSavedRiff: (record: SavedRiffRecord) => void
  onLaunchDailyRiff: () => void
  onDeleteSavedRiff: (id: string) => void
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

function SidebarIcon({ collapsed }: { collapsed: boolean }) {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="M9 4v16" />
      {collapsed ? <path d="m13 9 3 3-3 3" /> : <path d="m15 9-3 3 3 3" />}
    </svg>
  )
}

export function DesktopLibrarySidebar({
  collapsed,
  onToggleCollapse,
  activeExercise,
  isPlaying,
  proceduralDrills,
  savedRiffs,
  onSelectSong,
  onSelectLick,
  onSelectDrill,
  onSelectSavedRiff,
  onLaunchDailyRiff,
  onDeleteSavedRiff,
}: DesktopLibrarySidebarProps) {
  const [section, setSection] = useState<SidebarSection>(() => {
    if (activeExercise?.kind === 'lick') return 'licks'
    if (activeExercise?.kind === 'drill') return 'drills'
    return 'songs'
  })
  const [search, setSearch] = useState('')
  const [songCat, setSongCat] = useState<SongCategoryId | 'all'>('all')
  const [genreFilter, setGenreFilter] = useState<GenreId | 'all'>('all')
  const [techFilter, setTechFilter] = useState<TechniqueCategoryId | 'all'>(
    'all',
  )

  const q = search.trim().toLowerCase()

  const filteredSongs = useMemo(() => {
    return RESOLVED_SONGS.filter((s) => {
      if (songCat !== 'all' && s.songCategory !== songCat) return false
      if (q) {
        const hay = `${s.title} ${s.composer ?? ''} ${s.root}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }, [songCat, q])

  const filteredLicks = useMemo(() => {
    return CURATED_LICKS.filter((l) => {
      if (genreFilter !== 'all' && l.genre !== genreFilter) return false
      if (q) {
        const hay =
          `${l.title} ${GENRE_NAME_BY_ID[l.genre]} ${l.scale}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }, [genreFilter, q])

  const filteredDrills = useMemo(() => {
    return proceduralDrills.filter((d) => {
      if (techFilter !== 'all' && d.techniqueCategory !== techFilter)
        return false
      if (q) {
        const hay =
          `${d.title} ${d.techniqueCategory ? TECH_NAME_BY_ID[d.techniqueCategory] : ''}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }, [proceduralDrills, techFilter, q])

  const filteredSaved = useMemo(() => {
    if (!q) return savedRiffs
    return savedRiffs.filter((r) =>
      `${r.lick.title} ${GENRE_NAME_BY_ID[r.lick.genre]}`
        .toLowerCase()
        .includes(q),
    )
  }, [savedRiffs, q])

  if (collapsed) {
    return (
      <aside
        aria-label="Library sidebar collapsed"
        className="w-10 shrink-0 rounded-2xl fm-glass-panel flex flex-col items-center py-2.5 gap-2.5"
      >
        <button
          type="button"
          onClick={onToggleCollapse}
          title="Expand Songbook & Licks Library"
          aria-label="Expand Songbook & Licks Library"
          className="w-7 h-7 rounded-lg border border-white/14 bg-white/[0.06] hover:bg-white/[0.14] text-white/80 hover:text-white inline-flex items-center justify-center cursor-pointer transition-colors"
        >
          <SidebarIcon collapsed />
        </button>

        <button
          type="button"
          onClick={onLaunchDailyRiff}
          title="Load Daily Riff"
          aria-label="Load Daily Riff"
          className="w-7 h-7 rounded-lg border border-[color:var(--accent-character)]/45 bg-[color:var(--accent-character)]/14 hover:bg-[color:var(--accent-character)]/25 text-[color:var(--accent-character-glow)] text-xs font-bold inline-flex items-center justify-center cursor-pointer transition-colors"
        >
          ★
        </button>

        <div className="mt-2 [writing-mode:vertical-rl] rotate-180 text-[10px] font-semibold uppercase tracking-[0.2em] text-white/40 select-none">
          Library
        </div>
      </aside>
    )
  }

  return (
    <aside
      aria-label="Songbook, Licks & Drills Library"
      className="w-[272px] xl:w-[292px] shrink-0 rounded-2xl fm-glass-panel flex flex-col min-h-0 overflow-hidden"
    >
      {/* Top sidebar header */}
      <div className="shrink-0 px-3 pt-2.5 pb-2 border-b border-white/10 flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="text-xs font-bold uppercase tracking-wider text-white/90 truncate">
              Studio Library
            </span>
            <button
              type="button"
              onClick={onLaunchDailyRiff}
              title="Load today's Daily Riff"
              className="px-1.5 py-0.5 rounded-md border border-[color:var(--accent-character)]/45 bg-[color:var(--accent-character)]/14 hover:bg-[color:var(--accent-character)]/24 text-[10px] font-bold text-[color:var(--accent-character-glow)] cursor-pointer transition-colors shrink-0"
            >
              ★ Daily
            </button>
          </div>

          <button
            type="button"
            onClick={onToggleCollapse}
            title="Collapse Library Sidebar"
            aria-label="Collapse Library Sidebar"
            className="w-6 h-6 rounded-md border border-white/12 bg-white/[0.04] hover:bg-white/12 text-white/65 hover:text-white inline-flex items-center justify-center cursor-pointer transition-colors shrink-0"
          >
            <SidebarIcon collapsed={false} />
          </button>
        </div>

        {/* Section Tabs */}
        <div
          className="grid grid-cols-4 gap-0.5 rounded-lg border border-white/12 bg-[#070d16] p-0.5 text-[10.5px]"
          role="tablist"
          aria-label="Library categories"
        >
          {(
            [
              ['songs', `Songs`],
              ['licks', `Licks`],
              ['drills', `Drills`],
              ['saved', `Saved`],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={section === id}
              onClick={() => setSection(id)}
              className={`py-1 rounded-md font-semibold transition-colors cursor-pointer ${
                section === id
                  ? id === 'songs'
                    ? 'bg-emerald-400/20 text-emerald-300'
                    : 'bg-[color:var(--accent-root)]/22 text-[#7ef0f4]'
                  : 'text-white/55 hover:text-white/85'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Search + Sub-filter */}
        <div className="flex flex-col gap-1.5">
          <div className="relative">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={
                section === 'songs'
                  ? 'Search 29 songs & drills…'
                  : section === 'licks'
                    ? 'Search 35 genre licks…'
                    : section === 'drills'
                      ? 'Search technique drills…'
                      : 'Search saved riffs…'
              }
              aria-label="Search library"
              className="w-full rounded-lg border border-white/12 bg-[#070d16] pl-2.5 pr-7 py-1 text-xs text-white placeholder:text-white/35 focus:outline-none focus:border-[color:var(--accent-root)]/60"
            />
            {search ? (
              <button
                type="button"
                onClick={() => setSearch('')}
                aria-label="Clear search"
                className="absolute right-1.5 top-1/2 -translate-y-1/2 text-white/45 hover:text-white text-xs px-1 cursor-pointer"
              >
                ×
              </button>
            ) : null}
          </div>

          {section === 'songs' ? (
            <div className="grid grid-cols-4 gap-1">
              {(
                [
                  ['all', 'All'],
                  ['christmas', 'Holiday'],
                  ['classical', 'Classic'],
                  ['fingerstyle', 'Drills'],
                ] as const
              ).map(([catId, lbl]) => (
                <button
                  key={catId}
                  type="button"
                  onClick={() => setSongCat(catId)}
                  className={`py-0.5 rounded-md text-[10px] font-semibold border transition-colors cursor-pointer text-center ${
                    songCat === catId
                      ? catId === 'christmas'
                        ? 'border-emerald-400/50 bg-emerald-400/18 text-emerald-300'
                        : 'border-[color:var(--accent-root)]/50 bg-[color:var(--accent-root)]/18 text-[#7ef0f4]'
                      : 'border-white/10 bg-white/[0.03] text-white/60 hover:text-white/90'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
          ) : null}

          {section === 'licks' ? (
            <select
              aria-label="Filter licks by genre"
              value={genreFilter}
              onChange={(e) =>
                setGenreFilter(e.target.value as GenreId | 'all')
              }
              className="w-full rounded-lg border border-white/12 bg-[#070d16] px-2 py-1 text-[11px] font-medium text-white/90 cursor-pointer focus:outline-none focus:border-[color:var(--accent-root)]/60"
            >
              <option value="all" className="bg-[#0b1320]">
                All Genres ({CURATED_LICKS.length})
              </option>
              {GENRE_PRESETS.map((g) => (
                <option key={g.id} value={g.id} className="bg-[#0b1320]">
                  {g.name}
                </option>
              ))}
            </select>
          ) : null}

          {section === 'drills' ? (
            <select
              aria-label="Filter drills by technique"
              value={techFilter}
              onChange={(e) =>
                setTechFilter(e.target.value as TechniqueCategoryId | 'all')
              }
              className="w-full rounded-lg border border-white/12 bg-[#070d16] px-2 py-1 text-[11px] font-medium text-white/90 cursor-pointer focus:outline-none focus:border-[color:var(--accent-root)]/60"
            >
              <option value="all" className="bg-[#0b1320]">
                All Techniques ({proceduralDrills.length})
              </option>
              {TECHNIQUE_CATEGORIES.map((c) => (
                <option key={c.id} value={c.id} className="bg-[#0b1320]">
                  {c.name}
                </option>
              ))}
            </select>
          ) : null}
        </div>
      </div>

      {/* Scrollable item list */}
      <div className="flex-1 min-h-0 overflow-y-auto p-2 space-y-1">
        {section === 'songs'
          ? filteredSongs.map((song) => {
              const isActive = activeExercise?.id === song.id
              const cat = song.songCategory ?? 'christmas'
              const isChristmas = cat === 'christmas'
              return (
                <button
                  key={song.id}
                  type="button"
                  onClick={() => onSelectSong(song)}
                  title={song.whyItSounds}
                  className={`w-full text-left rounded-xl border px-2.5 py-2 transition-all cursor-pointer flex flex-col gap-0.5 ${
                    isActive
                      ? 'border-[color:var(--accent-root)]/70 bg-[color:var(--accent-root)]/16 shadow-[0_0_14px_rgba(40,211,217,0.16)]'
                      : 'border-white/8 bg-white/[0.025] hover:border-white/22 hover:bg-white/[0.06]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="text-xs font-semibold text-white truncate">
                      {song.title}
                    </span>
                    {isActive ? (
                      <span
                        className={`w-2 h-2 rounded-full shrink-0 ${
                          isPlaying
                            ? 'bg-[#35dfe5] animate-pulse'
                            : 'bg-[#35dfe5]'
                        }`}
                      />
                    ) : null}
                  </div>
                  <div className="flex items-center justify-between gap-1.5 text-[10px]">
                    <span
                      className={`font-semibold ${
                        isChristmas
                          ? 'text-emerald-300/90'
                          : cat === 'classical'
                            ? 'text-[color:var(--accent-character-glow)]'
                            : 'text-[#7ef0f4]'
                      }`}
                    >
                      {SONG_CAT_NAME_BY_ID[cat]}
                    </span>
                    <span className="font-mono text-white/45">
                      {song.root} {song.scale === 'major' ? 'Maj' : 'Min'} ·{' '}
                      {song.timeSignature ?? '4/4'} · {song.bpm}
                    </span>
                  </div>
                </button>
              )
            })
          : null}

        {section === 'licks'
          ? filteredLicks.map((lick) => {
              const isActive = activeExercise?.id === lick.id
              return (
                <button
                  key={lick.id}
                  type="button"
                  onClick={() => onSelectLick(lick)}
                  title={lick.whyItSounds}
                  className={`w-full text-left rounded-xl border px-2.5 py-2 transition-all cursor-pointer flex flex-col gap-0.5 ${
                    isActive
                      ? 'border-[color:var(--accent-character)]/70 bg-[color:var(--accent-character)]/14'
                      : 'border-white/8 bg-white/[0.025] hover:border-white/22 hover:bg-white/[0.06]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="text-xs font-semibold text-white truncate">
                      {lick.title}
                    </span>
                    {isActive ? (
                      <span className="w-2 h-2 rounded-full bg-[color:var(--accent-character-glow)] shrink-0" />
                    ) : null}
                  </div>
                  <div className="flex items-center justify-between gap-1.5 text-[10px]">
                    <span className="text-[color:var(--accent-character-glow)] font-semibold">
                      {GENRE_NAME_BY_ID[lick.genre]}
                    </span>
                    <span className="font-mono text-white/45">
                      {lick.recommendedTuning === 'drop_d' ? 'Drop D · ' : ''}
                      {lick.bpm} BPM
                    </span>
                  </div>
                </button>
              )
            })
          : null}

        {section === 'drills'
          ? filteredDrills.map((drill) => {
              const isActive = activeExercise?.id === drill.id
              return (
                <button
                  key={drill.id}
                  type="button"
                  onClick={() => onSelectDrill(drill)}
                  title={drill.whyItSounds}
                  className={`w-full text-left rounded-xl border px-2.5 py-2 transition-all cursor-pointer flex flex-col gap-0.5 ${
                    isActive
                      ? 'border-[color:var(--accent-root)]/70 bg-[color:var(--accent-root)]/16'
                      : 'border-white/8 bg-white/[0.025] hover:border-white/22 hover:bg-white/[0.06]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="text-xs font-semibold text-white truncate">
                      {drill.title}
                    </span>
                    {isActive ? (
                      <span className="w-2 h-2 rounded-full bg-[#35dfe5] shrink-0" />
                    ) : null}
                  </div>
                  <div className="flex items-center justify-between gap-1.5 text-[10px]">
                    <span className="text-[#7ef0f4] font-semibold">
                      {drill.techniqueCategory
                        ? TECH_NAME_BY_ID[drill.techniqueCategory]
                        : 'Technique'}
                    </span>
                    <span className="font-mono text-white/45">
                      {drill.bpm} BPM
                    </span>
                  </div>
                </button>
              )
            })
          : null}

        {section === 'saved' ? (
          filteredSaved.length === 0 ? (
            <div className="rounded-xl border border-white/10 bg-white/[0.02] p-3 text-center text-[11px] text-white/55">
              No saved riffs yet. Click{' '}
              <strong className="text-[color:var(--accent-character-glow)]">
                ★ Daily
              </strong>{' '}
              and save any riff you love.
            </div>
          ) : (
            filteredSaved.map((rec) => {
              const isActive = activeExercise?.id === rec.lick.id
              return (
                <div
                  key={rec.lick.id}
                  className={`rounded-xl border px-2.5 py-2 flex items-center justify-between gap-1.5 transition-all ${
                    isActive
                      ? 'border-[color:var(--accent-character)]/70 bg-[color:var(--accent-character)]/14'
                      : 'border-white/8 bg-white/[0.025] hover:border-white/22 hover:bg-white/[0.06]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onSelectSavedRiff(rec)}
                    className="flex-1 min-w-0 text-left cursor-pointer"
                  >
                    <div className="text-xs font-semibold text-white truncate">
                      ★ {rec.lick.title}
                    </div>
                    <div className="text-[10px] text-white/50 font-mono">
                      {GENRE_NAME_BY_ID[rec.lick.genre]} · {rec.root} ·{' '}
                      {rec.lick.bpm} BPM
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteSavedRiff(rec.lick.id)}
                    aria-label={`Remove ${rec.lick.title}`}
                    title="Remove saved riff"
                    className="text-white/35 hover:text-white text-xs px-1 cursor-pointer shrink-0"
                  >
                    ×
                  </button>
                </div>
              )
            })
          )
        ) : null}

        {(section === 'songs' && filteredSongs.length === 0) ||
        (section === 'licks' && filteredLicks.length === 0) ||
        (section === 'drills' && filteredDrills.length === 0) ? (
          <div className="rounded-xl border border-white/10 bg-white/[0.02] p-3 text-center text-[11px] text-white/55">
            No matches for &ldquo;{search}&rdquo;.
          </div>
        ) : null}
      </div>
    </aside>
  )
}
