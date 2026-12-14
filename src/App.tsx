// src/App.tsx

import { useCallback, useEffect, useMemo, useState } from 'react'
import Fretboard from './components/Fretboard'
import { SettingsDialog, type SettingsTab } from './components/SettingsDialog'
import { HeaderBar } from './components/HeaderBar'
import { BackingTrackDialog } from './components/BackingTrackDialog'
import { HomeScreen, type HomeLaunchConfig } from './components/HomeScreen'
import { ExerciseBar } from './components/ExerciseBar'

import {
  generateProceduralDrills,
  resolveCuratedLick,
  type CuratedLickDef,
  type ResolvedExercise,
} from './utils/exercises'
import { getFeaturedLickForGenre } from './utils/licks'
import type { ScaleKey } from './utils/scales'
import { getScaleLabel } from './utils/scales'
import type { KeyName } from './utils/keys'
import type { TuningId } from './utils/music'
import { getPositionCount } from './utils/patterns'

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

  // Active Exercise (Lick or Procedural Drill) + step cursor
  const [exerciseSelection, setExerciseSelection] =
    useState<ActiveExerciseSelection>(null)
  const [activeStepIndex, setActiveStepIndex] = useState<number>(0)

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
  const positionLabel = `Pos ${actualOffset + 1} / ${boxCount}`

  // Procedural drills adapt live to current root, scale, tuning, frets & position
  const proceduralDrills = useMemo(
    () =>
      generateProceduralDrills({
        root,
        scale,
        tuning,
        frets: fretsCount,
        offset: actualOffset,
      }),
    [root, scale, tuning, fretsCount, actualOffset],
  )

  // Active exercise auto-transposes whenever root, tuning, frets, or position changes!
  const activeExercise: ResolvedExercise | null = useMemo(() => {
    if (!exerciseSelection) return null
    if (exerciseSelection.kind === 'lick') {
      return resolveCuratedLick(exerciseSelection.lick, {
        root,
        tuning,
        frets: fretsCount,
      })
    }
    return (
      proceduralDrills.find((d) => d.id === exerciseSelection.drillId) ??
      proceduralDrills[0] ??
      null
    )
  }, [exerciseSelection, root, tuning, fretsCount, proceduralDrills])

  const modeLabel = `${root} ${getScaleLabel(scale)}`

  const canShift = patternEnabled && !activeExercise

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

  const handleLaunchPreset = useCallback((config: HomeLaunchConfig) => {
    setRoot(config.root)
    setScale(config.scale)
    setTuning(config.tuning)
    setPatternOffset(0)
    setFocusMode(false)
    if (config.genreId) {
      const featured = getFeaturedLickForGenre(config.genreId)
      setExerciseSelection({ kind: 'lick', lick: featured })
      setActiveStepIndex(0)
    } else {
      setExerciseSelection(null)
      setActiveStepIndex(0)
    }
    setView('studio')
  }, [])

  const handleSelectLick = useCallback((lick: CuratedLickDef) => {
    setScale(lick.scale)
    setTuning(lick.recommendedTuning)
    setPatternOffset(0)
    setExerciseSelection({ kind: 'lick', lick })
    setActiveStepIndex(0)
    setSettingsOpen(false)
  }, [])

  const handleSelectDrill = useCallback((drill: ResolvedExercise) => {
    setExerciseSelection({ kind: 'drill', drillId: drill.id })
    setActiveStepIndex(0)
    setSettingsOpen(false)
  }, [])

  const handleClearExercise = useCallback(() => {
    setExerciseSelection(null)
    setActiveStepIndex(0)
  }, [])

  function onOpenBackingTrack() {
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

      <div className="flex-1 min-h-0 flex flex-col px-3.5 pt-3 pb-3">
        <HeaderBar
          focusMode={focusMode}
          root={root}
          scale={scale}
          tuning={tuning}
          onRootChange={(newRoot) => {
            setRoot(newRoot)
            setPatternOffset(0)
            setActiveStepIndex(0)
          }}
          onScaleChange={(newScale) => {
            setScale(newScale)
            setPatternOffset(0)
            setActiveStepIndex(0)
            // Clear curated lick if user manually switches to a different scale
            if (
              exerciseSelection?.kind === 'lick' &&
              exerciseSelection.lick.scale !== newScale
            ) {
              setExerciseSelection(null)
            }
          }}
          onTuningChange={(newTuning) => {
            setTuning(newTuning)
            setActiveStepIndex(0)
          }}
          modeLabel={modeLabel}
          patternEnabled={patternEnabled}
          positionLabel={positionLabel}
          canShift={canShift}
          onLower={() => setPatternOffset((v) => v - 1)}
          onRaise={() => setPatternOffset((v) => v + 1)}
          onOpenSettings={() => {
            setSettingsTab('settings')
            setSettingsOpen(true)
          }}
          onOpenExercises={() => {
            setSettingsTab('exercises')
            setSettingsOpen(true)
          }}
          hasActiveExercise={activeExercise !== null}
          onGoHome={() => {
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

        <div className="flex-1 min-h-0 mt-3 flex flex-col">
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
              showCharacteristic={showCharacteristic}
              activeExercise={activeExercise}
              activeStepIndex={activeStepIndex}
              onSelectExerciseStep={setActiveStepIndex}
              hideLegend={activeExercise !== null}
              height="100%"
            />
          </div>

          {activeExercise ? (
            <ExerciseBar
              exercise={activeExercise}
              activeStepIndex={activeStepIndex}
              onSelectStep={setActiveStepIndex}
              onPrevStep={() =>
                setActiveStepIndex((i) =>
                  clampMod(i - 1, activeExercise.steps.length),
                )
              }
              onNextStep={() =>
                setActiveStepIndex((i) =>
                  clampMod(i + 1, activeExercise.steps.length),
                )
              }
              onOpenLibrary={() => {
                setSettingsTab('exercises')
                setSettingsOpen(true)
              }}
              onCloseExercise={handleClearExercise}
              clsBtn={clsBtn}
            />
          ) : null}
        </div>
      </div>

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
        clsBtnPrimary={clsBtnPrimary}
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
