// src/App.tsx

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Fretboard from './components/Fretboard'
import { SettingsDialog, type SettingsTab } from './components/SettingsDialog'
import { HeaderBar } from './components/HeaderBar'
import { BackingTrackDialog } from './components/BackingTrackDialog'
import { HomeScreen, type HomeLaunchConfig } from './components/HomeScreen'
import {
  ExerciseBar,
  type ExerciseGroupKey,
  type SpeedOption,
} from './components/ExerciseBar'
import { TabSheetOverlay } from './components/TabSheetOverlay'

import {
  getDefaultToneForGenre,
  getDefaultToneForTechnique,
  guitarAudio,
  type GuitarToneId,
} from './utils/audio'
import {
  generateProceduralDrills,
  resolveCuratedLick,
  type CuratedLickDef,
  type ResolvedExercise,
} from './utils/exercises'
import { getFeaturedLickForGenre } from './utils/licks'
import type { GenreId } from './utils/genres'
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

type AppView = 'home' | 'studio'

type ActiveExerciseSelection =
  | { kind: 'lick'; lick: CuratedLickDef }
  | { kind: 'drill'; drillId: string }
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
  const [view, setView] = useState<AppView>('home')
  const [isLandscape, setIsLandscape] = useState<boolean>(true)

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
  const [activeStepIndex, setActiveStepIndex] = useState<number>(0)
  const [isPlaying, setIsPlaying] = useState<boolean>(false)
  const [loopEnabled, setLoopEnabled] = useState<boolean>(true)
  const [clickEnabled, setClickEnabled] = useState<boolean>(false)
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
  const [focusMode, setFocusMode] = useState<boolean>(false)
  const [btOpen, setBtOpen] = useState<boolean>(false)

  const btTracks = useMemo(() => getBackingTracks(root, scale), [root, scale])

  const dark = theme === 'dark'

  const boxCount = useMemo(() => getPositionCount(root, scale), [root, scale])
  const actualOffset = clampMod(patternOffset, boxCount)
  const positionLabel = useMemo(() => {
    if (positionSpan === 'full') return 'Full Neck'
    const spanNum = Math.min(boxCount, Math.max(1, Number(positionSpan)))
    const startPos = actualOffset + 1
    if (spanNum === 1) return `Pos ${startPos} / ${boxCount}`
    const endPos = clampMod(actualOffset + spanNum - 1, boxCount) + 1
    return `Pos ${startPos}–${endPos} / ${boxCount}`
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
      guitarAudio.playNote({
        midi: step.midi,
        durationSec: Math.max(0.18, stepSec * 1.15),
        technique: step.technique,
        bendSemitones: step.bendSemitones,
        tone,
        fromMidi: prevStep?.midi,
        stringIdx: step.stringIdx,
        pickStroke: step.pickStroke,
      })
    },
    [tone],
  )

  // Sequencer timer loop during live playback
  const timerRef = useRef<number | null>(null)
  const stepCursorRef = useRef<number>(activeStepIndex)
  stepCursorRef.current = activeStepIndex

  useEffect(() => {
    if (!isPlaying || !activeExercise || view !== 'studio') {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current)
        timerRef.current = null
      }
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
        const beatFloor = Math.floor(beatBefore + 0.001)
        const isOnBeat = Math.abs(beatBefore - beatFloor) < 0.05
        if (isOnBeat) {
          guitarAudio.playClick(beatFloor % 4 === 0)
        }
      }

      playStepAudio(activeExercise, safeIdx, speed)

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

    scheduleStep(stepCursorRef.current)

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

  // Keyboard shortcuts in Studio (Space play/pause, Left/Right step/pos, F focus, M click)
  useEffect(() => {
    if (view !== 'studio' || settingsOpen || btOpen) return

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

      if (e.code === 'Space' && activeExercise) {
        e.preventDefault()
        setIsPlaying((p) => {
          if (p) guitarAudio.stopAll()
          return !p
        })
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
      setRoot(config.root)
      setScale(config.scale)
      setTuning(config.tuning)
      setPatternOffset(0)
      setFocusMode(false)
      if (config.genreId) {
        const featured = getFeaturedLickForGenre(config.genreId)
        setPositionSpan('full')
        setExerciseSelection({ kind: 'lick', lick: featured })
        setTone(getDefaultToneForGenre(config.genreId))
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
    },
    [fretsCount],
  )

  const handleSelectLick = useCallback((lick: CuratedLickDef) => {
    setIsPlaying(false)
    setScale(lick.scale)
    setTuning(lick.recommendedTuning)
    setPatternOffset(0)
    setTone(getDefaultToneForGenre(lick.genre))
    setExerciseSelection({ kind: 'lick', lick })
    setActiveStepIndex(0)
    setSettingsOpen(false)
  }, [])

  const handleSelectDrill = useCallback((drill: ResolvedExercise) => {
    setIsPlaying(false)
    setTone(getDefaultToneForTechnique(drill.techniqueCategory))
    setExerciseSelection({ kind: 'drill', drillId: drill.id })
    setActiveStepIndex(0)
    setSettingsOpen(false)
  }, [])

  const handleSwitchGroup = useCallback(
    (group: ExerciseGroupKey) => {
      setIsPlaying(false)
      setActiveStepIndex(0)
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
      setExerciseSelection({ kind: 'lick', lick: featured })
    },
    [proceduralDrills],
  )

  const handleClearExercise = useCallback(() => {
    setIsPlaying(false)
    guitarAudio.stopAll()
    setTabFullscreen(false)
    setExerciseSelection(null)
    setActiveStepIndex(0)
  }, [])

  function onOpenBackingTrack() {
    setIsPlaying(false)
    setBtOpen(true)
  }

  function onOpenTrackUrl(url: string) {
    window.open(url, '_blank', 'noopener,noreferrer')
  }

  if (view === 'home') {
    return (
      <HomeScreen
        savedRoot={root}
        savedScale={scale}
        savedTuning={tuning}
        onResumeStudio={() => setView('studio')}
        onLaunchPreset={handleLaunchPreset}
        clsBtnPrimary={clsBtnPrimary}
      />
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
              Fretboard Modes runs in landscape only.
            </div>
          </div>
        </div>
      )}

      <div className="flex-1 min-h-0 flex flex-col px-3.5 pt-2.5 pb-2.5">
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
          }}
          onScaleChange={(newScale) => {
            setIsPlaying(false)
            setScale(newScale)
            setPatternOffset(0)
            setActiveStepIndex(0)
            if (
              exerciseSelection?.kind === 'lick' &&
              exerciseSelection.lick.scale !== newScale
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
            setSettingsTab('exercises')
            setSettingsOpen(true)
          }}
          hasActiveExercise={activeExercise !== null}
          onGoHome={() => {
            setIsPlaying(false)
            guitarAudio.stopAll()
            setTabFullscreen(false)
            setSettingsOpen(false)
            setBtOpen(false)
            setFocusMode(false)
            setView('home')
          }}
          onEnterFocus={() => setFocusMode(true)}
          onExitFocus={() => setFocusMode(false)}
          btUrl={btUrl}
          onOpenBackingTrack={onOpenBackingTrack}
          hasBtForKey={hasBtForKey}
          clsPanel={clsPanel}
          clsChip={clsChip}
          clsBtn={clsBtn}
          clsBtnPrimary={clsBtnPrimary}
        />

        <div className="flex-1 min-h-0 mt-2 flex flex-col">
          <div className="flex-1 min-h-0">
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
              hideLegend={activeExercise !== null}
              height="100%"
            />
          </div>

          {activeExercise ? (
            <ExerciseBar
              exercise={activeExercise}
              proceduralDrills={proceduralDrills}
              activeStepIndex={activeStepIndex}
              isPlaying={isPlaying}
              loopEnabled={loopEnabled}
              clickEnabled={clickEnabled}
              speed={speed}
              tone={tone}
              onTogglePlay={() =>
                setIsPlaying((p) => {
                  if (p) guitarAudio.stopAll()
                  return !p
                })
              }
              onToggleLoop={() => setLoopEnabled((l) => !l)}
              onToggleClick={() => setClickEnabled((c) => !c)}
              onSpeedChange={setSpeed}
              onToneChange={setTone}
              onSwitchGroup={handleSwitchGroup}
              onSelectLick={handleSelectLick}
              onSelectDrill={handleSelectDrill}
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
                setSettingsTab('exercises')
                setSettingsOpen(true)
              }}
              onCloseExercise={handleClearExercise}
              clsBtn={clsBtn}
            />
          ) : null}
        </div>
      </div>

      {activeExercise && tabFullscreen ? (
        <TabSheetOverlay
          exercise={activeExercise}
          proceduralDrills={proceduralDrills}
          activeStepIndex={activeStepIndex}
          isPlaying={isPlaying}
          loopEnabled={loopEnabled}
          clickEnabled={clickEnabled}
          speed={speed}
          tone={tone}
          positionSpan={positionSpan}
          onPositionSpanChange={(nextSpan) => {
            setIsPlaying(false)
            guitarAudio.stopAll()
            setPositionSpan(nextSpan)
            setActiveStepIndex(0)
          }}
          onTogglePlay={() =>
            setIsPlaying((p) => {
              if (p) guitarAudio.stopAll()
              return !p
            })
          }
          onToggleLoop={() => setLoopEnabled((l) => !l)}
          onToggleClick={() => setClickEnabled((c) => !c)}
          onSpeedChange={setSpeed}
          onToneChange={setTone}
          onSwitchGroup={handleSwitchGroup}
          onSelectLick={handleSelectLick}
          onSelectDrill={handleSelectDrill}
          onSelectStep={handleSelectStepAndAudition}
          onPrevStep={() => handleSelectStepAndAudition(activeStepIndex - 1)}
          onNextStep={() => handleSelectStepAndAudition(activeStepIndex + 1)}
          onOpenLibrary={() => {
            setIsPlaying(false)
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
        activeExerciseId={activeExercise?.id ?? null}
        onSelectLick={handleSelectLick}
        onSelectDrill={handleSelectDrill}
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

      <BackingTrackDialog
        open={btOpen}
        title={`${root} ${getScaleLabel(scale)} Backing Tracks`}
        tracks={btTracks}
        onClose={() => setBtOpen(false)}
        onOpenTrack={onOpenTrackUrl}
        clsBtn={clsBtn}
      />
    </div>
  )
}
