// src/components/TranscribeView.tsx
//
// In-browser Audio-to-Tab Studio Lab (Prototype v1):
// - Upload an isolated Suno guitar stem (WAV/MP3/M4A/OGG/FLAC) or load the 1-click Acoustic Fingerstyle Demo
// - Runs Spotify Basic Pitch in-browser (cached frame matrices for instant sensitivity tuning)
// - Beat-synced Chromagram + Viterbi HMM chord progression chart (zero dropped bars)
// - Viterbi Neck-Position Solver: shift riffs/arpeggios between Open/1st, Pos 2, Pos 3, Pos 4, Pos 5, High
// - Per-note String Up / String Down overrides & Ghost-note muting
// - Interactive waveform with drag-to-loop A-B & Stem / Both / Tab Synth A-B mixer

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { guitarAudio } from '../utils/audio'
import { KEYS, type KeyName } from '../utils/keys'
import { getTuningDef, TUNING_LIST, type TuningId } from '../utils/music'
import { formatExerciseAsAsciiTab } from '../utils/tab'
import {
  applyAdaptiveLeveling,
  BASIC_PITCH_SAMPLE_RATE,
  estimateBpmAndDownbeat,
  estimateChordsAndKey,
  extractWaveformPeaks,
  float32ToAudioBuffer,
  resampleAudioBufferToMono22k,
  synthesizeAcousticDemoTrack,
} from '../utils/transcribe/audioAnalysis'
import {
  extractNotesFromBasicPitchFrames,
  runBasicPitchInference,
} from '../utils/transcribe/basicPitchRunner'
import { solveGuitarTranscription } from '../utils/transcribe/fingeringSolver'
import {
  DEFAULT_TRANSCRIPTION_SETTINGS,
  NECK_POSITION_PRESETS,
  type ChordSegment,
  type NoteUserOverride,
  type QuantizeGrid,
  type RawBasicPitchFrames,
  type RawNoteEvent,
  type TranscriptionSettings,
} from '../utils/transcribe/types'
import Fretboard from './Fretboard'
import { TabViewer } from './TabViewer'

export type TranscribeViewProps = {
  onGoHome: () => void
  clsBtn: string
  clsBtnPrimary: string
}

type AudioMixMode = 'stem' | 'both' | 'tab'
type PlaybackSpeed = 0.5 | 0.75 | 1

const SPEED_OPTIONS: readonly PlaybackSpeed[] = [0.5, 0.75, 1]
const GRID_OPTIONS: ReadonlyArray<{ id: QuantizeGrid; label: string }> = [
  { id: '8th', label: '8th' },
  { id: '16th', label: '16th' },
  { id: 'triplet', label: 'Triplet' },
]

function formatTimeSec(sec: number): string {
  const clamped = Math.max(0, sec)
  const mins = Math.floor(clamped / 60)
  const rem = clamped - mins * 60
  return `${mins}:${rem < 10 ? '0' : ''}${rem.toFixed(1)}`
}

export function TranscribeView({
  onGoHome,
  clsBtn,
  clsBtnPrimary,
}: TranscribeViewProps) {
  const [trackTitle, setTrackTitle] = useState<string>('')
  const [durationSec, setDurationSec] = useState<number>(0)
  const [waveformPeaks, setWaveformPeaks] = useState<number[]>([])
  const [chords, setChords] = useState<ChordSegment[]>([])
  const [rawFrames, setRawFrames] = useState<RawBasicPitchFrames | null>(null)
  const [rawNotes, setRawNotes] = useState<RawNoteEvent[]>([])
  const [overrides, setOverrides] = useState<Record<string, NoteUserOverride>>(
    {},
  )
  const [settings, setSettings] = useState<TranscriptionSettings>(
    DEFAULT_TRANSCRIPTION_SETTINGS,
  )

  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false)
  const [progressPct, setProgressPct] = useState<number>(0)
  const [progressStage, setProgressStage] = useState<string>('')
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [isDragOver, setIsDragOver] = useState<boolean>(false)

  // Playback + A-B loop state
  const [isPlaying, setIsPlaying] = useState<boolean>(false)
  const [currentTimeSec, setCurrentTimeSec] = useState<number>(0)
  const [activeStepIndex, setActiveStepIndex] = useState<number>(0)
  const [mixMode, setMixMode] = useState<AudioMixMode>('both')
  const [speed, setSpeed] = useState<PlaybackSpeed>(1)
  const [loopEnabled, setLoopEnabled] = useState<boolean>(false)
  const [loopStartSec, setLoopStartSec] = useState<number>(0)
  const [loopEndSec, setLoopEndSec] = useState<number>(0)
  const [copiedAscii, setCopiedAscii] = useState<boolean>(false)

  // Refs for audio playback & waveform canvas
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const audioCtxRef = useRef<AudioContext | null>(null)
  const audioBufferRef = useRef<AudioBuffer | null>(null)
  const rawMonoSamplesRef = useRef<Float32Array | null>(null)
  const sourceNodeRef = useRef<AudioBufferSourceNode | null>(null)
  const gainNodeRef = useRef<GainNode | null>(null)
  const rafRef = useRef<number | null>(null)
  const playAnchorCtxTimeRef = useRef<number>(0)
  const playAnchorOffsetSecRef = useRef<number>(0)
  const lastTriggeredStepRef = useRef<number>(-1)
  const waveformCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const dragStartSecRef = useRef<number | null>(null)

  // Keep refs of live playback params so RAF loop stays smooth without tearing down audio
  const mixModeRef = useRef<AudioMixMode>(mixMode)
  const speedRef = useRef<PlaybackSpeed>(speed)
  const loopEnabledRef = useRef<boolean>(loopEnabled)
  const loopStartRef = useRef<number>(loopStartSec)
  const loopEndRef = useRef<number>(loopEndSec)
  const durationRef = useRef<number>(durationSec)

  useEffect(() => {
    mixModeRef.current = mixMode
    if (gainNodeRef.current) {
      gainNodeRef.current.gain.value =
        mixMode === 'tab' ? 0 : mixMode === 'both' ? 0.78 : 1.0
    }
  }, [mixMode])

  useEffect(() => {
    speedRef.current = speed
  }, [speed])

  useEffect(() => {
    loopEnabledRef.current = loopEnabled
    loopStartRef.current = loopStartSec
    loopEndRef.current = loopEndSec
  }, [loopEnabled, loopStartSec, loopEndSec])

  useEffect(() => {
    durationRef.current = durationSec
  }, [durationSec])

  // Instant Viterbi guitar fingering solve (<5ms) whenever notes, chords, settings, or overrides change
  const solved = useMemo(() => {
    if (!trackTitle && rawNotes.length === 0) return null
    return solveGuitarTranscription({
      title: trackTitle || 'Transcribed Guitar Stem',
      notes: rawNotes,
      chords,
      settings,
      overrides,
    })
  }, [trackTitle, rawNotes, chords, settings, overrides])

  const solvedRef = useRef(solved)
  useEffect(() => {
    solvedRef.current = solved
  }, [solved])

  // Re-extract notes instantly from cached Basic Pitch frames when sensitivity / min-duration changes
  useEffect(() => {
    if (!rawFrames) return
    let cancelled = false
    void extractNotesFromBasicPitchFrames(rawFrames, {
      onsetThreshold: settings.onsetThreshold,
      frameThreshold: settings.frameThreshold,
      minNoteDurationMs: settings.minNoteDurationMs,
    }).then((notes) => {
      if (!cancelled) {
        setRawNotes(notes)
      }
    })
    return () => {
      cancelled = true
    }
  }, [
    rawFrames,
    settings.onsetThreshold,
    settings.frameThreshold,
    settings.minNoteDurationMs,
  ])

  const ensureAudioContext = useCallback(() => {
    if (!audioCtxRef.current) {
      audioCtxRef.current = new AudioContext()
    }
    if (audioCtxRef.current.state === 'suspended') {
      void audioCtxRef.current.resume()
    }
    return audioCtxRef.current
  }, [])

  const stopPlayback = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current)
      rafRef.current = null
    }
    if (sourceNodeRef.current) {
      try {
        sourceNodeRef.current.onended = null
        sourceNodeRef.current.stop()
        sourceNodeRef.current.disconnect()
      } catch {
        // Ignore already-stopped source
      }
      sourceNodeRef.current = null
    }
    guitarAudio.stopAll()
    setIsPlaying(false)
  }, [])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopPlayback()
      if (audioCtxRef.current) {
        void audioCtxRef.current.close().catch(() => {})
        audioCtxRef.current = null
      }
    }
  }, [stopPlayback])

  const triggerStepSynth = useCallback((stepIdx: number) => {
    const currentSolved = solvedRef.current
    if (!currentSolved) return
    const step = currentSolved.exercise.steps[stepIdx]
    if (!step) return
    const beatSec =
      60 / Math.max(40, currentSolved.exercise.bpm * speedRef.current)
    const durSec = Math.max(
      0.14,
      (step.sustainBeats ?? step.durationBeats) * beatSec,
    )

    guitarAudio.playNote({
      midi: step.midi,
      durationSec: durSec,
      technique: step.technique,
      bendSemitones: step.bendSemitones,
      tone: 'acoustic',
      stringIdx: step.stringIdx,
      polyphonic: true,
    })

    if (step.extraNotes) {
      for (const extra of step.extraNotes) {
        const extraDur = Math.max(
          0.14,
          (extra.sustainBeats ?? step.durationBeats) * beatSec,
        )
        guitarAudio.playNote({
          midi: extra.midi,
          durationSec: extraDur,
          technique: 'pick',
          tone: 'acoustic',
          stringIdx: extra.stringIdx,
          polyphonic: true,
        })
      }
    }
  }, [])

  const startPlaybackFrom = useCallback(
    (startOffsetSec: number) => {
      const buf = audioBufferRef.current
      if (!buf) return
      stopPlayback()

      const ctx = ensureAudioContext()
      const clampedStart = Math.max(
        0,
        Math.min(Math.max(0, buf.duration - 0.05), startOffsetSec),
      )

      const src = ctx.createBufferSource()
      src.buffer = buf
      src.playbackRate.value = speedRef.current

      const gain = ctx.createGain()
      gain.gain.value =
        mixModeRef.current === 'tab'
          ? 0
          : mixModeRef.current === 'both'
            ? 0.78
            : 1.0

      src.connect(gain)
      gain.connect(ctx.destination)
      src.start(0, clampedStart)

      sourceNodeRef.current = src
      gainNodeRef.current = gain
      playAnchorCtxTimeRef.current = ctx.currentTime
      playAnchorOffsetSecRef.current = clampedStart

      // Initialize lastTriggeredStep so we don't fire past notes
      const curSolved = solvedRef.current
      if (curSolved) {
        let prevIdx = -1
        for (const b of curSolved.bindings) {
          if (b.startTimeSec < clampedStart - 0.03) prevIdx = b.stepIndex
        }
        lastTriggeredStepRef.current = prevIdx
      } else {
        lastTriggeredStepRef.current = -1
      }

      setIsPlaying(true)

      const tick = () => {
        const activeCtx = audioCtxRef.current
        if (!activeCtx || !sourceNodeRef.current) return

        const elapsed =
          (activeCtx.currentTime - playAnchorCtxTimeRef.current) *
          speedRef.current
        const pos = playAnchorOffsetSecRef.current + elapsed

        // Handle A-B loop wrap
        if (
          loopEnabledRef.current &&
          loopEndRef.current > loopStartRef.current + 0.15 &&
          pos >= loopEndRef.current
        ) {
          startPlaybackFrom(loopStartRef.current)
          return
        }

        if (pos >= durationRef.current) {
          if (loopEnabledRef.current) {
            startPlaybackFrom(loopStartRef.current)
            return
          }
          setCurrentTimeSec(durationRef.current)
          stopPlayback()
          return
        }

        setCurrentTimeSec(pos)

        // Advance active step & trigger acoustic synth overlay in lockstep
        const latest = solvedRef.current
        if (latest && latest.bindings.length > 0) {
          for (
            let i = lastTriggeredStepRef.current + 1;
            i < latest.bindings.length;
            i++
          ) {
            const b = latest.bindings[i]
            if (b.startTimeSec <= pos + 0.015) {
              lastTriggeredStepRef.current = i
              setActiveStepIndex(b.stepIndex)
              if (mixModeRef.current !== 'stem') {
                triggerStepSynth(b.stepIndex)
              }
            } else {
              break
            }
          }
        }

        rafRef.current = requestAnimationFrame(tick)
      }

      rafRef.current = requestAnimationFrame(tick)
    },
    [ensureAudioContext, stopPlayback, triggerStepSynth],
  )

  const handleTogglePlay = useCallback(() => {
    if (isPlaying) {
      stopPlayback()
    } else {
      const startAt =
        loopEnabled &&
        loopEndSec > loopStartSec + 0.15 &&
        (currentTimeSec < loopStartSec || currentTimeSec >= loopEndSec - 0.05)
          ? loopStartSec
          : currentTimeSec >= durationSec - 0.1
            ? 0
            : currentTimeSec
      startPlaybackFrom(startAt)
    }
  }, [
    isPlaying,
    stopPlayback,
    loopEnabled,
    loopEndSec,
    loopStartSec,
    currentTimeSec,
    durationSec,
    startPlaybackFrom,
  ])

  // Restart playback cleanly if user changes speed mid-play
  const handleSpeedChange = useCallback(
    (nextSpeed: PlaybackSpeed) => {
      speedRef.current = nextSpeed
      setSpeed(nextSpeed)
      if (isPlaying) {
        startPlaybackFrom(currentTimeSec)
      }
    },
    [isPlaying, startPlaybackFrom, currentTimeSec],
  )

  // Core transcription pipeline (used for both file uploads and the built-in Acoustic Demo)
  const analyzeMonoSamples = useCallback(
    async (params: {
      title: string
      playbackBuffer: AudioBuffer
      mono22k: Float32Array
      useAdaptiveLeveling: boolean
      overrideBpm?: number
    }) => {
      stopPlayback()
      setErrorMsg(null)
      setIsAnalyzing(true)
      setProgressPct(0.02)
      setProgressStage('Preparing guitar stem...')

      try {
        const {
          title,
          playbackBuffer,
          mono22k,
          useAdaptiveLeveling,
          overrideBpm,
        } = params
        audioBufferRef.current = playbackBuffer
        rawMonoSamplesRef.current = mono22k
        setTrackTitle(title)
        setDurationSec(playbackBuffer.duration)
        setCurrentTimeSec(0)
        setActiveStepIndex(0)
        setOverrides({})
        setLoopEnabled(false)
        setLoopStartSec(0)
        setLoopEndSec(Math.min(playbackBuffer.duration, 6))

        const peaks = extractWaveformPeaks(mono22k, 380)
        setWaveformPeaks(peaks)

        setProgressPct(0.08)
        setProgressStage('Detecting tempo & chord progression...')
        // Yield briefly so progress bar renders cleanly
        await new Promise((r) => setTimeout(r, 15))

        const processedSamples = useAdaptiveLeveling
          ? applyAdaptiveLeveling(mono22k, BASIC_PITCH_SAMPLE_RATE)
          : mono22k

        const tempoEst = estimateBpmAndDownbeat(
          processedSamples,
          BASIC_PITCH_SAMPLE_RATE,
        )
        const bpm = overrideBpm ?? tempoEst.bpm
        const downbeatOffsetSec = overrideBpm ? 0 : tempoEst.downbeatOffsetSec

        const harmonic = estimateChordsAndKey(
          processedSamples,
          BASIC_PITCH_SAMPLE_RATE,
          bpm,
          downbeatOffsetSec,
        )

        setChords(harmonic.chords)
        setSettings((prev) => ({
          ...prev,
          bpm,
          downbeatOffsetSec,
          keyRoot: harmonic.keyRoot,
          keyScale: harmonic.keyScale,
          adaptiveLeveling: useAdaptiveLeveling,
        }))

        const frames = await runBasicPitchInference(
          processedSamples,
          (pct, stage) => {
            setProgressPct(pct)
            setProgressStage(stage)
          },
        )
        setRawFrames(frames)

        const notes = await extractNotesFromBasicPitchFrames(frames, {
          onsetThreshold: settings.onsetThreshold,
          frameThreshold: settings.frameThreshold,
          minNoteDurationMs: settings.minNoteDurationMs,
        })
        setRawNotes(notes)
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : 'Unable to transcribe this audio file.'
        setErrorMsg(msg)
      } finally {
        setIsAnalyzing(false)
        setProgressPct(0)
        setProgressStage('')
      }
    },
    [
      stopPlayback,
      settings.onsetThreshold,
      settings.frameThreshold,
      settings.minNoteDurationMs,
    ],
  )

  const handleAudioFile = useCallback(
    async (file: File) => {
      try {
        setErrorMsg(null)
        setIsAnalyzing(true)
        setProgressPct(0.02)
        setProgressStage(`Decoding ${file.name}...`)

        const arrayBuffer = await file.arrayBuffer()
        const ctx = ensureAudioContext()
        const decoded = await ctx.decodeAudioData(arrayBuffer.slice(0))

        // Guard very long stems so browser inference stays fast (up to 3.5 minutes)
        if (decoded.duration > 210) {
          setErrorMsg(
            'Audio stem is longer than 3.5 minutes. Trim to a section or verse/solo for fastest in-browser transcription.',
          )
          setIsAnalyzing(false)
          return
        }

        const mono22k = await resampleAudioBufferToMono22k(decoded)
        const cleanTitle = file.name.replace(/\.[^.]+$/, '')
        await analyzeMonoSamples({
          title: cleanTitle,
          playbackBuffer: decoded,
          mono22k,
          useAdaptiveLeveling: settings.adaptiveLeveling,
        })
      } catch (err) {
        setIsAnalyzing(false)
        setErrorMsg(
          err instanceof Error
            ? `Could not decode audio: ${err.message}`
            : 'Unsupported audio file format.',
        )
      }
    },
    [ensureAudioContext, analyzeMonoSamples, settings.adaptiveLeveling],
  )

  const handleLoadAcousticDemo = useCallback(async () => {
    const ctx = ensureAudioContext()
    const demo = synthesizeAcousticDemoTrack(BASIC_PITCH_SAMPLE_RATE)
    const playbackBuffer = float32ToAudioBuffer(
      ctx,
      demo.samples,
      demo.sampleRate,
    )
    await analyzeMonoSamples({
      title: demo.title,
      playbackBuffer,
      mono22k: demo.samples,
      useAdaptiveLeveling: true,
      overrideBpm: demo.bpm,
    })
  }, [ensureAudioContext, analyzeMonoSamples])

  // Re-run chord progression if user edits BPM manually
  const handleBpmChange = useCallback(
    (nextBpm: number) => {
      const clamped = Math.max(40, Math.min(220, Math.round(nextBpm)))
      setSettings((prev) => ({ ...prev, bpm: clamped }))
      const samples = rawMonoSamplesRef.current
      if (samples) {
        const harmonic = estimateChordsAndKey(
          samples,
          BASIC_PITCH_SAMPLE_RATE,
          clamped,
          settings.downbeatOffsetSec,
        )
        setChords(harmonic.chords)
      }
    },
    [settings.downbeatOffsetSec],
  )

  // Re-run Basic Pitch when toggling Adaptive Leveling on an already-loaded stem
  const handleToggleAdaptiveLeveling = useCallback(async () => {
    const nextVal = !settings.adaptiveLeveling
    setSettings((prev) => ({ ...prev, adaptiveLeveling: nextVal }))
    if (audioBufferRef.current && rawMonoSamplesRef.current && trackTitle) {
      await analyzeMonoSamples({
        title: trackTitle,
        playbackBuffer: audioBufferRef.current,
        mono22k: rawMonoSamplesRef.current,
        useAdaptiveLeveling: nextVal,
        overrideBpm: settings.bpm,
      })
    }
  }, [settings.adaptiveLeveling, settings.bpm, trackTitle, analyzeMonoSamples])

  // Draw waveform + onset ticks + loop region + playhead
  useEffect(() => {
    const canvas = waveformCanvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const dpr = window.devicePixelRatio || 1
    const rect = canvas.getBoundingClientRect()
    const w = Math.max(200, Math.floor(rect.width))
    const h = Math.max(44, Math.floor(rect.height))
    if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
      canvas.width = w * dpr
      canvas.height = h * dpr
    }

    ctx.save()
    ctx.scale(dpr, dpr)
    ctx.clearRect(0, 0, w, h)

    // Background grid
    ctx.fillStyle = '#070d16'
    ctx.fillRect(0, 0, w, h)

    const midY = h / 2
    ctx.strokeStyle = 'rgba(255,255,255,0.08)'
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(0, midY)
    ctx.lineTo(w, midY)
    ctx.stroke()

    // Loop highlight region
    if (loopEnabled && durationSec > 0 && loopEndSec > loopStartSec + 0.05) {
      const lx1 = (loopStartSec / durationSec) * w
      const lx2 = (loopEndSec / durationSec) * w
      ctx.fillStyle = 'rgba(40, 211, 217, 0.16)'
      ctx.fillRect(lx1, 0, lx2 - lx1, h)
      ctx.strokeStyle = 'rgba(126, 240, 244, 0.7)'
      ctx.lineWidth = 1.5
      ctx.beginPath()
      ctx.moveTo(lx1, 0)
      ctx.lineTo(lx1, h)
      ctx.moveTo(lx2, 0)
      ctx.lineTo(lx2, h)
      ctx.stroke()
    }

    // Waveform bars
    if (waveformPeaks.length > 0) {
      const barW = w / waveformPeaks.length
      for (let i = 0; i < waveformPeaks.length; i++) {
        const amp = waveformPeaks[i]
        const barH = Math.max(2, amp * (h - 10))
        const x = i * barW
        const played =
          durationSec > 0 &&
          (i / waveformPeaks.length) * durationSec <= currentTimeSec
        ctx.fillStyle = played
          ? 'rgba(53, 223, 229, 0.85)'
          : 'rgba(148, 163, 184, 0.45)'
        ctx.fillRect(x, midY - barH / 2, Math.max(1, barW - 0.6), barH)
      }
    }

    // Transcribed note onset ticks along bottom
    if (solved && durationSec > 0) {
      ctx.fillStyle = 'rgba(251, 191, 36, 0.65)'
      for (const b of solved.bindings) {
        const nx = (b.startTimeSec / durationSec) * w
        ctx.fillRect(nx, h - 5, 1.5, 5)
      }
    }

    // Playhead cursor
    if (durationSec > 0) {
      const px = Math.max(0, Math.min(w, (currentTimeSec / durationSec) * w))
      ctx.strokeStyle = '#7ef0f4'
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.moveTo(px, 0)
      ctx.lineTo(px, h)
      ctx.stroke()
    }

    ctx.restore()
  }, [
    waveformPeaks,
    currentTimeSec,
    durationSec,
    loopEnabled,
    loopStartSec,
    loopEndSec,
    solved,
  ])

  const secFromCanvasEvent = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const ratio = Math.max(
      0,
      Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)),
    )
    return ratio * durationSec
  }

  const handleWaveformPointerDown = (
    e: React.PointerEvent<HTMLCanvasElement>,
  ) => {
    if (durationSec <= 0) return
    e.currentTarget.setPointerCapture(e.pointerId)
    const sec = secFromCanvasEvent(e)
    dragStartSecRef.current = sec
    setCurrentTimeSec(sec)
  }

  const handleWaveformPointerMove = (
    e: React.PointerEvent<HTMLCanvasElement>,
  ) => {
    if (dragStartSecRef.current === null || durationSec <= 0) return
    const sec = secFromCanvasEvent(e)
    if (Math.abs(sec - dragStartSecRef.current) > 0.2) {
      setLoopEnabled(true)
      setLoopStartSec(Math.min(dragStartSecRef.current, sec))
      setLoopEndSec(Math.max(dragStartSecRef.current, sec))
    }
  }

  const handleWaveformPointerUp = (
    e: React.PointerEvent<HTMLCanvasElement>,
  ) => {
    if (dragStartSecRef.current === null || durationSec <= 0) return
    const sec = secFromCanvasEvent(e)
    const dragged = Math.abs(sec - dragStartSecRef.current) > 0.2
    dragStartSecRef.current = null

    if (dragged) {
      const start = Math.min(loopStartSec, loopEndSec)
      setCurrentTimeSec(start)
      if (isPlaying) startPlaybackFrom(start)
    } else {
      setCurrentTimeSec(sec)
      if (solved) {
        const nearest = solved.bindings.findIndex(
          (b) => b.startTimeSec >= sec - 0.05,
        )
        if (nearest >= 0) setActiveStepIndex(nearest)
      }
      if (isPlaying) startPlaybackFrom(sec)
    }
  }

  const handleSelectStep = useCallback(
    (stepIdx: number) => {
      setActiveStepIndex(stepIdx)
      const binding = solved?.bindings[stepIdx]
      if (binding) {
        setCurrentTimeSec(binding.startTimeSec)
        if (isPlaying) {
          startPlaybackFrom(binding.startTimeSec)
        } else {
          triggerStepSynth(stepIdx)
        }
      }
    },
    [solved, isPlaying, startPlaybackFrom, triggerStepSynth],
  )

  // Selected step metadata for String Up / String Down / Mute Ghost controls
  const selectedBinding = solved?.bindings[activeStepIndex] ?? null
  const selectedStep = solved?.exercise.steps[activeStepIndex] ?? null
  const tuningDef = useMemo(
    () => getTuningDef(settings.tuning),
    [settings.tuning],
  )

  const handleBumpSelectedString = useCallback(
    (direction: 'up' | 'down') => {
      // 'up' = thinner string (smaller displayStringIdx, higher fret)
      // 'down' = thicker string (larger displayStringIdx, lower fret)
      if (!selectedBinding || !selectedStep) return
      const alts = selectedBinding.alternativeStrings
      const curPos = alts.indexOf(selectedStep.stringIdx)
      if (curPos < 0) return
      const nextPos = direction === 'up' ? curPos - 1 : curPos + 1
      if (nextPos < 0 || nextPos >= alts.length) return
      const nextStringIdx = alts[nextPos]
      setOverrides((prev) => ({
        ...prev,
        [selectedBinding.primaryNoteId]: {
          ...prev[selectedBinding.primaryNoteId],
          stringIdx: nextStringIdx,
        },
      }))
    },
    [selectedBinding, selectedStep],
  )

  const handleMuteSelectedStep = useCallback(() => {
    if (!selectedBinding) return
    setOverrides((prev) => ({
      ...prev,
      [selectedBinding.primaryNoteId]: {
        ...prev[selectedBinding.primaryNoteId],
        muted: true,
      },
    }))
  }, [selectedBinding])

  const handleCopyAsciiTab = useCallback(() => {
    if (!solved || solved.exercise.steps.length === 0) return
    const ascii = formatExerciseAsAsciiTab(solved.exercise)
    void navigator.clipboard?.writeText(ascii).then(() => {
      setCopiedAscii(true)
      setTimeout(() => setCopiedAscii(false), 1800)
    })
  }, [solved])

  // Keyboard shortcut: Space to Play/Pause
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'SELECT' ||
          target.tagName === 'TEXTAREA')
      ) {
        return
      }
      if (e.code === 'Space' && audioBufferRef.current) {
        e.preventDefault()
        handleTogglePlay()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [handleTogglePlay])

  // Map single "Sensitivity" slider (0..100) to Basic Pitch onset/frame thresholds
  const sensitivityValue = Math.round(
    (1 - (settings.onsetThreshold - 0.18) / (0.72 - 0.18)) * 100,
  )
  const handleSensitivityChange = (val: number) => {
    const norm = Math.max(0, Math.min(1, val / 100))
    const onset = Number((0.72 - norm * (0.72 - 0.18)).toFixed(2))
    const frame = Number((0.52 - norm * (0.52 - 0.14)).toFixed(2))
    const amp = Number((0.24 - norm * 0.18).toFixed(2))
    setSettings((prev) => ({
      ...prev,
      onsetThreshold: onset,
      frameThreshold: frame,
      minAmplitude: amp,
    }))
  }

  const canShiftStringUp =
    selectedBinding !== null &&
    selectedStep !== null &&
    selectedBinding.alternativeStrings.indexOf(selectedStep.stringIdx) > 0
  const canShiftStringDown =
    selectedBinding !== null &&
    selectedStep !== null &&
    selectedBinding.alternativeStrings.indexOf(selectedStep.stringIdx) >= 0 &&
    selectedBinding.alternativeStrings.indexOf(selectedStep.stringIdx) <
      selectedBinding.alternativeStrings.length - 1
  const overrideCount = Object.keys(overrides).length

  return (
    <div
      className="h-screen overflow-hidden fm-studio-bg text-white flex flex-col"
      onDragOver={(e) => {
        e.preventDefault()
        setIsDragOver(true)
      }}
      onDragLeave={() => setIsDragOver(false)}
      onDrop={(e) => {
        e.preventDefault()
        setIsDragOver(false)
        const file = e.dataTransfer.files?.[0]
        if (file) void handleAudioFile(file)
      }}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="audio/*,.wav,.mp3,.m4a,.ogg,.flac"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0]
          if (f) void handleAudioFile(f)
          e.currentTarget.value = ''
        }}
      />

      {/* TOP HEADER BAR */}
      <header className="shrink-0 mx-3 mt-2.5 fm-glass-panel rounded-2xl px-3 py-1.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={() => {
              stopPlayback()
              onGoHome()
            }}
            className={`${clsBtn} px-2.5 py-1.5 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer`}
            title="Back to Home"
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.1"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M3 10.5 12 3l9 7.5" />
              <path d="M5 9.5V20a1 1 0 0 0 1 1h4.5v-6h3v6H18a1 1 0 0 0 1-1V9.5" />
            </svg>
            <span>Home</span>
          </button>

          <div className="flex items-center gap-2 min-w-0">
            <h1 className="text-sm sm:text-base font-bold tracking-tight text-white whitespace-nowrap">
              Audio → Tab Lab
            </h1>
            <span className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-md border border-[color:var(--accent-root)]/45 bg-[color:var(--accent-root)]/15 text-[#7ef0f4]">
              Prototype
            </span>
            {trackTitle ? (
              <span className="hidden lg:inline text-xs text-white/65 truncate max-w-[220px]">
                · {trackTitle}
              </span>
            ) : null}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            disabled={isAnalyzing}
            onClick={() => fileInputRef.current?.click()}
            className={`${clsBtnPrimary} px-3 py-1.5 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50`}
          >
            <span>Upload Guitar Stem</span>
          </button>

          <button
            type="button"
            disabled={isAnalyzing}
            onClick={() => void handleLoadAcousticDemo()}
            className={`${clsBtn} px-2.5 py-1.5 text-xs font-semibold cursor-pointer disabled:opacity-50`}
            title="Synthesize a clean acoustic fingerstyle track and run full Basic Pitch transcription"
          >
            Acoustic Demo
          </button>

          {/* Compact Song Settings */}
          <select
            aria-label="Tuning"
            value={settings.tuning}
            onChange={(e) =>
              setSettings((p) => ({
                ...p,
                tuning: e.target.value as TuningId,
              }))
            }
            className="rounded-lg border border-white/15 bg-[#0c1626] px-2 py-1 text-xs text-white/90 focus:outline-none focus:border-[color:var(--accent-root)]"
          >
            {TUNING_LIST.map((t) => (
              <option key={t.id} value={t.id}>
                {t.shortLabel}
              </option>
            ))}
          </select>

          <select
            aria-label="Capo"
            value={settings.capo}
            onChange={(e) =>
              setSettings((p) => ({ ...p, capo: Number(e.target.value) }))
            }
            className="rounded-lg border border-white/15 bg-[#0c1626] px-2 py-1 text-xs text-white/90 focus:outline-none focus:border-[color:var(--accent-root)]"
          >
            <option value={0}>No Capo</option>
            {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((c) => (
              <option key={c} value={c}>
                Capo {c}
              </option>
            ))}
          </select>

          <div className="inline-flex items-center rounded-lg border border-white/15 bg-[#0c1626] px-1.5 py-0.5 gap-1">
            <select
              aria-label="Key Root"
              value={settings.keyRoot}
              onChange={(e) =>
                setSettings((p) => ({
                  ...p,
                  keyRoot: e.target.value as KeyName,
                }))
              }
              className="bg-transparent text-xs font-semibold text-[#7ef0f4] focus:outline-none"
            >
              {KEYS.map((k) => (
                <option key={k} value={k} className="bg-[#0c1626] text-white">
                  {k}
                </option>
              ))}
            </select>
            <select
              aria-label="Key Scale"
              value={settings.keyScale}
              onChange={(e) =>
                setSettings((p) => ({
                  ...p,
                  keyScale: e.target.value === 'major' ? 'major' : 'minor',
                }))
              }
              className="bg-transparent text-xs text-white/80 focus:outline-none"
            >
              <option value="major" className="bg-[#0c1626] text-white">
                Maj
              </option>
              <option value="minor" className="bg-[#0c1626] text-white">
                Min
              </option>
            </select>
          </div>

          <div className="inline-flex items-center rounded-lg border border-white/15 bg-[#0c1626] px-1.5 py-0.5 gap-1 text-xs">
            <span className="text-white/50 text-[11px]">BPM</span>
            <input
              aria-label="Tempo BPM"
              type="number"
              min={40}
              max={220}
              value={settings.bpm}
              onChange={(e) => handleBpmChange(Number(e.target.value))}
              className="w-11 bg-transparent text-center font-mono text-white focus:outline-none"
            />
            <button
              type="button"
              onClick={() => handleBpmChange(Math.round(settings.bpm / 2))}
              className="px-1 text-[10px] text-white/60 hover:text-white cursor-pointer"
              title="Half-time BPM"
            >
              ÷2
            </button>
            <button
              type="button"
              onClick={() => handleBpmChange(Math.round(settings.bpm * 2))}
              className="px-1 text-[10px] text-white/60 hover:text-white cursor-pointer"
              title="Double-time BPM"
            >
              ×2
            </button>
          </div>

          <div className="inline-flex rounded-lg border border-white/15 bg-[#0c1626] p-0.5">
            {GRID_OPTIONS.map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() =>
                  setSettings((p) => ({ ...p, quantizeGrid: g.id }))
                }
                className={`px-1.5 py-0.5 text-[11px] font-semibold rounded-md cursor-pointer transition-colors ${
                  settings.quantizeGrid === g.id
                    ? 'bg-[color:var(--accent-root)]/25 text-[#7ef0f4]'
                    : 'text-white/60 hover:text-white'
                }`}
              >
                {g.label}
              </button>
            ))}
          </div>

          {solved && solved.exercise.steps.length > 0 ? (
            <button
              type="button"
              onClick={handleCopyAsciiTab}
              className={`${clsBtn} px-2.5 py-1 text-xs font-semibold cursor-pointer`}
            >
              {copiedAscii ? 'Copied TAB!' : 'Copy ASCII TAB'}
            </button>
          ) : null}
        </div>
      </header>

      {/* MAIN CONTENT BODY */}
      <div className="flex-1 min-h-0 px-3 py-2 flex flex-col gap-2 overflow-hidden">
        {errorMsg ? (
          <div className="shrink-0 rounded-xl border border-rose-400/40 bg-rose-950/50 px-3 py-2 text-xs text-rose-200 flex items-center justify-between gap-2">
            <span>{errorMsg}</span>
            <button
              type="button"
              onClick={() => setErrorMsg(null)}
              className="text-rose-200/80 hover:text-white font-semibold cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        ) : null}

        {isAnalyzing ? (
          <div className="shrink-0 fm-glass-panel rounded-xl px-4 py-3 flex items-center gap-4">
            <div className="w-5 h-5 rounded-full border-2 border-[#7ef0f4] border-t-transparent animate-spin shrink-0" />
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between text-xs mb-1">
                <span className="font-semibold text-white">
                  {progressStage || 'Analyzing audio stem...'}
                </span>
                <span className="font-mono text-[#7ef0f4]">
                  {Math.round(progressPct * 100)}%
                </span>
              </div>
              <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-[#1fa4a9] to-[#7ef0f4] transition-all duration-150"
                  style={{
                    width: `${Math.max(4, Math.round(progressPct * 100))}%`,
                  }}
                />
              </div>
            </div>
          </div>
        ) : null}

        {/* EMPTY / DROP STATE BEFORE FIRST AUDIO LOAD */}
        {!trackTitle && !isAnalyzing ? (
          <div
            className={`flex-1 min-h-0 rounded-2xl border-2 border-dashed transition-colors flex flex-col items-center justify-center p-6 text-center ${
              isDragOver
                ? 'border-[#7ef0f4] bg-[color:var(--accent-root)]/15'
                : 'border-white/15 bg-[#091220]/70'
            }`}
          >
            <div className="max-w-xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-[color:var(--accent-root)]/40 bg-[color:var(--accent-root)]/12 text-[#7ef0f4] text-xs font-semibold mb-3">
                100% In-Browser · Basic Pitch Neural Transcription + Fretboard
                Position Shifter
              </div>
              <h2 className="text-2xl font-bold text-white tracking-tight">
                Drop an Isolated Suno Guitar Stem Here
              </h2>
              <p className="mt-2 text-sm text-white/70 leading-relaxed">
                Designed for acoustic fingerstyle, arpeggios, riffs, and clean
                solos. Extracts a continuous chord progression (no dropped bars)
                plus polyphonic guitar TAB you can shift up and down the neck in
                real time.
              </p>

              <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className={`${clsBtnPrimary} px-5 py-2.5 text-sm font-semibold cursor-pointer`}
                >
                  Choose Guitar Stem (WAV / MP3 / M4A)
                </button>
                <button
                  type="button"
                  onClick={() => void handleLoadAcousticDemo()}
                  className={`${clsBtn} px-5 py-2.5 text-sm font-semibold cursor-pointer`}
                >
                  Try Built-in Acoustic Fingerstyle Demo
                </button>
              </div>

              <div className="mt-6 grid grid-cols-3 gap-3 text-left text-xs">
                <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
                  <div className="font-semibold text-[#7ef0f4]">
                    1. Full Chord Timeline
                  </div>
                  <div className="mt-1 text-white/60">
                    Beat-synced chromagram with Viterbi smoothing maps every bar
                    so chords never vanish mid-song.
                  </div>
                </div>
                <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
                  <div className="font-semibold text-[#7ef0f4]">
                    2. Shift Neck Position
                  </div>
                  <div className="mt-1 text-white/60">
                    Push a riff from Open/1st up to 2nd, 3rd, or 4th position
                    instantly while keeping exact pitches.
                  </div>
                </div>
                <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
                  <div className="font-semibold text-[#7ef0f4]">
                    3. Loop &amp; A/B Verify
                  </div>
                  <div className="mt-1 text-white/60">
                    Drag any bar on the waveform to loop, blend the Suno stem
                    with acoustic synth, and bump notes string-by-string.
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : null}

        {/* ACTIVE TRANSCRIPTION WORKSPACE */}
        {trackTitle && solved ? (
          <>
            {/* AUDIO TRANSPORT + CHORD TIMELINE + WAVEFORM STRIP */}
            <section className="shrink-0 fm-glass-panel rounded-xl px-3 py-2 flex items-center gap-3">
              {/* Left Playback Controls */}
              <div className="shrink-0 flex flex-col gap-1.5 w-[215px]">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleTogglePlay}
                    className={`${clsBtnPrimary} px-3 py-1.5 text-xs font-bold cursor-pointer min-w-[72px]`}
                  >
                    {isPlaying ? 'Pause' : 'Play'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      stopPlayback()
                      setCurrentTimeSec(loopEnabled ? loopStartSec : 0)
                      setActiveStepIndex(0)
                    }}
                    className={`${clsBtn} px-2 py-1.5 text-xs font-semibold cursor-pointer`}
                    title="Rewind"
                  >
                    ↺
                  </button>
                  <span className="font-mono text-[11px] text-white/75 ml-auto">
                    {formatTimeSec(currentTimeSec)} /{' '}
                    {formatTimeSec(durationSec)}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-1">
                  {/* A/B Mix */}
                  <div className="inline-flex rounded-lg border border-white/12 bg-[#070d16] p-0.5 text-[10px]">
                    {(
                      [
                        ['stem', 'Stem'],
                        ['both', 'A+B'],
                        ['tab', 'Tab'],
                      ] as const
                    ).map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setMixMode(id)}
                        className={`px-1.5 py-0.5 rounded font-semibold cursor-pointer ${
                          mixMode === id
                            ? 'bg-[color:var(--accent-root)]/30 text-[#7ef0f4]'
                            : 'text-white/55 hover:text-white'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>

                  {/* Speed */}
                  <div className="inline-flex rounded-lg border border-white/12 bg-[#070d16] p-0.5 text-[10px]">
                    {SPEED_OPTIONS.map((sp) => (
                      <button
                        key={sp}
                        type="button"
                        onClick={() => handleSpeedChange(sp)}
                        className={`px-1.5 py-0.5 rounded font-mono font-semibold cursor-pointer ${
                          speed === sp
                            ? 'bg-amber-400/25 text-amber-200'
                            : 'text-white/55 hover:text-white'
                        }`}
                      >
                        {sp}x
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Right Chord Strip + Interactive Loop Waveform */}
              <div className="flex-1 min-w-0 flex flex-col gap-1">
                {/* Detected Chord Progression Strip */}
                <div className="flex items-center gap-1 overflow-x-auto">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-white/45 shrink-0 mr-1">
                    Chords
                  </span>
                  {chords.map((c) => {
                    const isActive =
                      currentTimeSec >= c.startTimeSec - 0.05 &&
                      currentTimeSec < c.endTimeSec
                    const widthPct =
                      durationSec > 0
                        ? Math.max(
                            6,
                            ((c.endTimeSec - c.startTimeSec) / durationSec) *
                              100,
                          )
                        : 10
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={(e) => {
                          if (e.shiftKey) {
                            setLoopEnabled(true)
                            setLoopStartSec(c.startTimeSec)
                            setLoopEndSec(c.endTimeSec)
                          }
                          setCurrentTimeSec(c.startTimeSec)
                          if (isPlaying) startPlaybackFrom(c.startTimeSec)
                        }}
                        style={{ flexBasis: `${widthPct}%` }}
                        title={`${c.label} (${formatTimeSec(c.startTimeSec)}–${formatTimeSec(c.endTimeSec)}) · Click to jump, Shift+Click to loop`}
                        className={`h-6 px-2 rounded-md border text-xs font-bold truncate cursor-pointer transition-colors ${
                          isActive
                            ? 'border-[#7ef0f4] bg-[color:var(--accent-root)]/28 text-white'
                            : 'border-white/12 bg-white/[0.04] text-white/80 hover:bg-white/[0.1]'
                        }`}
                      >
                        {c.label}
                      </button>
                    )
                  })}
                  {loopEnabled ? (
                    <button
                      type="button"
                      onClick={() => setLoopEnabled(false)}
                      className="ml-auto shrink-0 px-2 py-0.5 rounded-md border border-[#7ef0f4]/40 bg-[#7ef0f4]/15 text-[10px] font-semibold text-[#7ef0f4] cursor-pointer"
                    >
                      Loop {formatTimeSec(loopStartSec)}–
                      {formatTimeSec(loopEndSec)} ×
                    </button>
                  ) : (
                    <span className="ml-auto shrink-0 text-[10px] text-white/40 hidden xl:inline">
                      Drag waveform to loop A–B
                    </span>
                  )}
                </div>

                {/* Interactive Waveform Canvas */}
                <canvas
                  ref={waveformCanvasRef}
                  onPointerDown={handleWaveformPointerDown}
                  onPointerMove={handleWaveformPointerMove}
                  onPointerUp={handleWaveformPointerUp}
                  className="w-full h-[52px] rounded-lg border border-white/10 cursor-crosshair block"
                />
              </div>
            </section>

            {/* NECK POSITION SHIFTER + LIVE SENSITIVITY + NOTE OVERRIDE BAR */}
            <section className="shrink-0 fm-glass-panel rounded-xl px-3 py-1.5 flex flex-wrap items-center justify-between gap-2">
              {/* Neck Position Shifter */}
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#7ef0f4]">
                  Neck Pos
                </span>
                <button
                  type="button"
                  disabled={settings.targetPosition <= 0}
                  onClick={() =>
                    setSettings((p) => ({
                      ...p,
                      targetPosition: Math.max(0, p.targetPosition - 1),
                    }))
                  }
                  className={`${clsBtn} px-1.5 py-0.5 text-xs font-bold cursor-pointer disabled:opacity-35`}
                  title="Shift riff down toward nut"
                >
                  ◀
                </button>
                <div className="inline-flex rounded-lg border border-white/12 bg-[#070d16] p-0.5">
                  {NECK_POSITION_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() =>
                        setSettings((p) => ({
                          ...p,
                          targetPosition: preset.id,
                        }))
                      }
                      className={`px-2 py-0.5 rounded-md text-[11px] font-semibold cursor-pointer transition-colors ${
                        settings.targetPosition === preset.id
                          ? 'bg-[color:var(--accent-root)]/30 text-[#7ef0f4]'
                          : 'text-white/60 hover:text-white'
                      }`}
                    >
                      {preset.shortLabel}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  disabled={
                    settings.targetPosition >= NECK_POSITION_PRESETS.length - 1
                  }
                  onClick={() =>
                    setSettings((p) => ({
                      ...p,
                      targetPosition: Math.min(
                        NECK_POSITION_PRESETS.length - 1,
                        p.targetPosition + 1,
                      ),
                    }))
                  }
                  className={`${clsBtn} px-1.5 py-0.5 text-xs font-bold cursor-pointer disabled:opacity-35`}
                  title="Shift riff up the neck"
                >
                  ▶
                </button>

                <label className="inline-flex items-center gap-1 text-[11px] text-white/75 ml-1 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={settings.preferOpenStrings}
                    onChange={(e) =>
                      setSettings((p) => ({
                        ...p,
                        preferOpenStrings: e.target.checked,
                      }))
                    }
                    className="accent-[#35dfe5]"
                  />
                  <span>Open Str</span>
                </label>

                <span className="hidden 2xl:inline text-[11px] font-mono text-white/50 ml-1">
                  {solved.noteCount} notes · Frets {solved.fretRange[0]}–
                  {solved.fretRange[1]}
                </span>
              </div>

              {/* Live Sensitivity + Min Note Filter */}
              <div className="flex items-center gap-3 text-[11px]">
                <label className="inline-flex items-center gap-1.5 text-white/75">
                  <span>Sensitivity</span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={sensitivityValue}
                    onChange={(e) =>
                      handleSensitivityChange(Number(e.target.value))
                    }
                    className="w-20 accent-[#35dfe5]"
                  />
                </label>

                <label className="inline-flex items-center gap-1.5 text-white/75">
                  <span>Min Note</span>
                  <input
                    type="range"
                    min={40}
                    max={200}
                    step={10}
                    value={settings.minNoteDurationMs}
                    onChange={(e) =>
                      setSettings((p) => ({
                        ...p,
                        minNoteDurationMs: Number(e.target.value),
                      }))
                    }
                    className="w-16 accent-[#35dfe5]"
                  />
                  <span className="font-mono text-white/55 w-9">
                    {settings.minNoteDurationMs}ms
                  </span>
                </label>

                <button
                  type="button"
                  onClick={() => void handleToggleAdaptiveLeveling()}
                  className={`px-2 py-0.5 rounded-md border text-[11px] font-semibold cursor-pointer ${
                    settings.adaptiveLeveling
                      ? 'border-emerald-400/45 bg-emerald-500/15 text-emerald-200'
                      : 'border-white/15 bg-white/[0.04] text-white/55'
                  }`}
                  title="Boosts quiet fingerpicked passages before Basic Pitch so bars don't drop out"
                >
                  Leveler {settings.adaptiveLeveling ? 'ON' : 'OFF'}
                </button>
              </div>

              {/* Selected Note Quick-Edit */}
              <div className="flex items-center gap-1.5">
                {selectedStep ? (
                  <>
                    <span className="text-[11px] font-mono text-white/70">
                      {selectedStep.note} ·{' '}
                      {tuningDef.displayLabelsHighToLow[selectedStep.stringIdx]}
                      :{selectedStep.fret}
                    </span>
                    <button
                      type="button"
                      disabled={!canShiftStringUp}
                      onClick={() => handleBumpSelectedString('up')}
                      className={`${clsBtn} px-2 py-0.5 text-[11px] font-semibold cursor-pointer disabled:opacity-35`}
                      title="Move this note to a thinner string (same pitch)"
                    >
                      Str ▲
                    </button>
                    <button
                      type="button"
                      disabled={!canShiftStringDown}
                      onClick={() => handleBumpSelectedString('down')}
                      className={`${clsBtn} px-2 py-0.5 text-[11px] font-semibold cursor-pointer disabled:opacity-35`}
                      title="Move this note to a thicker string (same pitch)"
                    >
                      Str ▼
                    </button>
                    <button
                      type="button"
                      onClick={handleMuteSelectedStep}
                      className="rounded-lg border border-rose-400/35 bg-rose-500/12 hover:bg-rose-500/22 px-2 py-0.5 text-[11px] font-semibold text-rose-200 cursor-pointer"
                      title="Hide this ghost note"
                    >
                      Mute
                    </button>
                  </>
                ) : null}
                {overrideCount > 0 ? (
                  <button
                    type="button"
                    onClick={() => setOverrides({})}
                    className={`${clsBtn} px-2 py-0.5 text-[11px] text-amber-200 cursor-pointer`}
                    title="Clear all manual string overrides and muted ghost notes"
                  >
                    Reset ({overrideCount})
                  </button>
                ) : null}
              </div>
            </section>

            {/* MAIN SPLIT: FRETBOARD (TOP) + MULTI-ROW ENGRAVED TAB (BOTTOM) */}
            <div className="flex-1 min-h-0 flex flex-col gap-2">
              <div className="h-[44%] min-h-[190px] shrink-0 fm-glass-panel rounded-2xl p-2 flex flex-col">
                <Fretboard
                  root={settings.keyRoot}
                  scale={settings.keyScale}
                  tuning={settings.tuning}
                  frets={20}
                  labelType="note"
                  theme="dark"
                  patternEnabled={false}
                  patternOffset={0}
                  showCharacteristic={false}
                  activeExercise={solved.exercise}
                  activeStepIndex={activeStepIndex}
                  onSelectExerciseStep={handleSelectStep}
                  onPlayFretNote={(midi) =>
                    guitarAudio.playNote({
                      midi,
                      durationSec: 0.75,
                      tone: 'acoustic',
                      polyphonic: true,
                    })
                  }
                  hideLegend
                />
              </div>

              <div className="flex-1 min-h-0 flex flex-col">
                {solved.exercise.steps.length > 0 ? (
                  <TabViewer
                    exercise={solved.exercise}
                    activeStepIndex={activeStepIndex}
                    isPlaying={isPlaying}
                    multiRow
                    onSelectStep={handleSelectStep}
                  />
                ) : (
                  <div className="flex-1 rounded-xl border border-white/10 bg-[#070d16] flex items-center justify-center text-sm text-white/60">
                    No notes passed the current filters. Raise Sensitivity or
                    lower Min Note duration.
                  </div>
                )}
              </div>
            </div>
          </>
        ) : null}
      </div>
    </div>
  )
}
