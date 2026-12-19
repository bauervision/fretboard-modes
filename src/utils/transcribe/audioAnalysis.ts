// src/utils/transcribe/audioAnalysis.ts
//
// Pure Web-Audio + DSP utilities for Suno guitar stems:
// - Resampling to 22,050 Hz mono (Basic Pitch input spec)
// - Adaptive RMS leveling so quiet acoustic fingerpicking doesn't drop out
// - Onset-autocorrelation BPM & downbeat estimation
// - Beat-synced 12-bin guitar chromagram + Viterbi HMM chord progression estimator
// - Built-in synthetic acoustic fingerstyle demo generator for instant testing

import type { ChordQualityId, ChordRootId } from '../chords'
import type { KeyName } from '../keys'
import type { ScaleKey } from '../scales'
import type { ChordSegment } from './types'

export const BASIC_PITCH_SAMPLE_RATE = 22050

const CHORD_ROOT_BY_PC: readonly ChordRootId[] = [
  'C',
  'Db',
  'D',
  'Eb',
  'E',
  'F',
  'F#',
  'G',
  'Ab',
  'A',
  'Bb',
  'B',
]

const KEY_NAME_BY_PC: readonly KeyName[] = [
  'C',
  'Db',
  'D',
  'Eb',
  'E',
  'F',
  'F#',
  'G',
  'Ab',
  'A',
  'Bb',
  'B',
]

type ChordTemplate = {
  id: string
  rootPc: number
  root: ChordRootId
  quality: ChordQualityId
  suffix: string
  weights: readonly number[] // length 12
  priorBonus: number
}

function buildChordTemplates(): ChordTemplate[] {
  const specs: Array<{
    quality: ChordQualityId
    suffix: string
    intervals: Array<[number, number]>
    priorBonus: number
  }> = [
    {
      quality: 'major',
      suffix: '',
      intervals: [
        [0, 1.0],
        [4, 0.85],
        [7, 0.78],
      ],
      priorBonus: 0.05,
    },
    {
      quality: 'minor',
      suffix: 'm',
      intervals: [
        [0, 1.0],
        [3, 0.88],
        [7, 0.78],
      ],
      priorBonus: 0.05,
    },
    {
      quality: 'dom7',
      suffix: '7',
      intervals: [
        [0, 1.0],
        [4, 0.8],
        [7, 0.7],
        [10, 0.62],
      ],
      priorBonus: 0.0,
    },
    {
      quality: 'maj7',
      suffix: 'maj7',
      intervals: [
        [0, 1.0],
        [4, 0.8],
        [7, 0.7],
        [11, 0.62],
      ],
      priorBonus: 0.0,
    },
    {
      quality: 'min7',
      suffix: 'm7',
      intervals: [
        [0, 1.0],
        [3, 0.82],
        [7, 0.7],
        [10, 0.62],
      ],
      priorBonus: 0.01,
    },
    {
      quality: 'sus2',
      suffix: 'sus2',
      intervals: [
        [0, 1.0],
        [2, 0.78],
        [7, 0.8],
      ],
      priorBonus: -0.02,
    },
    {
      quality: 'sus4',
      suffix: 'sus4',
      intervals: [
        [0, 1.0],
        [5, 0.78],
        [7, 0.8],
      ],
      priorBonus: -0.02,
    },
    {
      quality: 'power',
      suffix: '5',
      intervals: [
        [0, 1.0],
        [7, 0.9],
      ],
      priorBonus: -0.04,
    },
  ]

  const templates: ChordTemplate[] = []
  for (let rootPc = 0; rootPc < 12; rootPc++) {
    const root = CHORD_ROOT_BY_PC[rootPc]
    for (const spec of specs) {
      const vec = new Array<number>(12).fill(0)
      for (const [semi, w] of spec.intervals) {
        vec[(rootPc + semi) % 12] = w
      }
      const norm = Math.hypot(...vec)
      const normalized = vec.map((v) => v / (norm || 1))
      templates.push({
        id: `${root}${spec.suffix}`,
        rootPc,
        root,
        quality: spec.quality,
        suffix: spec.suffix,
        weights: normalized,
        priorBonus: spec.priorBonus,
      })
    }
  }
  return templates
}

const CHORD_TEMPLATES = buildChordTemplates()

// Krumhansl-Schmuckler key profiles
const MAJOR_KEY_PROFILE = [
  6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88,
]
const MINOR_KEY_PROFILE = [
  6.33, 2.68, 3.52, 5.38, 2.6, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17,
]

/**
 * Resamples an AudioBuffer into mono 22,050 Hz Float32Array for Basic Pitch.
 */
export async function resampleAudioBufferToMono22k(
  buffer: AudioBuffer,
): Promise<Float32Array> {
  if (
    buffer.sampleRate === BASIC_PITCH_SAMPLE_RATE &&
    buffer.numberOfChannels === 1
  ) {
    return new Float32Array(buffer.getChannelData(0))
  }

  const targetLength = Math.max(
    1,
    Math.ceil(buffer.duration * BASIC_PITCH_SAMPLE_RATE),
  )

  if (typeof OfflineAudioContext !== 'undefined') {
    const offline = new OfflineAudioContext(
      1,
      targetLength,
      BASIC_PITCH_SAMPLE_RATE,
    )
    const src = offline.createBufferSource()
    src.buffer = buffer
    src.connect(offline.destination)
    src.start(0)
    const rendered = await offline.startRendering()
    return new Float32Array(rendered.getChannelData(0))
  }

  // Fallback linear downmix + resample for environments without OfflineAudioContext
  const ch0 = buffer.getChannelData(0)
  const ch1 = buffer.numberOfChannels > 1 ? buffer.getChannelData(1) : null
  const out = new Float32Array(targetLength)
  const ratio = buffer.sampleRate / BASIC_PITCH_SAMPLE_RATE
  for (let i = 0; i < targetLength; i++) {
    const srcIdx = i * ratio
    const idx0 = Math.min(ch0.length - 1, Math.floor(srcIdx))
    const idx1 = Math.min(ch0.length - 1, idx0 + 1)
    const frac = srcIdx - idx0
    const s0 = ch1 ? 0.5 * (ch0[idx0] + ch1[idx0]) : ch0[idx0]
    const s1 = ch1 ? 0.5 * (ch0[idx1] + ch1[idx1]) : ch0[idx1]
    out[i] = s0 + (s1 - s0) * frac
  }
  return out
}

/**
 * Adaptive RMS leveling for Suno stems so quiet acoustic bars don't drop out
 * below Basic Pitch's onset threshold, while keeping true silence quiet.
 */
export function applyAdaptiveLeveling(
  samples: Float32Array,
  sampleRate = BASIC_PITCH_SAMPLE_RATE,
): Float32Array {
  const n = samples.length
  if (n === 0) return new Float32Array(0)

  // Block RMS every 50 ms, smoothed over ~400 ms window
  const blockLen = Math.max(64, Math.floor(sampleRate * 0.05))
  const numBlocks = Math.ceil(n / blockLen)
  const blockRms = new Float32Array(numBlocks)

  let globalSqSum = 0
  for (let b = 0; b < numBlocks; b++) {
    const start = b * blockLen
    const end = Math.min(n, start + blockLen)
    let sq = 0
    for (let i = start; i < end; i++) {
      const v = samples[i]
      sq += v * v
    }
    globalSqSum += sq
    blockRms[b] = Math.sqrt(sq / Math.max(1, end - start))
  }

  const globalRms = Math.sqrt(globalSqSum / n)
  if (globalRms < 1e-5) return new Float32Array(samples)

  const targetRms = 0.22
  const noiseFloor = Math.max(0.006, globalRms * 0.08)

  // Smooth RMS envelope across +/-4 blocks (~450ms)
  const blockGain = new Float32Array(numBlocks)
  for (let b = 0; b < numBlocks; b++) {
    let sum = 0
    let count = 0
    for (let k = Math.max(0, b - 4); k <= Math.min(numBlocks - 1, b + 4); k++) {
      sum += blockRms[k]
      count++
    }
    const localRms = sum / count
    if (localRms < noiseFloor) {
      blockGain[b] = 1.0
    } else {
      const desired = targetRms / localRms
      // Cap boost at 3.2x so stem bleed doesn't get exaggerated
      blockGain[b] = Math.max(0.45, Math.min(3.2, desired))
    }
  }

  const out = new Float32Array(n)
  for (let i = 0; i < n; i++) {
    const blockPos = i / blockLen
    const b0 = Math.min(numBlocks - 1, Math.floor(blockPos))
    const b1 = Math.min(numBlocks - 1, b0 + 1)
    const frac = blockPos - b0
    const gain = blockGain[b0] + (blockGain[b1] - blockGain[b0]) * frac
    const boosted = samples[i] * gain
    // Soft knee tanh limiter above 0.92
    out[i] = Math.abs(boosted) > 0.92 ? Math.tanh(boosted) : boosted
  }

  return out
}

/**
 * Extracts normalized waveform peak buckets [0..1] for canvas display.
 */
export function extractWaveformPeaks(
  samples: Float32Array,
  bucketCount = 360,
): number[] {
  const n = samples.length
  if (n === 0 || bucketCount <= 0) return []

  const peaks: number[] = new Array(bucketCount).fill(0)
  const step = n / bucketCount
  let maxPeak = 1e-6

  for (let b = 0; b < bucketCount; b++) {
    const start = Math.floor(b * step)
    const end = Math.min(n, Math.max(start + 1, Math.floor((b + 1) * step)))
    let peak = 0
    for (let i = start; i < end; i++) {
      const a = Math.abs(samples[i])
      if (a > peak) peak = a
    }
    peaks[b] = peak
    if (peak > maxPeak) maxPeak = peak
  }

  for (let b = 0; b < bucketCount; b++) {
    peaks[b] = Math.min(1, peaks[b] / maxPeak)
  }
  return peaks
}

/**
 * Estimates BPM and downbeat offset using an energy-flux onset envelope
 * + tempo autocorrelation (65–175 BPM).
 */
export function estimateBpmAndDownbeat(
  samples: Float32Array,
  sampleRate = BASIC_PITCH_SAMPLE_RATE,
): { bpm: number; downbeatOffsetSec: number; confidence: number } {
  const hop = Math.max(128, Math.round(sampleRate / 100)) // ~10ms frames
  const frameLen = hop * 2
  const numFrames = Math.floor((samples.length - frameLen) / hop)
  if (numFrames < 40) {
    return { bpm: 96, downbeatOffsetSec: 0, confidence: 0 }
  }

  // Compute rectified energy derivative (onset strength)
  const energies = new Float32Array(numFrames)
  for (let f = 0; f < numFrames; f++) {
    const start = f * hop
    let sum = 0
    for (let i = 0; i < frameLen; i++) {
      const v = samples[start + i]
      sum += v * v
    }
    energies[f] = Math.log1p(100 * Math.sqrt(sum / frameLen))
  }

  const onsetEnv = new Float32Array(numFrames)
  let maxOnset = 1e-6
  for (let f = 1; f < numFrames; f++) {
    const diff = Math.max(0, energies[f] - energies[f - 1])
    onsetEnv[f] = diff
    if (diff > maxOnset) maxOnset = diff
  }
  for (let f = 0; f < numFrames; f++) {
    onsetEnv[f] /= maxOnset
  }

  const fps = sampleRate / hop
  const minBpm = 65
  const maxBpm = 175
  const minLag = Math.max(2, Math.floor((60 / maxBpm) * fps))
  const maxLag = Math.min(
    Math.floor(numFrames / 2),
    Math.ceil((60 / minBpm) * fps),
  )

  let bestLag = Math.round((60 / 96) * fps)
  let bestScore = -1
  let meanScore = 0
  let count = 0

  for (let lag = minLag; lag <= maxLag; lag++) {
    let corr = 0
    const len = numFrames - lag
    for (let i = 0; i < len; i++) {
      corr += onsetEnv[i] * onsetEnv[i + lag]
    }
    corr /= Math.max(1, len)

    // Mild musical prior centered around 108 BPM to avoid extreme half/double-time errors
    const candidateBpm = (60 * fps) / lag
    const prior =
      0.85 + 0.15 * Math.exp(-Math.pow((candidateBpm - 108) / 48, 2))
    const score = corr * prior

    meanScore += score
    count++
    if (score > bestScore) {
      bestScore = score
      bestLag = lag
    }
  }

  const rawBpm = (60 * fps) / bestLag
  const bpm = Math.round(Math.max(minBpm, Math.min(maxBpm, rawBpm)))
  const avg = count > 0 ? meanScore / count : 0
  const confidence =
    avg > 0 ? Math.min(1, Math.max(0, (bestScore / avg - 1) / 2.2)) : 0

  // Find strongest downbeat phase within one beat
  const beatFrames = Math.max(4, Math.round((60 / bpm) * fps))
  let bestPhase = 0
  let bestPhaseScore = -1
  for (let phase = 0; phase < beatFrames; phase++) {
    let score = 0
    for (let f = phase; f < numFrames; f += beatFrames) {
      score += onsetEnv[f]
    }
    if (score > bestPhaseScore) {
      bestPhaseScore = score
      bestPhase = phase
    }
  }

  return {
    bpm,
    downbeatOffsetSec: Number((bestPhase / fps).toFixed(3)),
    confidence: Number(confidence.toFixed(2)),
  }
}

/**
 * Goertzel DFT energy at a single frequency on a Hann-windowed slice.
 */
function goertzelPower(
  samples: Float32Array,
  start: number,
  length: number,
  targetHz: number,
  sampleRate: number,
): number {
  const omega = (2 * Math.PI * targetHz) / sampleRate
  const coeff = 2 * Math.cos(omega)
  let s0 = 0
  let s1 = 0
  let s2 = 0
  const invLenMinus1 = length > 1 ? 1 / (length - 1) : 0

  for (let i = 0; i < length; i++) {
    const win = 0.5 * (1 - Math.cos(2 * Math.PI * i * invLenMinus1))
    s0 = samples[start + i] * win + coeff * s1 - s2
    s2 = s1
    s1 = s0
  }

  const power = s1 * s1 + s2 * s2 - coeff * s1 * s2
  return Math.max(0, power)
}

/**
 * Computes a 12-bin guitar pitch-class chroma vector for a sample window
 * spanning MIDI 40 (E2 = 82.4 Hz) through MIDI 84 (C6 = 1046.5 Hz).
 */
export function computeChromaVector(
  samples: Float32Array,
  start: number,
  length: number,
  sampleRate = BASIC_PITCH_SAMPLE_RATE,
): number[] {
  const chroma = new Array<number>(12).fill(0)
  const actualStart = Math.max(0, Math.min(samples.length, start))
  const actualLen = Math.min(length, samples.length - actualStart)
  if (actualLen < 128) return chroma

  // Cap analysis window to ~4096 samples (~185ms at 22kHz) for snappy speed
  const winLen = Math.min(actualLen, 4096)

  for (let midi = 40; midi <= 83; midi++) {
    const hz = 440 * Math.pow(2, (midi - 69) / 12)
    // Slight emphasis on bass/midrange fundamentals where guitar harmony lives
    const octaveWeight = midi < 55 ? 1.25 : midi < 72 ? 1.0 : 0.72
    const mag = Math.sqrt(
      goertzelPower(samples, actualStart, winLen, hz, sampleRate),
    )
    chroma[midi % 12] += mag * octaveWeight
  }

  const norm = Math.hypot(...chroma)
  if (norm > 1e-6) {
    for (let i = 0; i < 12; i++) chroma[i] /= norm
  }
  return chroma
}

function pearsonCorr(a: readonly number[], b: readonly number[]): number {
  let ma = 0
  let mb = 0
  for (let i = 0; i < a.length; i++) {
    ma += a[i]
    mb += b[i]
  }
  ma /= a.length
  mb /= b.length

  let num = 0
  let da = 0
  let db = 0
  for (let i = 0; i < a.length; i++) {
    const xa = a[i] - ma
    const xb = b[i] - mb
    num += xa * xb
    da += xa * xa
    db += xb * xb
  }
  const denom = Math.sqrt(da * db)
  return denom > 1e-9 ? num / denom : 0
}

/**
 * Estimates continuous beat-synced chord progression (via Viterbi HMM smoothing)
 * and overall musical key from the isolated guitar stem.
 */
export function estimateChordsAndKey(
  samples: Float32Array,
  sampleRate = BASIC_PITCH_SAMPLE_RATE,
  bpm = 96,
  downbeatOffsetSec = 0,
): {
  chords: ChordSegment[]
  keyRoot: KeyName
  keyScale: ScaleKey
} {
  const durationSec = samples.length / sampleRate
  const beatSec = 60 / Math.max(40, bpm)
  // Evaluate chords at 1-beat resolution (cleanest for acoustic arpeggios)
  const totalBeats = Math.max(
    1,
    Math.ceil((durationSec - downbeatOffsetSec) / beatSec),
  )

  const beatChromas: number[][] = []
  const beatRms: number[] = []
  const globalChroma = new Array<number>(12).fill(0)

  for (let b = 0; b < totalBeats; b++) {
    const tStart = Math.max(0, downbeatOffsetSec + b * beatSec)
    const sStart = Math.floor(tStart * sampleRate)
    const sLen = Math.max(256, Math.floor(beatSec * sampleRate))
    const actualEnd = Math.min(samples.length, sStart + sLen)

    let sq = 0
    for (let i = sStart; i < actualEnd; i++) {
      sq += samples[i] * samples[i]
    }
    const rms = Math.sqrt(sq / Math.max(1, actualEnd - sStart))
    beatRms.push(rms)

    // Average two slices inside the beat so sustained arpeggio chord tones accumulate cleanly
    const c1 = computeChromaVector(samples, sStart, sLen, sampleRate)
    const midStart = Math.min(samples.length, sStart + Math.floor(sLen * 0.45))
    const c2 = computeChromaVector(
      samples,
      midStart,
      Math.max(256, actualEnd - midStart),
      sampleRate,
    )
    const combined = new Array<number>(12)
    for (let pc = 0; pc < 12; pc++) {
      combined[pc] = 0.5 * (c1[pc] + c2[pc])
      globalChroma[pc] += combined[pc] * rms
    }
    const norm = Math.hypot(...combined)
    if (norm > 1e-6) {
      for (let pc = 0; pc < 12; pc++) combined[pc] /= norm
    }
    beatChromas.push(combined)
  }

  // Estimate key via Krumhansl-Schmuckler correlation
  let bestKeyPc = 0
  let bestKeyScale: ScaleKey = 'major'
  let bestKeyCorr = -Infinity
  for (let pc = 0; pc < 12; pc++) {
    const rotated = new Array<number>(12)
    for (let i = 0; i < 12; i++) rotated[i] = globalChroma[(pc + i) % 12]

    const majCorr = pearsonCorr(rotated, MAJOR_KEY_PROFILE)
    if (majCorr > bestKeyCorr) {
      bestKeyCorr = majCorr
      bestKeyPc = pc
      bestKeyScale = 'major'
    }
    const minCorr = pearsonCorr(rotated, MINOR_KEY_PROFILE)
    if (minCorr > bestKeyCorr) {
      bestKeyCorr = minCorr
      bestKeyPc = pc
      bestKeyScale = 'minor'
    }
  }

  // Viterbi HMM over CHORD_TEMPLATES to prevent beat-to-beat chord jitter
  const numTemplates = CHORD_TEMPLATES.length
  const dp: number[][] = Array.from({ length: totalBeats }, () =>
    new Array<number>(numTemplates).fill(-Infinity),
  )
  const backptr: number[][] = Array.from({ length: totalBeats }, () =>
    new Array<number>(numTemplates).fill(0),
  )
  const emissionConf: number[][] = Array.from({ length: totalBeats }, () =>
    new Array<number>(numTemplates).fill(0),
  )

  const maxRms = Math.max(1e-5, ...beatRms)
  const switchPenalty = 0.34 // Prefer staying on a chord across arpeggio beats unless chroma clearly shifts

  for (let b = 0; b < totalBeats; b++) {
    const chroma = beatChromas[b]
    const silent = beatRms[b] < maxRms * 0.04

    for (let t = 0; t < numTemplates; t++) {
      const tpl = CHORD_TEMPLATES[t]
      let dot = 0
      for (let pc = 0; pc < 12; pc++) {
        dot += chroma[pc] * tpl.weights[pc]
      }
      const emit = silent ? 0 : dot + tpl.priorBonus
      emissionConf[b][t] = Math.max(0, Math.min(1, dot))

      if (b === 0) {
        dp[0][t] = emit
        backptr[0][t] = t
      } else {
        let bestPrevScore = -Infinity
        let bestPrevIdx = 0
        for (let prev = 0; prev < numTemplates; prev++) {
          const trans = prev === t ? 0 : -switchPenalty
          const score = dp[b - 1][prev] + trans + emit
          if (score > bestPrevScore) {
            bestPrevScore = score
            bestPrevIdx = prev
          }
        }
        dp[b][t] = bestPrevScore
        backptr[b][t] = bestPrevIdx
      }
    }
  }

  // Backtrack best chord per beat
  const path = new Array<number>(totalBeats).fill(0)
  let bestLast = 0
  let bestLastScore = -Infinity
  for (let t = 0; t < numTemplates; t++) {
    if (dp[totalBeats - 1][t] > bestLastScore) {
      bestLastScore = dp[totalBeats - 1][t]
      bestLast = t
    }
  }
  path[totalBeats - 1] = bestLast
  for (let b = totalBeats - 2; b >= 0; b--) {
    path[b] = backptr[b + 1][path[b + 1]]
  }

  // Merge contiguous beats with identical chord
  const chords: ChordSegment[] = []
  let runStart = 0
  while (runStart < totalBeats) {
    const tplIdx = path[runStart]
    let runEnd = runStart + 1
    let confSum = emissionConf[runStart][tplIdx]
    while (runEnd < totalBeats && path[runEnd] === tplIdx) {
      confSum += emissionConf[runEnd][tplIdx]
      runEnd++
    }

    const tpl = CHORD_TEMPLATES[tplIdx]
    const startTimeSec = Math.max(0, downbeatOffsetSec + runStart * beatSec)
    const endTimeSec = Math.min(
      durationSec,
      downbeatOffsetSec + runEnd * beatSec,
    )
    chords.push({
      id: `chord-${chords.length}`,
      startTimeSec,
      endTimeSec,
      startBeat: runStart,
      durationBeats: runEnd - runStart,
      label: tpl.id,
      root: tpl.root,
      quality: tpl.quality,
      confidence: Number((confSum / (runEnd - runStart)).toFixed(2)),
    })

    runStart = runEnd
  }

  return {
    chords,
    keyRoot: KEY_NAME_BY_PC[bestKeyPc],
    keyScale: bestKeyScale,
  }
}

/**
 * Generates a realistic clean acoustic fingerstyle arpeggio demo track
 * (Am -> F -> C -> G at 96 BPM, 4 bars = 10 seconds) at 22,050 Hz mono.
 * Used both for the 1-click "Load Acoustic Demo" button and unit tests.
 */
export function synthesizeAcousticDemoTrack(
  sampleRate = BASIC_PITCH_SAMPLE_RATE,
): {
  samples: Float32Array
  sampleRate: number
  bpm: number
  title: string
  expectedChords: readonly string[]
} {
  const bpm = 96
  const beatSec = 60 / bpm
  const totalBeats = 16
  const totalSec = totalBeats * beatSec + 0.8
  const length = Math.ceil(totalSec * sampleRate)
  const samples = new Float32Array(length)

  // Acoustic plucked string voice (additive harmonics + fast pick transient + natural decay)
  const addPluck = (
    midi: number,
    startSec: number,
    durSec: number,
    gain: number,
  ) => {
    const freq = 440 * Math.pow(2, (midi - 69) / 12)
    const sStart = Math.floor(startSec * sampleRate)
    const sCount = Math.min(length - sStart, Math.floor(durSec * sampleRate))
    if (sStart < 0 || sCount <= 0) return

    const harmonics = [
      { mult: 1, amp: 1.0, decay: 2.2 },
      { mult: 2, amp: 0.45, decay: 3.4 },
      { mult: 3, amp: 0.22, decay: 4.8 },
      { mult: 4, amp: 0.1, decay: 6.5 },
    ]

    for (let i = 0; i < sCount; i++) {
      const t = i / sampleRate
      const attack = Math.min(1, t / 0.008)
      const release = i > sCount - 440 ? Math.max(0, (sCount - i) / 440) : 1
      let val = 0
      for (const h of harmonics) {
        val +=
          h.amp *
          Math.exp(-h.decay * t) *
          Math.sin(2 * Math.PI * freq * h.mult * t)
      }
      samples[sStart + i] += val * attack * release * gain
    }
  }

  // 4-bar acoustic fingerstyle arpeggio (Am -> F -> C -> G)
  const bars: Array<{
    bass: number
    arp: readonly number[]
  }> = [
    // Bar 1: Am (A2=45, E3=52, A3=57, C4=60, E4=64)
    { bass: 45, arp: [52, 57, 60, 64, 60, 57, 52] },
    // Bar 2: F (F2=41, C3=48, F3=53, A3=57, C4=60)
    { bass: 41, arp: [48, 53, 57, 60, 57, 53, 48] },
    // Bar 3: C (C3=48, E3=52, G3=55, C4=60, E4=64)
    { bass: 48, arp: [52, 55, 60, 64, 60, 55, 52] },
    // Bar 4: G (G2=43, B2=47, D3=50, G3=55, B3=59, D4=62)
    { bass: 43, arp: [50, 55, 59, 62, 59, 55, 50] },
  ]

  bars.forEach((bar, barIdx) => {
    const barStartBeat = barIdx * 4
    // Let thumb bass ring underneath
    addPluck(bar.bass, barStartBeat * beatSec, beatSec * 3.6, 0.28)
    // Pinch melody note on beat 1
    addPluck(bar.arp[3], barStartBeat * beatSec, beatSec * 1.4, 0.22)
    // Eighth-note fingerstyle arpeggio across remaining 7 eighth-note slots
    bar.arp.forEach((midi, idx) => {
      const beat = barStartBeat + (idx + 1) * 0.5
      addPluck(midi, beat * beatSec, beatSec * 1.35, 0.21)
    })
  })

  // Normalize cleanly to 0.88 peak
  let peak = 1e-6
  for (let i = 0; i < length; i++) {
    const a = Math.abs(samples[i])
    if (a > peak) peak = a
  }
  const scale = 0.88 / peak
  for (let i = 0; i < length; i++) samples[i] *= scale

  return {
    samples,
    sampleRate,
    bpm,
    title: 'Acoustic Fingerstyle Demo (Am–F–C–G)',
    expectedChords: ['Am', 'F', 'C', 'G'],
  }
}

/**
 * Encodes a mono Float32Array into an AudioBuffer for Web Audio playback.
 */
export function float32ToAudioBuffer(
  ctx: BaseAudioContext,
  samples: Float32Array,
  sampleRate = BASIC_PITCH_SAMPLE_RATE,
): AudioBuffer {
  const buf = ctx.createBuffer(1, samples.length, sampleRate)
  buf.getChannelData(0).set(samples)
  return buf
}
