// src/App.tsx

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Fretboard from './components/Fretboard'
import {
  SettingsDialog,
  type LibraryKindFilter,
  type SettingsTab,
} from './components/SettingsDialog'
import { HeaderBar } from './components/HeaderBar'
import { BackingTrackDialog } from './components/BackingTrackDialog'
import { AppSplashScreen } from './components/AppSplashScreen'
import { HomeScreen, type HomeLaunchConfig } from './components/HomeScreen'
import {
  ExerciseBar,
  type ExerciseGroupKey,
  type SpeedOption,
} from './components/ExerciseBar'
import { TabSheetOverlay } from './components/TabSheetOverlay'
import { JamCountdownOverlay, JamDrummerBar } from './components/JamDrummerBar'
import { JamStageView } from './components/JamStageView'
import { ChordsView } from './components/ChordsView'
import { TranscribeView } from './components/TranscribeView'
import { DesktopLibrarySidebar } from './components/DesktopLibrarySidebar'
import { DesktopStudioDeck } from './components/DesktopStudioDeck'
import { OnboardingModal } from './components/OnboardingModal'
import { StudioTourOverlay } from './components/StudioTourOverlay'
import { useIsDesktopStudio } from './hooks/useIsDesktopStudio'
import { usePwaInstall } from './hooks/usePwaInstall'
import { useWakeLock } from './hooks/useWakeLock'
import {
  BEGINNER_START_PRESET,
  hasSeenStudioTour,
  markOnboardingSeen,
  markStudioTourSeen,
} from './utils/onboarding'

import {
  getDefaultToneForGenre,
  getDefaultToneForTechnique,
  guitarAudio,
  type GuitarToneId,
} from './utils/audio'
import { generateDailyJam, type DailyJamBundle } from './utils/dailyJam'
import {
  generateDailyRiff,
  loadSavedRiffs,
  persistSavedRiffs,
  type SavedRiffRecord,
} from './utils/dailyRiff'
import {
  drumEngine,
  getDefaultGrooveForGenre,
  type DrumGrooveId,
} from './utils/drums'
import { jamDrummer, type JamPlaybackSnapshot } from './utils/jamTracks'
import {
  generateProceduralDrills,
  resolveCuratedLick,
  type CuratedLickDef,
  type ResolvedExercise,
  type SongCategoryId,
} from './utils/exercises'
import { getFeaturedLickForGenre } from './utils/licks'
import {
  getBeatsPerMeasure,
  getSongById,
  getSongsForCategory,
} from './utils/songs'
import { GENRE_PRESETS, type GenreId } from './utils/genres'
import type { ScaleKey } from './utils/scales'
import { getScaleLabel } from './utils/scales'
import type { KeyName } from './utils/keys'
import type { TuningId } from './utils/music'
import { getPositionCount, type PositionSpan } from './utils/patterns'

import {
  btnClass,
  btnPrimaryClass,
  chipClass,
  clampMod,
  panelClass,
} from './utils/ui'

import {
  getBackingTracks,
  hasPlayableBackingTrack,
  isPlayableTrack,
} from './utils/backingTracks'

import {
  clampFrets,
  DEFAULT_PREFS,
  loadPrefs,
  savePrefs,
  type LabelType,
} from './utils/storage'

type AppView = 'splash' | 'home' | 'studio' | 'chords' | 'jam' | 'transcribe'

type ActiveExerciseSelection =
  | { kind: 'lick'; lick: CuratedLickDef }
  | { kind: 'drill'; drillId: string }
  | { kind: 'song'; songId: string }
  | null

function computeStepDurationSec(
  exercise: ResolvedExercise,
  stepIndex: number,
  speed: SpeedOption,
): { stepSec: number; beatBefore: number; beatAfter: number } {
  const effectiveBpm = Math.max(30, exercise.bpm * speed)
  const beatSec = 60 / effectiveBpm

  let beatBefore = 0
  for (let i = 0; i < stepIndex; i++) {
    beatBefore += exercise.steps[i]?.durationBeats ?? 0.5
  }

  const rawBeats = exercise.steps[stepIndex]?.durationBeats ?? 0.5
  const beatAfter = beatBefore + rawBeats

  // Apply musical swing ratio (~62/38) to 8th-note pairs when feel === 'swing'
  let swungBeats = rawBeats
  if (exercise.feel === 'swing' && Math.abs(rawBeats - 0.5) < 0.01) {
    const frac = beatBefore - Math.floor(beatBefore)
    swungBeats = frac < 0.25 ? 0.62 : 0.38
  }

  return {
    stepSec: Math.max(0.08, swungBeats * beatSec),
    beatBefore,
    beatAfter,
  }
}

export default function App() {
  const [view, setView] = useState<AppView>('splash')
  const [isLandscape, setIsLandscape] = useState<boolean>(true)
  const [guideOpen, setGuideOpen] = useState<boolean>(false)
  const [studioTourOpen, setStudioTourOpen] = useState<boolean>(false)
  const [desktopSidebarCollapsed, setDesktopSidebarCollapsed] =
    useState<boolean>(false)
  const isDesktopStudio = useIsDesktopStudio()
  const pwaInstall = usePwaInstall()

  useEffect(() => {
    const mq = window.matchMedia('(orientation: landscape)')
    const onChange = () => setIsLandscape(mq.matches)

    setIsLandscape(mq.matches)

    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', onChange)
      return () => mq.removeEventListener('change', onChange)
    } else {
      mq.addListener(onChange)
      return () => mq.removeListener(onChange)
    }
  }, [])

  useEffect(() => {
    if (!isLandscape) return

    const anyScreen = screen as unknown as {
      orientation?: { lock?: (v: 'landscape') => Promise<void> }
    }

    anyScreen.orientation?.lock?.('landscape').catch(() => {})
  }, [isLandscape])

  // Persisted fretboard state
  const [initialPrefs] = useState(() => loadPrefs())

  const [root, setRoot] = useState<KeyName>(initialPrefs.root)
  const [scale, setScale] = useState<ScaleKey>(initialPrefs.scale)
  const [tuning, setTuning] = useState<TuningId>(initialPrefs.tuning)
  const [labelType, setLabelType] = useState<LabelType>(initialPrefs.labelType)
  const [theme] = useState<'dark' | 'light'>('dark')
  const [fretsCount, setFretsCount] = useState<number>(initialPrefs.fretsCount)
  const [showCharacteristic, setShowCharacteristic] = useState<boolean>(
    initialPrefs.showCharacteristic,
  )

  // Pattern state
  const [patternEnabled, setPatternEnabled] = useState<boolean>(
    initialPrefs.patternEnabled,
  )
  const [patternOffset, setPatternOffset] = useState<number>(
    initialPrefs.patternOffset,
  )
  const [positionSpan, setPositionSpan] = useState<PositionSpan>('1')

  // Active Exercise + live playback transport state
  const [exerciseSelection, setExerciseSelection] =
    useState<ActiveExerciseSelection>(null)
  const [dailyRollIndex, setDailyRollIndex] = useState<number>(0)
  const [savedRiffs, setSavedRiffs] = useState<SavedRiffRecord[]>(() =>
    loadSavedRiffs(),
  )
  const [activeStepIndex, setActiveStepIndex] = useState<number>(0)
  const [isPlaying, setIsPlaying] = useState<boolean>(false)
  const [loopEnabled, setLoopEnabled] = useState<boolean>(true)
  const [clickEnabled, setClickEnabled] = useState<boolean>(false)
  const [drumsEnabled, setDrumsEnabled] = useState<boolean>(false)
  const [drumGroove, setDrumGroove] = useState<DrumGrooveId>('metalcore')
  const [guitarMuted, setGuitarMuted] = useState<boolean>(false)
  const [countInBeats, setCountInBeats] = useState<number | null>(null)
  const [drumJamPlaying, setDrumJamPlaying] = useState<boolean>(false)
  const [drumJamBpm, setDrumJamBpm] = useState<number>(120)
  const [jamDrummerOpen, setJamDrummerOpen] = useState<boolean>(false)
  const [dailyJamRollIndex, setDailyJamRollIndex] = useState<number>(0)
  const [activeDailyJam, setActiveDailyJam] = useState<DailyJamBundle | null>(
    null,
  )
  const jamInitializedRef = useRef<boolean>(false)
  const [jamSnapshot, setJamSnapshot] = useState<JamPlaybackSnapshot>(() =>
    jamDrummer.getSnapshot(),
  )
  const [speed, setSpeed] = useState<SpeedOption>(1)
  const [tone, setTone] = useState<GuitarToneId>('crunch')
  const [tabFullscreen, setTabFullscreen] = useState<boolean>(false)

  useEffect(() => {
    savePrefs({
      root,
      scale,
      tuning,
      labelType,
      fretsCount,
      patternEnabled,
      patternOffset,
      showCharacteristic,
    })
  }, [
    root,
    scale,
    tuning,
    labelType,
    fretsCount,
    patternEnabled,
    patternOffset,
    showCharacteristic,
  ])

  // Settings + Focus + Backing tracks dialogs
  const [settingsOpen, setSettingsOpen] = useState<boolean>(false)
  const [settingsTab, setSettingsTab] = useState<SettingsTab>('settings')
  const [libraryKind, setLibraryKind] = useState<LibraryKindFilter>('all')
  const [focusMode, setFocusMode] = useState<boolean>(false)
  const [btOpen, setBtOpen] = useState<boolean>(false)

  const todayRiff = useMemo(() => generateDailyRiff({ rollIndex: 0 }), [])
  const todayJam = useMemo(() => generateDailyJam({ rollIndex: 0 }), [])

  const isDailyRiffActive =
    exerciseSelection?.kind === 'lick' &&
    exerciseSelection.lick.id.startsWith('daily-')

  const isCurrentRiffSaved = useMemo(() => {
    if (exerciseSelection?.kind !== 'lick') return false
    return savedRiffs.some((r) => r.lick.id === exerciseSelection.lick.id)
  }, [exerciseSelection, savedRiffs])

  const btTracks = useMemo(() => getBackingTracks(root, scale), [root, scale])

  const dark = theme === 'dark'

  const boxCount = useMemo(() => getPositionCount(root, scale), [root, scale])
  const actualOffset = clampMod(patternOffset, boxCount)
  const positionLabel = useMemo(() => {
    if (positionSpan === 'full') return 'Full Neck'
    const spanNum = Math.min(boxCount, Math.max(1, Number(positionSpan)))
    const startPos = actualOffset + 1
    if (spanNum === 1) return `${startPos}/${boxCount}`
    const endPos = clampMod(actualOffset + spanNum - 1, boxCount) + 1
    return `${startPos}–${endPos}/${boxCount}`
  }, [actualOffset, boxCount, positionSpan])

  // Procedural drills adapt live to current root, scale, tuning, frets, position & span
  const proceduralDrills = useMemo(
    () =>
      generateProceduralDrills({
        root,
        scale,
        tuning,
        frets: fretsCount,
        offset: actualOffset,
        span: positionSpan,
      }),
    [root, scale, tuning, fretsCount, actualOffset, positionSpan],
  )

  // Active exercise auto-transposes whenever root, tuning, frets, position, or span changes
  const activeExercise: ResolvedExercise | null = useMemo(() => {
    if (!exerciseSelection) return null
    if (exerciseSelection.kind === 'song') {
      return getSongById(exerciseSelection.songId) ?? null
    }
    if (exerciseSelection.kind === 'lick') {
      return resolveCuratedLick(exerciseSelection.lick, {
        root,
        tuning,
        frets: fretsCount,
        offset: actualOffset,
        span: positionSpan,
      })
    }
    return (
      proceduralDrills.find((d) => d.id === exerciseSelection.drillId) ??
      proceduralDrills[0] ??
      null
    )
  }, [
    exerciseSelection,
    root,
    tuning,
    fretsCount,
    actualOffset,
    positionSpan,
    proceduralDrills,
  ])

  const playStepAudio = useCallback(
    (exercise: ResolvedExercise, idx: number, currentSpeed: SpeedOption) => {
      const step = exercise.steps[idx]
      if (!step) return
      const prevStep = idx > 0 ? exercise.steps[idx - 1] : undefined
      const { stepSec } = computeStepDurationSec(exercise, idx, currentSpeed)
      const effectiveBpm = Math.max(30, exercise.bpm * currentSpeed)
      const beatSec = 60 / effectiveBpm
      const isPoly = Boolean(
        exercise.polyphonic || (step.extraNotes && step.extraNotes.length > 0),
      )

      const primaryDur = step.sustainBeats
        ? Math.min(2.5, Math.max(0.18, step.sustainBeats * beatSec))
        : Math.min(2.5, Math.max(0.18, stepSec * (isPoly ? 1.35 : 1.15)))

      guitarAudio.playNote({
        midi: step.midi,
        durationSec: primaryDur,
        technique: step.technique,
        bendSemitones: step.bendSemitones,
        tone,
        fromMidi: prevStep?.midi,
        stringIdx: step.stringIdx,
        pickStroke: step.pickStroke,
        polyphonic: isPoly,
      })

      if (step.extraNotes) {
        for (const extra of step.extraNotes) {
          const extraDur = extra.sustainBeats
            ? Math.min(2.5, Math.max(0.18, extra.sustainBeats * beatSec))
            : primaryDur
          guitarAudio.playNote({
            midi: extra.midi,
            durationSec: extraDur,
            technique: step.technique,
            tone,
            stringIdx: extra.stringIdx,
            polyphonic: true,
          })
        }
      }
    },
    [tone],
  )

  // Sequencer timer loop during live playback
  const timerRef = useRef<number | null>(null)
  const stepCursorRef = useRef<number>(activeStepIndex)
  stepCursorRef.current = activeStepIndex

  // Subscribe to Virtual Drummer live snapshots and keep harmony synced to fretboard
  useEffect(() => {
    const unsubscribe = jamDrummer.subscribe(setJamSnapshot)
    return () => {
      unsubscribe()
      jamDrummer.stop()
    }
  }, [])

  useEffect(() => {
    jamDrummer.setHarmony({ root, scale, tuning })
  }, [root, scale, tuning])

  useEffect(() => {
    if (view !== 'studio' && view !== 'jam') {
      jamDrummer.stop()
    }
  }, [view])

  const jamDrummerActive = jamSnapshot.status !== 'idle'

  // Keep the screen awake throughout Jam Stage sessions and during any active playback
  const wakeLock = useWakeLock(
    view === 'jam' || jamDrummerActive || isPlaying || drumJamPlaying,
  )

  // Synced Studio Drum Kit + Standalone Free-Explore Drum Jam lifecycle
  useEffect(() => {
    if (view === 'jam' || jamDrummerActive) {
      return
    }
    if (view !== 'studio') {
      drumEngine.stop()
      return
    }
    if (isPlaying && activeExercise && drumsEnabled && countInBeats === null) {
      drumEngine.startLoop(drumGroove, Math.round(activeExercise.bpm * speed))
      return () => drumEngine.stop()
    }
    if (drumJamPlaying && !isPlaying) {
      drumEngine.startLoop(drumGroove, drumJamBpm)
      return () => drumEngine.stop()
    }
    drumEngine.stop()
    return () => drumEngine.stop()
  }, [
    view,
    jamDrummerActive,
    isPlaying,
    activeExercise,
    drumsEnabled,
    countInBeats,
    drumGroove,
    speed,
    drumJamPlaying,
    drumJamBpm,
  ])

  useEffect(() => {
    if (!isPlaying || !activeExercise || view !== 'studio') {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current)
        timerRef.current = null
      }
      setCountInBeats(null)
      return
    }

    let cancelled = false
    let expectedAt = performance.now()

    const scheduleStep = (idx: number) => {
      if (cancelled) return
      const total = activeExercise.steps.length
      if (total === 0) {
        setIsPlaying(false)
        return
      }

      const safeIdx = clampMod(idx, total)
      setActiveStepIndex(safeIdx)

      const { stepSec, beatBefore } = computeStepDurationSec(
        activeExercise,
        safeIdx,
        speed,
      )

      if (clickEnabled) {
        const beatsPerBar = getBeatsPerMeasure(activeExercise.timeSignature)
        const beatFloor = Math.floor(beatBefore + 0.001)
        const isOnBeat = Math.abs(beatBefore - beatFloor) < 0.05
        if (isOnBeat) {
          guitarAudio.playClick(beatFloor % beatsPerBar === 0)
        }
      }

      if (!guitarMuted) {
        playStepAudio(activeExercise, safeIdx, speed)
      }

      expectedAt += stepSec * 1000
      const delayMs = Math.max(8, expectedAt - performance.now())
      timerRef.current = window.setTimeout(() => {
        if (cancelled) return
        if (safeIdx + 1 >= total) {
          if (loopEnabled) {
            expectedAt = performance.now()
            scheduleStep(0)
          } else {
            setIsPlaying(false)
          }
        } else {
          scheduleStep(safeIdx + 1)
        }
      }, delayMs)
    }

    // Play-Along Mode (Drums ON + Guitar Muted) gets a crisp 4-beat stick count-in!
    if (drumsEnabled && guitarMuted) {
      const beatMs = (60 / (activeExercise.bpm * speed)) * 1000
      let remaining = 4
      const tickCountIn = () => {
        if (cancelled) return
        setCountInBeats(remaining)
        guitarAudio.playClick(remaining === 4)
        remaining -= 1
        timerRef.current = window.setTimeout(() => {
          if (cancelled) return
          if (remaining > 0) {
            tickCountIn()
          } else {
            setCountInBeats(null)
            expectedAt = performance.now()
            scheduleStep(stepCursorRef.current)
          }
        }, beatMs)
      }
      tickCountIn()
    } else {
      setCountInBeats(null)
      scheduleStep(stepCursorRef.current)
    }

    return () => {
      cancelled = true
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current)
        timerRef.current = null
      }
    }
  }, [
    isPlaying,
    activeExercise,
    view,
    speed,
    loopEnabled,
    clickEnabled,
    drumsEnabled,
    guitarMuted,
    playStepAudio,
  ])

  const handleSelectStepAndAudition = useCallback(
    (idx: number) => {
      if (!activeExercise) return
      const safeIdx = clampMod(idx, activeExercise.steps.length)
      setIsPlaying(false)
      setActiveStepIndex(safeIdx)
      playStepAudio(activeExercise, safeIdx, speed)
    },
    [activeExercise, playStepAudio, speed],
  )

  const handlePlayFretNote = useCallback(
    (midi: number) => {
      guitarAudio.playNote({
        midi,
        durationSec: 0.65,
        technique: 'pick',
        tone,
      })
    },
    [tone],
  )

  // Keyboard shortcuts in Studio & Jam Stage (Space play/pause, Left/Right step/pos, F focus, M click)
  useEffect(() => {
    if ((view !== 'studio' && view !== 'jam') || settingsOpen || btOpen) return

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'SELECT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return
      }

      if (view === 'jam') {
        if (e.code === 'Space') {
          e.preventDefault()
          const st = jamDrummer.getSnapshot().status
          if (st === 'idle' || st === 'paused') {
            setDrumJamPlaying(false)
            guitarAudio.stopAll()
          }
          jamDrummer.togglePauseResume()
        }
        return
      }

      if (e.code === 'Space' && activeExercise) {
        e.preventDefault()
        setIsPlaying((p) => {
          if (p) guitarAudio.stopAll()
          return !p
        })
      } else if (e.code === 'Space' && jamDrummerOpen && !activeExercise) {
        e.preventDefault()
        const st = jamDrummer.getSnapshot().status
        if (st === 'idle' || st === 'paused') {
          setDrumJamPlaying(false)
          guitarAudio.stopAll()
        }
        jamDrummer.togglePauseResume()
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault()
        if (activeExercise) {
          handleSelectStepAndAudition(activeStepIndex - 1)
        } else if (patternEnabled) {
          setPatternOffset((v) => v - 1)
        }
      } else if (e.key === 'ArrowRight') {
        e.preventDefault()
        if (activeExercise) {
          handleSelectStepAndAudition(activeStepIndex + 1)
        } else if (patternEnabled) {
          setPatternOffset((v) => v + 1)
        }
      } else if (e.key.toLowerCase() === 'f') {
        setFocusMode((f) => !f)
      } else if (e.key.toLowerCase() === 'm' && activeExercise) {
        setClickEnabled((c) => !c)
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [
    view,
    settingsOpen,
    btOpen,
    activeExercise,
    jamDrummerOpen,
    activeStepIndex,
    patternEnabled,
    handleSelectStepAndAudition,
  ])

  const modeLabel = `${root} ${getScaleLabel(scale)}`
  const canShift =
    positionSpan !== 'full' && (patternEnabled || activeExercise !== null)

  const clsPanel = panelClass(dark)
  const clsChip = chipClass(dark)
  const clsBtn = btnClass(dark)
  const clsBtnPrimary = btnPrimaryClass()

  const btUrl = useMemo(() => {
    const firstPlayable = btTracks.find((t) => isPlayableTrack(t))
    return firstPlayable?.url ?? null
  }, [btTracks])

  const hasBtForKey = useCallback(
    (k: KeyName) => hasPlayableBackingTrack(k, scale),
    [scale],
  )

  const handleLaunchPreset = useCallback(
    (config: HomeLaunchConfig) => {
      setIsPlaying(false)
      jamDrummer.stop()
      setJamDrummerOpen(false)
      setRoot(config.root)
      setScale(config.scale)
      setTuning(config.tuning)
      setPatternOffset(0)
      setFocusMode(false)
      if (config.dailyRiff) {
        setPositionSpan('full')
        setDailyRollIndex(config.dailyRiff.rollIndex)
        setExerciseSelection({ kind: 'lick', lick: config.dailyRiff.lick })
        setTone(getDefaultToneForGenre(config.dailyRiff.lick.genre))
        setDrumGroove(getDefaultGrooveForGenre(config.dailyRiff.lick.genre))
        setActiveStepIndex(0)
      } else if (config.genreId) {
        const featured = getFeaturedLickForGenre(config.genreId)
        setPositionSpan('full')
        setExerciseSelection({ kind: 'lick', lick: featured })
        setTone(getDefaultToneForGenre(config.genreId))
        setDrumGroove(getDefaultGrooveForGenre(config.genreId))
        setActiveStepIndex(0)
      } else if (config.techniqueCategory) {
        setPositionSpan('1')
        const drills = generateProceduralDrills({
          root: config.root,
          scale: config.scale,
          tuning: config.tuning,
          frets: fretsCount,
          offset: 0,
          span: '1',
        })
        const firstInCategory =
          drills.find(
            (d) => d.techniqueCategory === config.techniqueCategory,
          ) ?? drills[0]
        if (firstInCategory) {
          setExerciseSelection({ kind: 'drill', drillId: firstInCategory.id })
          setTone(getDefaultToneForTechnique(firstInCategory.techniqueCategory))
        }
        setActiveStepIndex(0)
      } else {
        setPositionSpan('1')
        setExerciseSelection(null)
        setActiveStepIndex(0)
      }
      setView('studio')
      if (!hasSeenStudioTour()) {
        setStudioTourOpen(true)
      }
    },
    [fretsCount],
  )

  const handleSelectLick = useCallback((lick: CuratedLickDef) => {
    setIsPlaying(false)
    jamDrummer.stop()
    setJamDrummerOpen(false)
    setScale(lick.scale)
    setTuning(lick.recommendedTuning)
    setPatternOffset(0)
    setTone(getDefaultToneForGenre(lick.genre))
    setDrumGroove(getDefaultGrooveForGenre(lick.genre))
    setExerciseSelection({ kind: 'lick', lick })
    setActiveStepIndex(0)
    setSettingsOpen(false)
  }, [])

  const handleSelectDrill = useCallback((drill: ResolvedExercise) => {
    setIsPlaying(false)
    jamDrummer.stop()
    setJamDrummerOpen(false)
    setTone(getDefaultToneForTechnique(drill.techniqueCategory))
    setExerciseSelection({ kind: 'drill', drillId: drill.id })
    setActiveStepIndex(0)
    setSettingsOpen(false)
  }, [])

  const handleSelectSong = useCallback((song: ResolvedExercise) => {
    setIsPlaying(false)
    setDrumJamPlaying(false)
    jamDrummer.stop()
    drumEngine.stop()
    guitarAudio.stopAll()
    setJamDrummerOpen(false)
    setRoot(song.root as KeyName)
    setScale(song.scale)
    setTuning(song.tuning)
    setPatternOffset(0)
    setPositionSpan('full')
    setSpeed(1)
    setTone(song.defaultTone ?? 'acoustic')
    setDrumsEnabled(false)
    setExerciseSelection({ kind: 'song', songId: song.id })
    setActiveStepIndex(0)
    setSettingsOpen(false)
    setFocusMode(false)
    setView('studio')
  }, [])

  const handleLaunchSongCategoryFromHome = useCallback(
    (category: SongCategoryId) => {
      const songs = getSongsForCategory(category)
      if (songs.length > 0) {
        handleSelectSong(songs[0])
      }
    },
    [handleSelectSong],
  )

  const handleOpenSongbookFromHome = useCallback(() => {
    setIsPlaying(false)
    guitarAudio.stopAll()
    setFocusMode(false)
    setBtOpen(false)
    setLibraryKind('song')
    setSettingsTab('exercises')
    setSettingsOpen(true)
    setView('studio')
  }, [])

  const handleLaunchDailyRiff = useCallback(() => {
    setIsPlaying(false)
    jamDrummer.stop()
    setJamDrummerOpen(false)
    guitarAudio.stopAll()
    const bundle = generateDailyRiff({ rollIndex: 0 })
    setDailyRollIndex(0)
    setRoot(bundle.recommendedRoot)
    setScale(bundle.lick.scale)
    setTuning(bundle.lick.recommendedTuning)
    setPatternOffset(0)
    setPositionSpan('full')
    setTone(getDefaultToneForGenre(bundle.lick.genre))
    setDrumGroove(getDefaultGrooveForGenre(bundle.lick.genre))
    setExerciseSelection({ kind: 'lick', lick: bundle.lick })
    setActiveStepIndex(0)
    setSettingsOpen(false)
  }, [])

  const handleRollDailyRiff = useCallback(() => {
    setIsPlaying(false)
    guitarAudio.stopAll()
    const nextRoll = dailyRollIndex + 1
    setDailyRollIndex(nextRoll)
    const bundle = generateDailyRiff({ rollIndex: nextRoll })
    setRoot(bundle.recommendedRoot)
    setScale(bundle.lick.scale)
    setTuning(bundle.lick.recommendedTuning)
    setPatternOffset(0)
    setTone(getDefaultToneForGenre(bundle.lick.genre))
    setDrumGroove(getDefaultGrooveForGenre(bundle.lick.genre))
    setExerciseSelection({ kind: 'lick', lick: bundle.lick })
    setActiveStepIndex(0)
  }, [dailyRollIndex])

  const handleToggleSaveRiff = useCallback(() => {
    if (exerciseSelection?.kind !== 'lick') return
    const targetLick = exerciseSelection.lick
    setSavedRiffs((prev) => {
      const exists = prev.some((r) => r.lick.id === targetLick.id)
      const next = exists
        ? prev.filter((r) => r.lick.id !== targetLick.id)
        : [
            {
              lick: targetLick,
              root,
              tuning,
              savedAt: new Date().toISOString(),
            },
            ...prev,
          ].slice(0, 40)
      persistSavedRiffs(next)
      return next
    })
  }, [exerciseSelection, root, tuning])

  const handleSelectSavedRiff = useCallback((record: SavedRiffRecord) => {
    setIsPlaying(false)
    jamDrummer.stop()
    setJamDrummerOpen(false)
    guitarAudio.stopAll()
    setRoot(record.root)
    setScale(record.lick.scale)
    setTuning(record.tuning)
    setPatternOffset(0)
    setPositionSpan('full')
    setTone(getDefaultToneForGenre(record.lick.genre))
    setDrumGroove(getDefaultGrooveForGenre(record.lick.genre))
    setExerciseSelection({ kind: 'lick', lick: record.lick })
    setActiveStepIndex(0)
    setSettingsOpen(false)
  }, [])

  const handleDeleteSavedRiff = useCallback((id: string) => {
    setSavedRiffs((prev) => {
      const next = prev.filter((r) => r.lick.id !== id)
      persistSavedRiffs(next)
      return next
    })
  }, [])

  const handleSwitchGroup = useCallback(
    (group: ExerciseGroupKey) => {
      setIsPlaying(false)
      guitarAudio.stopAll()
      setActiveStepIndex(0)
      if (group === 'daily') {
        handleLaunchDailyRiff()
        return
      }
      if (group === 'saved') {
        if (savedRiffs.length > 0) {
          handleSelectSavedRiff(savedRiffs[0])
        }
        return
      }
      if (group.startsWith('song:')) {
        const songCat = group.slice(5) as SongCategoryId
        const firstInCat = getSongsForCategory(songCat)[0]
        if (firstInCat) {
          handleSelectSong(firstInCat)
        }
        return
      }
      if (group.startsWith('tech:')) {
        const techCat = group.slice(5)
        const firstInCat =
          proceduralDrills.find((d) => d.techniqueCategory === techCat) ??
          proceduralDrills[0]
        if (firstInCat) {
          setTone(getDefaultToneForTechnique(firstInCat.techniqueCategory))
          setExerciseSelection({ kind: 'drill', drillId: firstInCat.id })
        }
        return
      }
      const genreId = group.slice(6) as GenreId
      const featured = getFeaturedLickForGenre(genreId)
      setScale(featured.scale)
      setTuning(featured.recommendedTuning)
      setPatternOffset(0)
      setTone(getDefaultToneForGenre(featured.genre))
      setDrumGroove(getDefaultGrooveForGenre(featured.genre))
      setExerciseSelection({ kind: 'lick', lick: featured })
    },
    [
      proceduralDrills,
      savedRiffs,
      handleLaunchDailyRiff,
      handleSelectSavedRiff,
      handleSelectSong,
    ],
  )

  const handleClearExercise = useCallback(() => {
    setIsPlaying(false)
    guitarAudio.stopAll()
    setTabFullscreen(false)
    setExerciseSelection(null)
    setActiveStepIndex(0)
  }, [])

  const handleCloseGuide = useCallback(() => {
    markOnboardingSeen()
    setGuideOpen(false)
  }, [])

  const handleOpenGuide = useCallback(() => {
    setIsPlaying(false)
    guitarAudio.stopAll()
    setStudioTourOpen(false)
    setGuideOpen(true)
  }, [])

  const handleCloseStudioTour = useCallback(() => {
    markStudioTourSeen()
    setStudioTourOpen(false)
  }, [])

  const handleStartStudioTour = useCallback(() => {
    markOnboardingSeen()
    setGuideOpen(false)
    setIsPlaying(false)
    guitarAudio.stopAll()
    setFocusMode(false)
    setSettingsOpen(false)
    setBtOpen(false)
    setTabFullscreen(false)
    if (view === 'home' && !exerciseSelection) {
      setRoot(BEGINNER_START_PRESET.root)
      setScale(BEGINNER_START_PRESET.scale)
      setTuning(BEGINNER_START_PRESET.tuning)
      setPatternEnabled(true)
      setPatternOffset(0)
      setPositionSpan('1')
      setSpeed(BEGINNER_START_PRESET.speed)
      setTone(BEGINNER_START_PRESET.tone)
      setDrumGroove(BEGINNER_START_PRESET.drumGroove)
      setExerciseSelection({
        kind: 'drill',
        drillId: BEGINNER_START_PRESET.drillId,
      })
      setActiveStepIndex(0)
    }
    setView('studio')
    setStudioTourOpen(true)
  }, [view, exerciseSelection])

  const handleStartBeginner = useCallback(() => {
    markOnboardingSeen()
    setGuideOpen(false)
    setIsPlaying(false)
    setDrumJamPlaying(false)
    jamDrummer.stop()
    setJamDrummerOpen(false)
    drumEngine.stop()
    guitarAudio.stopAll()
    setRoot(BEGINNER_START_PRESET.root)
    setScale(BEGINNER_START_PRESET.scale)
    setTuning(BEGINNER_START_PRESET.tuning)
    setPatternEnabled(true)
    setPatternOffset(0)
    setPositionSpan('1')
    setSpeed(BEGINNER_START_PRESET.speed)
    setTone(BEGINNER_START_PRESET.tone)
    setDrumGroove(BEGINNER_START_PRESET.drumGroove)
    setExerciseSelection({
      kind: 'drill',
      drillId: BEGINNER_START_PRESET.drillId,
    })
    setActiveStepIndex(0)
    setFocusMode(false)
    setSettingsOpen(false)
    setView('studio')
    if (!hasSeenStudioTour()) {
      setStudioTourOpen(true)
    }
  }, [])

  const handleOpenChordsFromHome = useCallback(() => {
    setIsPlaying(false)
    setDrumJamPlaying(false)
    jamDrummer.stop()
    drumEngine.stop()
    guitarAudio.stopAll()
    setFocusMode(false)
    setSettingsOpen(false)
    setBtOpen(false)
    setStudioTourOpen(false)
    setView('chords')
  }, [])

  const handleOpenTranscribeFromHome = useCallback(() => {
    setIsPlaying(false)
    setDrumJamPlaying(false)
    jamDrummer.stop()
    drumEngine.stop()
    guitarAudio.stopAll()
    setFocusMode(false)
    setSettingsOpen(false)
    setBtOpen(false)
    setStudioTourOpen(false)
    setView('transcribe')
  }, [])

  const handleOpenLessonsFromHome = useCallback(() => {
    setIsPlaying(false)
    guitarAudio.stopAll()
    setFocusMode(false)
    setBtOpen(false)
    setLibraryKind('all')
    setSettingsTab('exercises')
    setSettingsOpen(true)
    setView('studio')
  }, [])

  const handleOpenSavedRiffsFromHome = useCallback(() => {
    setIsPlaying(false)
    guitarAudio.stopAll()
    setFocusMode(false)
    setBtOpen(false)
    if (savedRiffs.length > 0) {
      handleSelectSavedRiff(savedRiffs[0])
      setView('studio')
      return
    }
    setSettingsTab('exercises')
    setSettingsOpen(true)
    setView('studio')
  }, [savedRiffs, handleSelectSavedRiff])

  const applyDailyJamBundle = useCallback(
    (bundle: DailyJamBundle, syncNeck: boolean) => {
      jamInitializedRef.current = true
      setActiveDailyJam(bundle)
      if (syncNeck) {
        setRoot(bundle.root)
        setScale(bundle.scale)
        setTuning(bundle.tuning)
        setPatternOffset(0)
      }
      jamDrummer.loadSession(bundle.genreId, bundle.bpm)
    },
    [],
  )

  const handleRollDailyJam = useCallback(() => {
    const nextRoll = dailyJamRollIndex + 1
    setDailyJamRollIndex(nextRoll)
    const nextBundle = generateDailyJam({ rollIndex: nextRoll })
    applyDailyJamBundle(nextBundle, true)
  }, [dailyJamRollIndex, applyDailyJamBundle])

  const handleOpenJamDrummer = useCallback(() => {
    setIsPlaying(false)
    setDrumJamPlaying(false)
    guitarAudio.stopAll()
    drumEngine.stop()
    void drumEngine.preloadSamples()
    if (!jamInitializedRef.current) {
      const freshJam = generateDailyJam({ rollIndex: 0 })
      setDailyJamRollIndex(0)
      applyDailyJamBundle(freshJam, false)
    }
    setTabFullscreen(false)
    setBtOpen(false)
    setSettingsOpen(false)
    setFocusMode(false)
    setExerciseSelection(null)
    setJamDrummerOpen(true)
    setView('jam')
  }, [applyDailyJamBundle])

  const handleToggleJamDrummerDock = useCallback(() => {
    handleOpenJamDrummer()
  }, [handleOpenJamDrummer])

  const handleToggleJamPauseResume = useCallback(() => {
    const st = jamDrummer.getSnapshot().status
    if (st === 'idle' || st === 'paused') {
      setIsPlaying(false)
      setDrumJamPlaying(false)
      guitarAudio.stopAll()
      drumEngine.stop()
    }
    jamDrummer.togglePauseResume()
  }, [])

  const handleStopJamReset = useCallback(() => {
    jamDrummer.stop()
  }, [])

  const handleMatchNeckToGenre = useCallback((genreId: GenreId) => {
    const preset = GENRE_PRESETS.find((g) => g.id === genreId)
    if (!preset) return
    setRoot(preset.defaultKey)
    setScale(preset.scale)
    setTuning(preset.tuning)
    setPatternOffset(0)
  }, [])

  const handleStartJamOutFromHome = useCallback(() => {
    setIsPlaying(false)
    setDrumJamPlaying(false)
    guitarAudio.stopAll()
    drumEngine.stop()
    void drumEngine.preloadSamples()
    const freshJam = generateDailyJam({ rollIndex: 0 })
    setDailyJamRollIndex(0)
    applyDailyJamBundle(freshJam, true)
    setFocusMode(false)
    setSettingsOpen(false)
    setBtOpen(false)
    setTabFullscreen(false)
    setExerciseSelection(null)
    setPatternEnabled(true)
    setJamDrummerOpen(true)
    setView('jam')
  }, [applyDailyJamBundle])

  function onOpenBackingTrack() {
    setIsPlaying(false)
    setBtOpen(true)
  }

  function onOpenTrackUrl(url: string) {
    window.open(url, '_blank', 'noopener,noreferrer')
  }

  const onboardingModal = (
    <OnboardingModal
      open={guideOpen}
      onClose={handleCloseGuide}
      onStartBeginner={handleStartBeginner}
      onStartDailyJam={() => {
        markOnboardingSeen()
        setGuideOpen(false)
        handleStartJamOutFromHome()
      }}
      onStartStudioTour={handleStartStudioTour}
      onExploreHome={handleCloseGuide}
      clsBtn={clsBtn}
      clsBtnPrimary={clsBtnPrimary}
    />
  )

  if (view === 'splash') {
    return (
      <AppSplashScreen
        onStartOnboarding={() => {
          setView('home')
          setGuideOpen(true)
        }}
        onEnterStudio={() => {
          markOnboardingSeen()
          setGuideOpen(false)
          setView('home')
        }}
      />
    )
  }

  const backingTrackDialog = (
    <BackingTrackDialog
      open={btOpen}
      title={`${root} ${getScaleLabel(scale)} Drums & Backing Tracks`}
      tracks={btTracks}
      drumJamPlaying={drumJamPlaying}
      drumGroove={drumGroove}
      drumJamBpm={drumJamBpm}
      onToggleDrumJam={() => {
        setIsPlaying(false)
        jamDrummer.stop()
        guitarAudio.stopAll()
        setDrumJamPlaying((p) => !p)
      }}
      onDrumGrooveChange={setDrumGroove}
      onDrumJamBpmChange={setDrumJamBpm}
      onOpenVirtualDrummer={handleOpenJamDrummer}
      onClose={() => setBtOpen(false)}
      onOpenTrack={onOpenTrackUrl}
      clsBtn={clsBtn}
    />
  )

  if (view === 'jam') {
    return (
      <>
        {!isLandscape && (
          <div className="fixed inset-0 z-50 fm-studio-bg text-white flex items-center justify-center p-6">
            <div className="max-w-sm text-center">
              <div className="text-2xl font-semibold mb-2">
                Rotate your device
              </div>
              <div className="text-white/70">
                Fretboard Studio runs in landscape only.
              </div>
            </div>
          </div>
        )}
        <JamStageView
          snapshot={jamSnapshot}
          root={root}
          scale={scale}
          tuning={tuning}
          activeDailyJam={activeDailyJam}
          screenAwake={wakeLock.active}
          onTogglePauseResume={handleToggleJamPauseResume}
          onStopReset={handleStopJamReset}
          onRollDailyJam={handleRollDailyJam}
          onGenreChange={(g) => {
            jamInitializedRef.current = true
            setActiveDailyJam(null)
            jamDrummer.setGenre(g, true)
          }}
          onMatchNeckToGenre={handleMatchNeckToGenre}
          onBpmChange={(bpm) => jamDrummer.setBpm(bpm)}
          onToggleBass={() =>
            jamDrummer.setBassEnabled(!jamSnapshot.bassEnabled)
          }
          onToggleLoopSection={() =>
            jamDrummer.setLoopSection(!jamSnapshot.loopSection)
          }
          onToggleLoopSong={() => jamDrummer.setLoopSong(!jamSnapshot.loopSong)}
          onSelectSection={(idx) => jamDrummer.selectSection(idx)}
          onOpenBackingTracks={() => setBtOpen(true)}
          onShowNeck={() => {
            setJamDrummerOpen(true)
            setView('studio')
          }}
          onGoHome={() => {
            jamDrummer.stop()
            setJamDrummerOpen(false)
            setBtOpen(false)
            setView('home')
          }}
        />
        {backingTrackDialog}
        {onboardingModal}
      </>
    )
  }

  if (view === 'home') {
    return (
      <>
        <HomeScreen
          savedRoot={root}
          savedScale={scale}
          savedTuning={tuning}
          dailyRiff={todayRiff}
          dailyJam={todayJam}
          savedRiffsCount={savedRiffs.length}
          pwaInstall={pwaInstall}
          onResumeStudio={() => {
            setView('studio')
            if (!hasSeenStudioTour()) {
              setStudioTourOpen(true)
            }
          }}
          onLaunchPreset={handleLaunchPreset}
          onStartBeginner={handleStartBeginner}
          onOpenChords={handleOpenChordsFromHome}
          onOpenTranscribe={handleOpenTranscribeFromHome}
          onOpenLessons={handleOpenLessonsFromHome}
          onOpenSongbook={handleOpenSongbookFromHome}
          onLaunchSongCategory={handleLaunchSongCategoryFromHome}
          onStartJamOut={handleStartJamOutFromHome}
          onOpenSavedRiffs={handleOpenSavedRiffsFromHome}
          onOpenGuide={handleOpenGuide}
        />
        {onboardingModal}
      </>
    )
  }

  if (view === 'transcribe') {
    return (
      <>
        {!isLandscape && (
          <div className="fixed inset-0 z-50 fm-studio-bg text-white flex items-center justify-center p-6">
            <div className="max-w-sm text-center">
              <div className="text-2xl font-semibold mb-2">
                Rotate your device
              </div>
              <div className="text-white/70">
                Fretboard Studio runs in landscape only.
              </div>
            </div>
          </div>
        )}
        <TranscribeView
          onGoHome={() => setView('home')}
          clsBtn={clsBtn}
          clsBtnPrimary={clsBtnPrimary}
        />
        {onboardingModal}
      </>
    )
  }

  if (view === 'chords') {
    return (
      <>
        {!isLandscape && (
          <div className="fixed inset-0 z-50 fm-studio-bg text-white flex items-center justify-center p-6">
            <div className="max-w-sm text-center">
              <div className="text-2xl font-semibold mb-2">
                Rotate your device
              </div>
              <div className="text-white/70">
                Fretboard Studio runs in landscape only.
              </div>
            </div>
          </div>
        )}
        <ChordsView
          onGoHome={() => setView('home')}
          onOpenGuide={handleOpenGuide}
          clsPanel={clsPanel}
          clsBtn={clsBtn}
          clsBtnPrimary={clsBtnPrimary}
        />
        {onboardingModal}
      </>
    )
  }

  return (
    <div className="h-screen overflow-hidden fm-studio-bg text-white flex flex-col">
      {!isLandscape && (
        <div className="fixed inset-0 z-50 fm-studio-bg text-white flex items-center justify-center p-6">
          <div className="max-w-sm text-center">
            <div className="text-2xl font-semibold mb-2">
              Rotate your device
            </div>
            <div className="text-white/70">
              Fretboard Studio runs in landscape only.
            </div>
          </div>
        </div>
      )}

      <div
        className={`flex-1 min-h-0 flex flex-col w-full ${
          isDesktopStudio ? 'px-3 pt-2.5 pb-2.5' : 'px-3.5 pt-2.5 pb-2.5'
        }`}
      >
        <HeaderBar
          focusMode={focusMode}
          root={root}
          scale={scale}
          tuning={tuning}
          onRootChange={(newRoot) => {
            setIsPlaying(false)
            setRoot(newRoot)
            setPatternOffset(0)
            setActiveStepIndex(0)
            if (exerciseSelection?.kind === 'song') {
              setExerciseSelection(null)
            }
          }}
          onScaleChange={(newScale) => {
            setIsPlaying(false)
            setScale(newScale)
            setPatternOffset(0)
            setActiveStepIndex(0)
            if (
              exerciseSelection?.kind === 'song' ||
              (exerciseSelection?.kind === 'lick' &&
                exerciseSelection.lick.scale !== newScale)
            ) {
              setExerciseSelection(null)
            }
          }}
          onTuningChange={(newTuning) => {
            setIsPlaying(false)
            setTuning(newTuning)
            setActiveStepIndex(0)
          }}
          modeLabel={modeLabel}
          patternEnabled={patternEnabled}
          positionLabel={positionLabel}
          positionSpan={positionSpan}
          onPositionSpanChange={(nextSpan) => {
            setIsPlaying(false)
            guitarAudio.stopAll()
            setPositionSpan(nextSpan)
            setActiveStepIndex(0)
          }}
          canShift={canShift}
          onLower={() => {
            setIsPlaying(false)
            setPatternOffset((v) => v - 1)
            setActiveStepIndex(0)
          }}
          onRaise={() => {
            setIsPlaying(false)
            setPatternOffset((v) => v + 1)
            setActiveStepIndex(0)
          }}
          onOpenSettings={() => {
            setIsPlaying(false)
            setSettingsTab('settings')
            setSettingsOpen(true)
          }}
          onOpenExercises={() => {
            setIsPlaying(false)
            setLibraryKind(exerciseSelection?.kind === 'song' ? 'song' : 'all')
            setSettingsTab('exercises')
            setSettingsOpen(true)
          }}
          onOpenGuide={handleOpenGuide}
          hasActiveExercise={activeExercise !== null}
          jamDrummerOpen={jamDrummerOpen && activeExercise === null}
          jamDrummerActive={jamDrummerActive}
          onToggleJamDrummer={handleToggleJamDrummerDock}
          onGoHome={() => {
            setIsPlaying(false)
            setDrumJamPlaying(false)
            jamDrummer.stop()
            drumEngine.stop()
            guitarAudio.stopAll()
            setTabFullscreen(false)
            setSettingsOpen(false)
            setBtOpen(false)
            setFocusMode(false)
            setStudioTourOpen(false)
            setView('home')
          }}
          onEnterFocus={() => setFocusMode(true)}
          onExitFocus={() => setFocusMode(false)}
          btUrl={btUrl}
          drumJamPlaying={drumJamPlaying || jamDrummerActive}
          onOpenBackingTrack={onOpenBackingTrack}
          hasBtForKey={hasBtForKey}
          clsPanel={clsPanel}
          clsChip={clsChip}
          clsBtn={clsBtn}
          clsBtnPrimary={clsBtnPrimary}
        />

        <div
          className={`flex-1 min-h-0 flex ${
            isDesktopStudio ? 'mt-2.5 gap-3' : 'mt-2 flex-col'
          }`}
        >
          {isDesktopStudio && !focusMode ? (
            <DesktopLibrarySidebar
              collapsed={desktopSidebarCollapsed}
              onToggleCollapse={() => setDesktopSidebarCollapsed((c) => !c)}
              activeExercise={activeExercise}
              isPlaying={isPlaying}
              proceduralDrills={proceduralDrills}
              savedRiffs={savedRiffs}
              onSelectSong={handleSelectSong}
              onSelectLick={handleSelectLick}
              onSelectDrill={handleSelectDrill}
              onSelectSavedRiff={handleSelectSavedRiff}
              onLaunchDailyRiff={handleLaunchDailyRiff}
              onDeleteSavedRiff={handleDeleteSavedRiff}
            />
          ) : null}

          <div className="flex-1 min-w-0 min-h-0 flex flex-col">
            <div
              className={
                isDesktopStudio
                  ? focusMode
                    ? 'flex-1 min-h-0 flex items-center'
                    : activeExercise
                      ? 'h-[235px] xl:h-[260px] 2xl:h-[290px] shrink-0'
                      : jamDrummerOpen
                        ? 'h-[235px] xl:h-[265px] 2xl:h-[295px] shrink-0'
                        : 'h-[265px] xl:h-[300px] 2xl:h-[330px] shrink-0'
                  : 'flex-1 min-h-0'
              }
            >
              <div
                className={
                  isDesktopStudio && focusMode
                    ? 'w-full h-full max-h-[440px]'
                    : 'w-full h-full'
                }
              >
                <Fretboard
                  root={root}
                  scale={scale}
                  tuning={tuning}
                  frets={fretsCount}
                  labelType={labelType}
                  theme={theme}
                  patternEnabled={patternEnabled}
                  patternOffset={patternOffset}
                  patternSpan={positionSpan}
                  showCharacteristic={showCharacteristic}
                  activeExercise={activeExercise}
                  activeStepIndex={activeStepIndex}
                  onSelectExerciseStep={handleSelectStepAndAudition}
                  onPlayFretNote={handlePlayFretNote}
                  hideLegend={
                    activeExercise !== null ||
                    jamDrummerOpen ||
                    (isDesktopStudio && !focusMode)
                  }
                  height="100%"
                />
              </div>
            </div>

            {activeExercise ? (
              <ExerciseBar
                exercise={activeExercise}
                proceduralDrills={proceduralDrills}
                savedRiffs={savedRiffs}
                isDailyRiff={isDailyRiffActive}
                isSavedRiff={isCurrentRiffSaved}
                activeStepIndex={activeStepIndex}
                isPlaying={isPlaying}
                loopEnabled={loopEnabled}
                clickEnabled={clickEnabled}
                drumsEnabled={drumsEnabled}
                drumGroove={drumGroove}
                guitarMuted={guitarMuted}
                countInBeats={countInBeats}
                speed={speed}
                tone={tone}
                isDesktopWorkspace={isDesktopStudio && !focusMode}
                onTogglePlay={() => {
                  setDrumJamPlaying(false)
                  setIsPlaying((p) => {
                    if (p) {
                      guitarAudio.stopAll()
                      drumEngine.stop()
                    }
                    return !p
                  })
                }}
                onToggleLoop={() => setLoopEnabled((l) => !l)}
                onToggleClick={() => setClickEnabled((c) => !c)}
                onToggleDrums={() => setDrumsEnabled((d) => !d)}
                onDrumGrooveChange={setDrumGroove}
                onToggleGuitarMuted={() => setGuitarMuted((m) => !m)}
                onSpeedChange={setSpeed}
                onToneChange={setTone}
                onSwitchGroup={handleSwitchGroup}
                onSelectLick={handleSelectLick}
                onSelectDrill={handleSelectDrill}
                onSelectSong={handleSelectSong}
                onSelectSavedRiff={handleSelectSavedRiff}
                onRollDailyRiff={handleRollDailyRiff}
                onToggleSaveRiff={handleToggleSaveRiff}
                onSelectStep={handleSelectStepAndAudition}
                onPrevStep={() =>
                  handleSelectStepAndAudition(activeStepIndex - 1)
                }
                onNextStep={() =>
                  handleSelectStepAndAudition(activeStepIndex + 1)
                }
                onOpenFullscreen={() => setTabFullscreen(true)}
                onOpenLibrary={() => {
                  setIsPlaying(false)
                  setLibraryKind(
                    exerciseSelection?.kind === 'song' ? 'song' : 'all',
                  )
                  setSettingsTab('exercises')
                  setSettingsOpen(true)
                }}
                onCloseExercise={handleClearExercise}
                clsBtn={clsBtn}
              />
            ) : jamDrummerOpen ? (
              <>
                <JamDrummerBar
                  snapshot={jamSnapshot}
                  isDesktopWorkspace={isDesktopStudio && !focusMode}
                  onTogglePlay={handleToggleJamPauseResume}
                  onGenreChange={(g) => {
                    jamInitializedRef.current = true
                    setActiveDailyJam(null)
                    jamDrummer.setGenre(g, true)
                  }}
                  onBpmChange={(bpm) => jamDrummer.setBpm(bpm)}
                  onToggleBass={() =>
                    jamDrummer.setBassEnabled(!jamSnapshot.bassEnabled)
                  }
                  onToggleLoopSection={() =>
                    jamDrummer.setLoopSection(!jamSnapshot.loopSection)
                  }
                  onMatchNeckToGenre={handleMatchNeckToGenre}
                  onSelectSection={(idx) => jamDrummer.selectSection(idx)}
                  onOpenStage={() => setView('jam')}
                  onClose={() => {
                    jamDrummer.stop()
                    setJamDrummerOpen(false)
                  }}
                  clsBtn={clsBtn}
                />
                {isDesktopStudio && !focusMode ? (
                  <DesktopStudioDeck
                    root={root}
                    scale={scale}
                    showCharacteristic={showCharacteristic}
                    patternEnabled={patternEnabled}
                    tone={tone}
                    onToneChange={setTone}
                    onSelectScale={(newScale) => {
                      setIsPlaying(false)
                      setScale(newScale)
                      setPatternOffset(0)
                    }}
                    onPlayNote={handlePlayFretNote}
                    dailyRiff={todayRiff}
                    dailyJam={todayJam}
                    drumJamPlaying={drumJamPlaying}
                    drumGroove={drumGroove}
                    drumJamBpm={drumJamBpm}
                    onToggleDrumJam={() => {
                      setIsPlaying(false)
                      jamDrummer.stop()
                      guitarAudio.stopAll()
                      setDrumJamPlaying((p) => !p)
                    }}
                    onDrumGrooveChange={setDrumGroove}
                    onDrumJamBpmChange={setDrumJamBpm}
                    onLaunchDailyRiff={handleLaunchDailyRiff}
                    onSelectSong={handleSelectSong}
                    onOpenJamStage={handleStartJamOutFromHome}
                    onOpenChords={handleOpenChordsFromHome}
                  />
                ) : null}
              </>
            ) : isDesktopStudio && !focusMode ? (
              <DesktopStudioDeck
                root={root}
                scale={scale}
                showCharacteristic={showCharacteristic}
                patternEnabled={patternEnabled}
                tone={tone}
                onToneChange={setTone}
                onSelectScale={(newScale) => {
                  setIsPlaying(false)
                  setScale(newScale)
                  setPatternOffset(0)
                }}
                onPlayNote={handlePlayFretNote}
                dailyRiff={todayRiff}
                dailyJam={todayJam}
                drumJamPlaying={drumJamPlaying}
                drumGroove={drumGroove}
                drumJamBpm={drumJamBpm}
                onToggleDrumJam={() => {
                  setIsPlaying(false)
                  jamDrummer.stop()
                  guitarAudio.stopAll()
                  setDrumJamPlaying((p) => !p)
                }}
                onDrumGrooveChange={setDrumGroove}
                onDrumJamBpmChange={setDrumJamBpm}
                onLaunchDailyRiff={handleLaunchDailyRiff}
                onSelectSong={handleSelectSong}
                onOpenJamStage={handleStartJamOutFromHome}
                onOpenChords={handleOpenChordsFromHome}
              />
            ) : null}
          </div>
        </div>
      </div>

      {jamDrummerOpen && !activeExercise ? (
        <JamCountdownOverlay snapshot={jamSnapshot} />
      ) : null}

      {activeExercise && tabFullscreen ? (
        <TabSheetOverlay
          exercise={activeExercise}
          proceduralDrills={proceduralDrills}
          savedRiffs={savedRiffs}
          isDailyRiff={isDailyRiffActive}
          isSavedRiff={isCurrentRiffSaved}
          activeStepIndex={activeStepIndex}
          isPlaying={isPlaying}
          loopEnabled={loopEnabled}
          clickEnabled={clickEnabled}
          drumsEnabled={drumsEnabled}
          drumGroove={drumGroove}
          guitarMuted={guitarMuted}
          countInBeats={countInBeats}
          speed={speed}
          tone={tone}
          positionSpan={positionSpan}
          onPositionSpanChange={(nextSpan) => {
            setIsPlaying(false)
            guitarAudio.stopAll()
            setPositionSpan(nextSpan)
            setActiveStepIndex(0)
          }}
          onTogglePlay={() => {
            setDrumJamPlaying(false)
            setIsPlaying((p) => {
              if (p) {
                guitarAudio.stopAll()
                drumEngine.stop()
              }
              return !p
            })
          }}
          onToggleLoop={() => setLoopEnabled((l) => !l)}
          onToggleClick={() => setClickEnabled((c) => !c)}
          onToggleDrums={() => setDrumsEnabled((d) => !d)}
          onDrumGrooveChange={setDrumGroove}
          onToggleGuitarMuted={() => setGuitarMuted((m) => !m)}
          onSpeedChange={setSpeed}
          onToneChange={setTone}
          onSwitchGroup={handleSwitchGroup}
          onSelectLick={handleSelectLick}
          onSelectDrill={handleSelectDrill}
          onSelectSong={handleSelectSong}
          onSelectSavedRiff={handleSelectSavedRiff}
          onRollDailyRiff={handleRollDailyRiff}
          onToggleSaveRiff={handleToggleSaveRiff}
          onSelectStep={handleSelectStepAndAudition}
          onPrevStep={() => handleSelectStepAndAudition(activeStepIndex - 1)}
          onNextStep={() => handleSelectStepAndAudition(activeStepIndex + 1)}
          onOpenLibrary={() => {
            setIsPlaying(false)
            setLibraryKind(exerciseSelection?.kind === 'song' ? 'song' : 'all')
            setSettingsTab('exercises')
            setSettingsOpen(true)
          }}
          onDock={() => setTabFullscreen(false)}
          clsBtn={clsBtn}
        />
      ) : null}

      <SettingsDialog
        open={settingsOpen}
        activeTab={settingsTab}
        onTabChange={setSettingsTab}
        initialLibraryKind={libraryKind}
        root={root}
        scale={scale}
        tuning={tuning}
        onTuningChange={setTuning}
        patternEnabled={patternEnabled}
        onPatternEnabledChange={setPatternEnabled}
        showCharacteristic={showCharacteristic}
        onShowCharacteristicChange={setShowCharacteristic}
        labelType={labelType}
        onLabelTypeChange={setLabelType}
        fretsCount={fretsCount}
        onFretsCountChange={(v) => setFretsCount(clampFrets(v))}
        proceduralDrills={proceduralDrills}
        savedRiffs={savedRiffs}
        activeExerciseId={activeExercise?.id ?? null}
        onSelectLick={handleSelectLick}
        onSelectDrill={handleSelectDrill}
        onSelectSong={handleSelectSong}
        onLaunchDailyRiff={handleLaunchDailyRiff}
        onSelectSavedRiff={handleSelectSavedRiff}
        onDeleteSavedRiff={handleDeleteSavedRiff}
        onClearExercise={handleClearExercise}
        onResetDefaults={() => {
          setTuning(DEFAULT_PREFS.tuning)
          setPatternEnabled(DEFAULT_PREFS.patternEnabled)
          setShowCharacteristic(DEFAULT_PREFS.showCharacteristic)
          setLabelType(DEFAULT_PREFS.labelType)
          setFretsCount(DEFAULT_PREFS.fretsCount)
          setPatternOffset(DEFAULT_PREFS.patternOffset)
        }}
        onClose={() => setSettingsOpen(false)}
        clsBtn={clsBtn}
        clsChip={clsChip}
      />

      {backingTrackDialog}

      <StudioTourOverlay
        open={studioTourOpen && !guideOpen && !focusMode && isLandscape}
        hasActiveExercise={activeExercise !== null}
        onFinish={handleCloseStudioTour}
        onSkip={handleCloseStudioTour}
        clsBtn={clsBtn}
        clsBtnPrimary={clsBtnPrimary}
      />

      {onboardingModal}
    </div>
  )
}
