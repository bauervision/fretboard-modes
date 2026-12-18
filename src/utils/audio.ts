// src/utils/audio.ts
//
// Studio Electric Guitar Web Audio Engine (v2):
// - Hybrid Physical-Harmonic Steel-String DI Synthesizer (true inharmonicity,
//   dual-polarization string shimmer, frequency-dependent harmonic decay,
//   tortoiseshell pick transient layer skipped cleanly on H/P legato, and
//   authentic pre-amp magnetic pickup RLC resonance filtering).
// - 5 Studio Amp Rigs (Metal, Lead, Crunch, Jazz, Funk) with optical sustain,
//   3-stage cascaded asymmetric tube preamps (4x oversampling), and true
//   STEREO dual-mic speaker cabinet impulse responses (SM57 Left + R121 Right).
// - Smooth stereo lead delay, dark studio room ambience, master limiter, and
//   smart monophonic voice choking for razor-sharp shred, sweep, & legato runs.

import type {
  GuitarTechnique,
  PickStroke,
  TechniqueCategoryId,
} from './exercises'
import type { GenreId } from './genres'

export type GuitarToneId =
  'metal' | 'lead' | 'crunch' | 'jazz' | 'funk' | 'acoustic'

export type GuitarToneDef = {
  id: GuitarToneId
  label: string
}

export const GUITAR_TONES: readonly GuitarToneDef[] = [
  { id: 'metal', label: 'Metal' },
  { id: 'lead', label: 'Lead' },
  { id: 'crunch', label: 'Crunch' },
  { id: 'jazz', label: 'Jazz' },
  { id: 'funk', label: 'Funk' },
  { id: 'acoustic', label: 'Acoustic' },
] as const

export function getDefaultToneForGenre(genre?: GenreId): GuitarToneId {
  switch (genre) {
    case 'metalcore':
    case 'nu_metal':
      return 'metal'
    case 'rock_80s':
      return 'lead'
    case 'jazz':
      return 'jazz'
    case 'funk':
      return 'funk'
    case 'classic_rock':
    case 'grunge_alt':
    default:
      return 'crunch'
  }
}

export function getDefaultToneForTechnique(
  category?: TechniqueCategoryId,
): GuitarToneId {
  switch (category) {
    case 'sweep_picking':
    case 'legato':
    case 'arpeggios':
      return 'lead'
    case 'picking_speed':
    case 'string_skipping':
      return 'metal'
    case 'modal_mastery':
    default:
      return 'crunch'
  }
}

export function midiToFrequency(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12)
}

export type PlayNoteOptions = {
  midi: number
  durationSec: number
  technique?: GuitarTechnique
  bendSemitones?: number
  tone?: GuitarToneId
  fromMidi?: number
  stringIdx?: number
  pickStroke?: PickStroke
  /** When true, allows up to 6 distinct strings to ring out simultaneously (for chord strums). */
  polyphonic?: boolean
}

// ---------- Pure DSP Primitives (exported for Vitest verification) ----------

function mulberry32(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

type BiquadKind = 'lowpass' | 'highpass' | 'peaking' | 'lowshelf'

function applyBiquadInPlace(
  samples: Float32Array,
  sampleRate: number,
  kind: BiquadKind,
  freq: number,
  q: number,
  gainDb = 0,
): void {
  const clampedFreq = Math.max(20, Math.min(sampleRate * 0.45, freq))
  const w0 = (2 * Math.PI * clampedFreq) / sampleRate
  const cosW0 = Math.cos(w0)
  const sinW0 = Math.sin(w0)
  const alpha = sinW0 / (2 * Math.max(0.1, q))
  const A = Math.pow(10, gainDb / 40)

  let b0 = 1
  let b1 = 0
  let b2 = 0
  let a0 = 1
  let a1 = 0
  let a2 = 0

  if (kind === 'lowpass') {
    b0 = (1 - cosW0) / 2
    b1 = 1 - cosW0
    b2 = (1 - cosW0) / 2
    a0 = 1 + alpha
    a1 = -2 * cosW0
    a2 = 1 - alpha
  } else if (kind === 'highpass') {
    b0 = (1 + cosW0) / 2
    b1 = -(1 + cosW0)
    b2 = (1 + cosW0) / 2
    a0 = 1 + alpha
    a1 = -2 * cosW0
    a2 = 1 - alpha
  } else if (kind === 'peaking') {
    b0 = 1 + alpha * A
    b1 = -2 * cosW0
    b2 = 1 - alpha * A
    a0 = 1 + alpha / A
    a1 = -2 * cosW0
    a2 = 1 - alpha / A
  } else {
    const sqrtA2Alpha = 2 * Math.sqrt(A) * alpha
    b0 = A * (A + 1 - (A - 1) * cosW0 + sqrtA2Alpha)
    b1 = 2 * A * (A - 1 - (A + 1) * cosW0)
    b2 = A * (A + 1 - (A - 1) * cosW0 - sqrtA2Alpha)
    a0 = A + 1 + (A - 1) * cosW0 + sqrtA2Alpha
    a1 = -2 * (A - 1 + (A + 1) * cosW0)
    a2 = A + 1 + (A - 1) * cosW0 - sqrtA2Alpha
  }

  const nb0 = b0 / a0
  const nb1 = b1 / a0
  const nb2 = b2 / a0
  const na1 = a1 / a0
  const na2 = a2 / a0

  let x1 = 0
  let x2 = 0
  let y1 = 0
  let y2 = 0

  for (let i = 0; i < samples.length; i++) {
    const x0 = samples[i]
    const y0 = nb0 * x0 + nb1 * x1 + nb2 * x2 - na1 * y1 - na2 * y2
    samples[i] = y0
    x2 = x1
    x1 = x0
    y2 = y1
    y1 = y0
  }
}

export type StringVoiceProfile =
  | 'bridge'
  | 'lead'
  | 'crunch'
  | 'neck'
  | 'funk'
  | 'acoustic'
  | 'pm_bridge'
  | 'pm_crunch'

/**
 * Synthesizes an authentic dry electric-guitar DI note using hybrid
 * physical-harmonic string modeling + magnetic pickup RLC resonance:
 *
 * 1. Exact steel-string partial series with realistic wound/plain inharmonicity
 *    and pickup/pluck comb geometry (no random noise buzz in the sustain tail).
 * 2. Frequency-dependent harmonic damping so upper harmonics shimmer on attack
 *    and melt organically into warm singing fundamental sustain.
 * 3. Subtle dual-polarization string beating so long bends & notes feel alive.
 * 4. Short tortoiseshell pick-scrape transient in the first 16ms (cleanly
 *    skipped when hammer-on / pull-off legato starts at offset 26ms).
 * 5. True 2nd-order Magnetic Pickup RLC resonant lowpass + body warmth baked
 *    in BEFORE tube saturation, eliminating harsh digital intermodulation fizz.
 */
export function synthesizeGuitarStringSamples(
  midi: number,
  sampleRate: number,
  profile: StringVoiceProfile,
  durationSec = 1.95,
): Float32Array<ArrayBuffer> {
  const f0 = midiToFrequency(midi)
  const isPalmMute = profile === 'pm_bridge' || profile === 'pm_crunch'
  const totalSamples = Math.max(
    Math.floor(sampleRate * (isPalmMute ? 0.38 : durationSec)),
    1024,
  )
  const buf = new ArrayBuffer(totalSamples * Float32Array.BYTES_PER_ELEMENT)
  const out = new Float32Array(buf)

  // Real steel-string physics parameters
  const isWoundString = midi < 55
  const inharmonicityB = isWoundString ? 0.00018 : 0.000075
  const pickupPos =
    profile === 'neck'
      ? 0.265
      : profile === 'acoustic'
        ? 0.21
        : profile === 'funk'
          ? 0.195
          : profile === 'crunch' || profile === 'pm_crunch'
            ? 0.155
            : profile === 'lead'
              ? 0.145
              : 0.118 // Bridge humbucker bite
  const pluckPos =
    profile === 'neck' ? 0.24 : profile === 'acoustic' ? 0.22 : 0.19

  // Spectral tilt & decay calibrated per pickup/playing style
  const spectralTilt =
    profile === 'neck'
      ? 1.42
      : profile === 'acoustic'
        ? 1.32
        : isPalmMute
          ? 1.55
          : profile === 'funk'
            ? 0.98
            : profile === 'lead'
              ? 1.12
              : 1.06

  // Fundamental decay rate (1/sec); lower values = longer natural sustain
  const baseDecay = isPalmMute
    ? 11.5
    : profile === 'lead'
      ? 0.62
      : profile === 'bridge'
        ? 0.72
        : profile === 'acoustic'
          ? 0.78
          : profile === 'crunch'
            ? 0.85
            : profile === 'neck'
              ? 1.05
              : 1.25
  const harmonicDamp = isPalmMute
    ? 0.55
    : profile === 'neck'
      ? 0.24
      : profile === 'acoustic'
        ? 0.21
        : profile === 'funk'
          ? 0.09
          : 0.13

  const maxFreq = Math.min(sampleRate * 0.42, isPalmMute ? 2800 : 7200)
  const maxHarmonics = Math.min(
    isPalmMute ? 12 : 22,
    Math.max(4, Math.floor(maxFreq / f0)),
  )
  const rand = mulberry32(midi * 6133 + profile.length * 997 + 17)

  // Accumulate partials using fast 2-multiply recursive oscillators
  for (let k = 1; k <= maxHarmonics; k++) {
    const fk = k * f0 * Math.sqrt(1 + inharmonicityB * k * k)
    if (fk >= maxFreq) break

    const pickupComb = 0.22 + 0.78 * Math.abs(Math.sin(Math.PI * k * pickupPos))
    const pluckComb = 0.3 + 0.7 * Math.abs(Math.sin(Math.PI * k * pluckPos))
    // Slight warm boost on fundamental + 2nd harmonic for muscular body
    const bodyWeight = k === 1 ? 1.15 : k === 2 ? 0.95 : 1.0
    const amp =
      (bodyWeight * pickupComb * pluckComb) / Math.pow(k, spectralTilt)
    if (amp < 0.008) continue

    // Frequency-dependent exponential decay per sample
    const decayPerSec =
      baseDecay * (1 + harmonicDamp * Math.pow(k - 1, 1.55)) +
      (isWoundString ? 0 : 0.12)
    const decayMul = Math.exp(-decayPerSec / sampleRate)

    // Primary polarization oscillator
    const w = (2 * Math.PI * fk) / sampleRate
    const phase0 = (rand() - 0.5) * 0.6
    let sPrev = amp * Math.sin(phase0 - w)
    let sCurr = amp * Math.sin(phase0)
    const c2 = 2 * Math.cos(w) * decayMul
    const d2 = decayMul * decayMul

    // Subtle secondary polarization detuning on lower harmonics (real string shimmer!)
    const hasShimmer = !isPalmMute && k <= 6
    let bPrev = 0
    let bCurr = 0
    let bc2 = 0
    if (hasShimmer) {
      const detuneHz = (k % 2 === 0 ? 0.55 : -0.45) * (1 + k * 0.15)
      const wb = (2 * Math.PI * (fk + detuneHz)) / sampleRate
      const bAmp = amp * 0.24
      const bPhase = rand() * Math.PI * 2
      bPrev = bAmp * Math.sin(bPhase - wb)
      bCurr = bAmp * Math.sin(bPhase)
      bc2 = 2 * Math.cos(wb) * decayMul
    }

    // Stop looping once harmonic drops below -80dB for speed
    const activeLen = Math.min(
      totalSamples,
      Math.max(256, Math.ceil((9.2 / Math.max(0.2, decayPerSec)) * sampleRate)),
    )

    if (hasShimmer) {
      for (let n = 0; n < activeLen; n++) {
        out[n] += sCurr + bCurr
        const sNext = c2 * sCurr - d2 * sPrev
        sPrev = sCurr
        sCurr = sNext

        const bNext = bc2 * bCurr - d2 * bPrev
        bPrev = bCurr
        bCurr = bNext
      }
    } else {
      for (let n = 0; n < activeLen; n++) {
        out[n] += sCurr
        const sNext = c2 * sCurr - d2 * sPrev
        sPrev = sCurr
        sCurr = sNext
      }
    }
  }

  // Layer short tortoiseshell pick-on-string attack transient (0..18ms only;
  // legato notes skip past 26ms so hammer-ons & pull-offs stay silky clean!)
  const pickLen = Math.min(totalSamples, Math.floor(sampleRate * 0.018))
  const pickAmp = isPalmMute
    ? 0.42
    : profile === 'acoustic'
      ? 0.08
      : profile === 'neck'
        ? 0.14
        : profile === 'funk'
          ? 0.34
          : 0.28
  let pickLp = 0
  for (let i = 0; i < pickLen; i++) {
    const t = i / pickLen
    const env = Math.pow(1 - t, 2.4)
    const white = rand() * 2 - 1
    // Band-limited scratchy plectrum chirp
    pickLp = pickLp * 0.45 + white * 0.55
    out[i] += pickLp * env * pickAmp
  }

  // Magnetic Pickup RLC Resonance + Electric/Acoustic Body EQ (BEFORE tube distortion!)
  if (profile === 'acoustic') {
    // Spruce-top nylon/steel fingerstyle body resonances (Helmholtz air + main top plate)
    applyBiquadInPlace(out, sampleRate, 'peaking', 112, 1.5, 4.0)
    applyBiquadInPlace(out, sampleRate, 'peaking', 235, 1.2, 2.8)
    applyBiquadInPlace(out, sampleRate, 'peaking', 680, 1.4, -2.5)
    applyBiquadInPlace(out, sampleRate, 'lowpass', 3600, 0.85)
  } else if (profile === 'neck') {
    applyBiquadInPlace(out, sampleRate, 'peaking', 195, 1.1, 3.5)
    applyBiquadInPlace(out, sampleRate, 'lowpass', 1850, 1.35)
  } else if (profile === 'funk') {
    // Signature Strat Pos-4 glassy quack
    applyBiquadInPlace(out, sampleRate, 'peaking', 1150, 1.6, -4.0)
    applyBiquadInPlace(out, sampleRate, 'lowpass', 4300, 2.35)
  } else if (isPalmMute) {
    // Chunky low-end bridge palm-mute body + heavy top-end hand damping
    applyBiquadInPlace(out, sampleRate, 'peaking', 135, 1.4, 5.0)
    applyBiquadInPlace(out, sampleRate, 'lowpass', 1450, 1.1)
  } else if (profile === 'lead') {
    // Singing thick humbucker lead resonance
    applyBiquadInPlace(out, sampleRate, 'peaking', 240, 1.1, 2.5)
    applyBiquadInPlace(out, sampleRate, 'lowpass', 2650, 2.05)
  } else if (profile === 'crunch') {
    applyBiquadInPlace(out, sampleRate, 'peaking', 230, 1.1, 2.2)
    applyBiquadInPlace(out, sampleRate, 'lowpass', 3100, 1.85)
  } else {
    // Aggressive modern bridge humbucker (EMG-81 / SD JB resonant peak)
    applyBiquadInPlace(out, sampleRate, 'peaking', 200, 1.1, 2.0)
    applyBiquadInPlace(out, sampleRate, 'lowpass', 2950, 2.2)
  }

  // Soft 1.8ms onset de-click & tail fade BEFORE peak normalization
  const attackSamples = Math.min(Math.floor(sampleRate * 0.0018), totalSamples)
  for (let i = 0; i < attackSamples; i++) {
    out[i] *= i / attackSamples
  }
  const tailFade = Math.min(Math.floor(sampleRate * 0.035), totalSamples)
  for (let i = 0; i < tailFade; i++) {
    const pos = totalSamples - 1 - i
    out[pos] *= i / tailFade
  }

  let peak = 0.0001
  for (let i = 0; i < totalSamples; i++) {
    const absCurr = Math.abs(out[i])
    if (absCurr > peak) peak = absCurr
  }

  const norm = 0.88 / peak
  for (let i = 0; i < totalSamples; i++) {
    out[i] *= norm
  }

  return out
}

/** Backwards-compatible alias for unit tests and DSP callers. */
export const synthesizeKarplusStringSamples = synthesizeGuitarStringSamples

/**
 * Asymmetric dual-slope vacuum-tube saturation waveshaper curve.
 * Positive half models tighter grid-current limiting while negative half models
 * rounder cathode cutoff, creating rich even + odd tube harmonics with exact
 * zero-crossing symmetry (zero DC thump).
 */
export function createTubeSaturationCurve(
  drive: number,
  asymmetry = 0.14,
): Float32Array<ArrayBuffer> {
  const samples = 2048
  const buf = new ArrayBuffer(samples * Float32Array.BYTES_PER_ELEMENT)
  const curve = new Float32Array(buf)
  const posDrive = Math.max(0.2, drive * (1 + asymmetry))
  const negDrive = Math.max(0.2, drive * (1 - asymmetry))
  const posMax = Math.max(0.001, Math.tanh(posDrive))
  const negMax = Math.max(0.001, Math.tanh(negDrive))
  const negHeadroom = 1 - Math.abs(asymmetry) * 0.5

  for (let i = 0; i < samples; i++) {
    const x = (i * 2) / (samples - 1) - 1
    if (x >= 0) {
      curve[i] = Math.tanh(posDrive * x) / posMax
    } else {
      curve[i] = (Math.tanh(negDrive * x) / negMax) * negHeadroom
    }
  }
  return curve
}

/**
 * Synthesizes a realistic guitar speaker cabinet impulse response for a given
 * amp tone and mic position ('sm57' crisp on-axis dynamic or 'r121' warm
 * off-axis ribbon) so stereo dual-mic ConvolverNodes sound wide and studio-real.
 */
export function createCabinetIRSamples(
  tone: GuitarToneId,
  sampleRate: number,
  mic: 'sm57' | 'r121' = 'sm57',
): Float32Array<ArrayBuffer> {
  const len = Math.max(1024, Math.floor(sampleRate * 0.046))
  const buf = new ArrayBuffer(len * Float32Array.BYTES_PER_ELEMENT)
  const ir = new Float32Array(buf)

  // Slight natural off-axis distance offset on the R121 ribbon mic for stereo width
  const baseOffset = mic === 'r121' ? Math.floor(sampleRate * 0.00055) : 0
  ir[baseOffset] = 1.0

  const taps: ReadonlyArray<readonly [number, number]> =
    tone === 'metal' || tone === 'lead'
      ? [
          [0.0007, -0.2],
          [0.00185, 0.15],
          [0.0041, -0.08],
          [0.0076, 0.045],
        ]
      : tone === 'crunch'
        ? [
            [0.0009, -0.17],
            [0.0024, 0.17],
            [0.0052, -0.09],
            [0.0092, 0.055],
          ]
        : tone === 'acoustic'
          ? [
              [0.0008, 0.14],
              [0.0022, -0.09],
              [0.0048, 0.06],
              [0.0085, -0.04],
            ]
          : [
              [0.0011, 0.15],
              [0.003, -0.1],
              [0.0063, 0.06],
            ]

  for (const [sec, amp] of taps) {
    const pos = Math.min(len - 1, baseOffset + Math.floor(sec * sampleRate))
    ir[pos] += mic === 'r121' ? amp * 0.9 : amp
  }

  if (tone === 'metal' || tone === 'lead') {
    // 4x12 Closed-Back Celestion Vintage 30 (SM57 punch + R121 warm body)
    applyBiquadInPlace(ir, sampleRate, 'highpass', 82, 0.85)
    applyBiquadInPlace(ir, sampleRate, 'highpass', 72, 0.72)
    applyBiquadInPlace(
      ir,
      sampleRate,
      'peaking',
      110,
      2.0,
      mic === 'r121' ? 6.8 : 5.0,
    ) // closed-back cab thump
    applyBiquadInPlace(ir, sampleRate, 'peaking', 350, 1.7, -4.8) // clear box mud
    applyBiquadInPlace(
      ir,
      sampleRate,
      'peaking',
      tone === 'lead' ? 1750 : 2150,
      1.5,
      mic === 'sm57' ? 5.5 : 3.2,
    ) // V30 midrange cut
    applyBiquadInPlace(ir, sampleRate, 'peaking', 4050, 2.3, -8.5) // kill harsh fizz
    const lpCut = mic === 'r121' ? 3900 : 4550
    applyBiquadInPlace(ir, sampleRate, 'lowpass', lpCut, 0.82)
    applyBiquadInPlace(ir, sampleRate, 'lowpass', lpCut + 450, 0.7)
    applyBiquadInPlace(ir, sampleRate, 'lowpass', lpCut + 950, 0.65)
  } else if (tone === 'crunch') {
    // 4x12 Marshall Greenback
    applyBiquadInPlace(ir, sampleRate, 'highpass', 78, 0.8)
    applyBiquadInPlace(
      ir,
      sampleRate,
      'peaking',
      122,
      1.8,
      mic === 'r121' ? 5.5 : 4.2,
    )
    applyBiquadInPlace(ir, sampleRate, 'peaking', 410, 1.5, -2.8)
    applyBiquadInPlace(
      ir,
      sampleRate,
      'peaking',
      1550,
      1.35,
      mic === 'sm57' ? 4.8 : 3.0,
    )
    applyBiquadInPlace(ir, sampleRate, 'peaking', 3850, 2.2, -6.5)
    const lpCut = mic === 'r121' ? 3700 : 4250
    applyBiquadInPlace(ir, sampleRate, 'lowpass', lpCut, 0.78)
    applyBiquadInPlace(ir, sampleRate, 'lowpass', lpCut + 550, 0.7)
  } else if (tone === 'acoustic') {
    // Stereo Close-Mic Acoustic Body IR (12th-fret condenser Left + warm bridge/body Right)
    applyBiquadInPlace(ir, sampleRate, 'highpass', 62, 0.72)
    applyBiquadInPlace(
      ir,
      sampleRate,
      'peaking',
      118,
      1.6,
      mic === 'r121' ? 3.8 : 2.0,
    )
    applyBiquadInPlace(ir, sampleRate, 'peaking', 240, 1.3, 2.2)
    applyBiquadInPlace(ir, sampleRate, 'peaking', 460, 1.5, -2.4)
    applyBiquadInPlace(
      ir,
      sampleRate,
      'peaking',
      3400,
      1.2,
      mic === 'sm57' ? 2.6 : 0.9,
    )
    const lpCut = mic === 'r121' ? 6000 : 7200
    applyBiquadInPlace(ir, sampleRate, 'lowpass', lpCut, 0.72)
  } else if (tone === 'jazz') {
    // 1x12 Warm Open-Back Jazz Combo
    applyBiquadInPlace(ir, sampleRate, 'highpass', 68, 0.7)
    applyBiquadInPlace(ir, sampleRate, 'peaking', 165, 1.35, 4.2)
    applyBiquadInPlace(ir, sampleRate, 'peaking', 760, 1.1, 2.0)
    const lpCut = mic === 'r121' ? 2500 : 2900
    applyBiquadInPlace(ir, sampleRate, 'lowpass', lpCut, 0.72)
    applyBiquadInPlace(ir, sampleRate, 'lowpass', lpCut + 650, 0.65)
  } else {
    // 2x12 Bright Fender Twin Clean
    applyBiquadInPlace(ir, sampleRate, 'highpass', 92, 0.8)
    applyBiquadInPlace(ir, sampleRate, 'peaking', 140, 1.4, 2.2)
    applyBiquadInPlace(ir, sampleRate, 'peaking', 470, 1.5, -3.2)
    applyBiquadInPlace(
      ir,
      sampleRate,
      'peaking',
      3050,
      1.3,
      mic === 'sm57' ? 4.5 : 2.8,
    )
    const lpCut = mic === 'r121' ? 5000 : 5700
    applyBiquadInPlace(ir, sampleRate, 'lowpass', lpCut, 0.75)
    applyBiquadInPlace(ir, sampleRate, 'lowpass', lpCut + 600, 0.65)
  }

  const fadeStart = Math.floor(len * 0.72)
  for (let i = fadeStart; i < len; i++) {
    const t = (i - fadeStart) / (len - fadeStart)
    ir[i] *= 1 - t
  }

  let energy = 0
  for (let i = 0; i < len; i++) {
    energy += ir[i] * ir[i]
  }
  const rmsScale = 1 / Math.max(0.001, Math.sqrt(energy))
  for (let i = 0; i < len; i++) {
    ir[i] *= rmsScale * 0.76
  }

  return ir
}

function createStereoRoomIR(
  ctx: AudioContext,
  durationSec = 0.46,
): AudioBuffer {
  const sr = ctx.sampleRate
  const len = Math.floor(sr * durationSec)
  const ir = ctx.createBuffer(2, len, sr)

  for (let ch = 0; ch < 2; ch++) {
    const rand = mulberry32(ch === 0 ? 1337 : 9001)
    const data = ir.getChannelData(ch)
    let lp = 0
    for (let i = 0; i < len; i++) {
      const t = i / len
      const env = Math.pow(1 - t, 2.9)
      const white = rand() * 2 - 1
      lp = lp * 0.76 + white * 0.24
      data[i] = lp * env * 0.34
    }
    const preDelay = Math.floor(sr * (ch === 0 ? 0.009 : 0.014))
    for (let i = 0; i < Math.min(preDelay, len); i++) {
      data[i] = 0
    }
  }
  return ir
}

// ---------- Persistent Studio Amp Rig & Voice Manager ----------

type ToneRig = {
  input: GainNode
}

type ActiveVoice = {
  gain: GainNode
  stopAt: number
  stringIdx?: number
  stop: (fadeOutSec: number, atTime: number) => void
}

class GuitarAudioEngine {
  private ctx: AudioContext | null = null
  private masterBus: GainNode | null = null
  private rigs = new Map<GuitarToneId, ToneRig>()
  private stringBufferCache = new Map<string, AudioBuffer>()
  private noiseBuffer: AudioBuffer | null = null
  private activeVoices: ActiveVoice[] = []

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext
      if (!AudioCtx) return null
      this.ctx = new AudioCtx()
      this.initMasterBus(this.ctx)
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume()
    }
    return this.ctx
  }

  private initMasterBus(ctx: AudioContext): void {
    const masterIn = ctx.createGain()
    masterIn.gain.value = 0.94

    // Warm dark stereo studio room ambience
    const roomConvolver = ctx.createConvolver()
    roomConvolver.buffer = createStereoRoomIR(ctx, 0.48)
    const roomWet = ctx.createGain()
    roomWet.gain.value = 0.24

    // Master studio bus glue compressor/limiter
    const compressor = ctx.createDynamicsCompressor()
    compressor.threshold.value = -9
    compressor.knee.value = 10
    compressor.ratio.value = 3.8
    compressor.attack.value = 0.005
    compressor.release.value = 0.14

    masterIn.connect(compressor)
    masterIn.connect(roomConvolver)
    roomConvolver.connect(roomWet)
    roomWet.connect(compressor)
    compressor.connect(ctx.destination)

    this.masterBus = masterIn

    const noiseLen = Math.floor(ctx.sampleRate * 0.05)
    const nb = ctx.createBuffer(1, noiseLen, ctx.sampleRate)
    const nd = nb.getChannelData(0)
    const rand = mulberry32(2026)
    for (let i = 0; i < noiseLen; i++) {
      nd[i] = rand() * 2 - 1
    }
    this.noiseBuffer = nb
  }

  private buildStereoCabinet(
    ctx: AudioContext,
    tone: GuitarToneId,
  ): ConvolverNode {
    const cab = ctx.createConvolver()
    const leftSamples = createCabinetIRSamples(tone, ctx.sampleRate, 'sm57')
    const rightSamples = createCabinetIRSamples(tone, ctx.sampleRate, 'r121')
    const cabBuf = ctx.createBuffer(2, leftSamples.length, ctx.sampleRate)
    cabBuf.copyToChannel(leftSamples, 0)
    cabBuf.copyToChannel(rightSamples, 1)
    cab.buffer = cabBuf
    return cab
  }

  private getOrBuildRig(ctx: AudioContext, tone: GuitarToneId): ToneRig {
    const cached = this.rigs.get(tone)
    if (cached) return cached

    const input = ctx.createGain()
    let node: AudioNode = input

    if (tone === 'metal' || tone === 'lead') {
      const isLead = tone === 'lead'

      // Optical input sustain compressor (keeps high-gain bends & legato singing!)
      const sustainComp = ctx.createDynamicsCompressor()
      sustainComp.threshold.value = isLead ? -24 : -18
      sustainComp.knee.value = 10
      sustainComp.ratio.value = isLead ? 4.5 : 3.2
      sustainComp.attack.value = 0.008
      sustainComp.release.value = isLead ? 0.22 : 0.11

      // Tube Screamer tight boost (kills Drop-D mud + focuses midrange)
      const tsHp = ctx.createBiquadFilter()
      tsHp.type = 'highpass'
      tsHp.frequency.value = isLead ? 100 : 120
      tsHp.Q.value = 0.72

      const tsMid = ctx.createBiquadFilter()
      tsMid.type = 'peaking'
      tsMid.frequency.value = isLead ? 1050 : 820
      tsMid.Q.value = 1.0
      tsMid.gain.value = isLead ? 5.0 : 5.5

      // 3-Stage Cascaded Asymmetric Tube Preamp (thick & liquid, never buzzy!)
      const preGain1 = ctx.createGain()
      preGain1.gain.value = isLead ? 3.2 : 3.5

      const stage1 = ctx.createWaveShaper()
      stage1.curve = createTubeSaturationCurve(2.2, 0.14)
      stage1.oversample = '4x'

      const interHp1 = ctx.createBiquadFilter()
      interHp1.type = 'highpass'
      interHp1.frequency.value = 125
      const interLp1 = ctx.createBiquadFilter()
      interLp1.type = 'lowpass'
      interLp1.frequency.value = 4600

      const preGain2 = ctx.createGain()
      preGain2.gain.value = isLead ? 2.1 : 2.3

      const stage2 = ctx.createWaveShaper()
      stage2.curve = createTubeSaturationCurve(2.4, -0.11)
      stage2.oversample = '4x'

      const interLp2 = ctx.createBiquadFilter()
      interLp2.type = 'lowpass'
      interLp2.frequency.value = 4400

      const stage3 = ctx.createWaveShaper()
      stage3.curve = createTubeSaturationCurve(isLead ? 2.1 : 1.9, 0.09)
      stage3.oversample = '4x'

      // Modern 5150 / Mesa Mark Tone Stack
      const low = ctx.createBiquadFilter()
      low.type = 'lowshelf'
      low.frequency.value = 125
      low.gain.value = isLead ? 2.2 : 3.8

      const mid = ctx.createBiquadFilter()
      mid.type = 'peaking'
      mid.frequency.value = isLead ? 880 : 450
      mid.Q.value = 1.05
      mid.gain.value = isLead ? 2.8 : -2.8

      const presence = ctx.createBiquadFilter()
      presence.type = 'peaking'
      presence.frequency.value = isLead ? 2100 : 2350
      presence.Q.value = 1.0
      presence.gain.value = 2.6

      const outGain = ctx.createGain()
      outGain.gain.value = isLead ? 0.5 : 0.48

      node.connect(sustainComp)
      sustainComp.connect(tsHp)
      tsHp.connect(tsMid)
      tsMid.connect(preGain1)
      preGain1.connect(stage1)
      stage1.connect(interHp1)
      interHp1.connect(interLp1)
      interLp1.connect(preGain2)
      preGain2.connect(stage2)
      stage2.connect(interLp2)
      interLp2.connect(stage3)
      stage3.connect(low)
      low.connect(mid)
      mid.connect(presence)
      presence.connect(outGain)
      node = outGain
    } else if (tone === 'crunch') {
      // Classic British JCM800 / Plexi Rock Crunch
      const preHp = ctx.createBiquadFilter()
      preHp.type = 'highpass'
      preHp.frequency.value = 90

      const preMid = ctx.createBiquadFilter()
      preMid.type = 'peaking'
      preMid.frequency.value = 920
      preMid.Q.value = 0.9
      preMid.gain.value = 3.8

      const preGain = ctx.createGain()
      preGain.gain.value = 2.5

      const stage1 = ctx.createWaveShaper()
      stage1.curve = createTubeSaturationCurve(2.2, 0.13)
      stage1.oversample = '4x'

      const interLp = ctx.createBiquadFilter()
      interLp.type = 'lowpass'
      interLp.frequency.value = 4500

      const stage2 = ctx.createWaveShaper()
      stage2.curve = createTubeSaturationCurve(1.65, -0.09)
      stage2.oversample = '4x'

      const outGain = ctx.createGain()
      outGain.gain.value = 0.56

      node.connect(preHp)
      preHp.connect(preMid)
      preMid.connect(preGain)
      preGain.connect(stage1)
      stage1.connect(interLp)
      interLp.connect(stage2)
      stage2.connect(outGain)
      node = outGain
    } else if (tone === 'funk') {
      // Spanky Strat Pos-4 Clean + Snappy Optical Compressor
      const comp = ctx.createDynamicsCompressor()
      comp.threshold.value = -22
      comp.knee.value = 8
      comp.ratio.value = 5.5
      comp.attack.value = 0.005
      comp.release.value = 0.085

      const quack = ctx.createBiquadFilter()
      quack.type = 'peaking'
      quack.frequency.value = 1800
      quack.Q.value = 1.35
      quack.gain.value = 3.5

      const sparkle = ctx.createBiquadFilter()
      sparkle.type = 'highshelf'
      sparkle.frequency.value = 3300
      sparkle.gain.value = 3.2

      const warmth = ctx.createWaveShaper()
      warmth.curve = createTubeSaturationCurve(1.15, 0.05)
      warmth.oversample = '2x'

      const outGain = ctx.createGain()
      outGain.gain.value = 0.74

      node.connect(comp)
      comp.connect(quack)
      quack.connect(sparkle)
      sparkle.connect(warmth)
      warmth.connect(outGain)
      node = outGain
    } else if (tone === 'acoustic') {
      // Warm Nylon / Fingerstyle Acoustic Preamp (clean headroom, spruce body warmth)
      const gentleComp = ctx.createDynamicsCompressor()
      gentleComp.threshold.value = -16
      gentleComp.knee.value = 12
      gentleComp.ratio.value = 2.2
      gentleComp.attack.value = 0.012
      gentleComp.release.value = 0.18

      const bodyWarmth = ctx.createBiquadFilter()
      bodyWarmth.type = 'lowshelf'
      bodyWarmth.frequency.value = 135
      bodyWarmth.gain.value = 2.4

      const stringAir = ctx.createBiquadFilter()
      stringAir.type = 'peaking'
      stringAir.frequency.value = 3150
      stringAir.Q.value = 1.0
      stringAir.gain.value = 1.8

      const outGain = ctx.createGain()
      outGain.gain.value = 0.88

      node.connect(gentleComp)
      gentleComp.connect(bodyWarmth)
      bodyWarmth.connect(stringAir)
      stringAir.connect(outGain)
      node = outGain
    } else {
      // Warm Jazz Hollowbody Clean
      const warmth = ctx.createWaveShaper()
      warmth.curve = createTubeSaturationCurve(1.08, 0.06)
      warmth.oversample = '2x'

      const body = ctx.createBiquadFilter()
      body.type = 'peaking'
      body.frequency.value = 215
      body.Q.value = 0.9
      body.gain.value = 3.2

      const smooth = ctx.createBiquadFilter()
      smooth.type = 'lowpass'
      smooth.frequency.value = 2500
      smooth.Q.value = 0.7

      const outGain = ctx.createGain()
      outGain.gain.value = 0.8

      node.connect(warmth)
      warmth.connect(body)
      body.connect(smooth)
      smooth.connect(outGain)
      node = outGain
    }

    // True Stereo Dual-Mic Cabinet IR (SM57 Left + R121 Right)
    const cab = this.buildStereoCabinet(ctx, tone)
    node.connect(cab)

    const dest = this.masterBus ?? ctx.destination
    cab.connect(dest)

    // Lush damped stereo lead delay on Lead & Crunch tones
    if (tone === 'lead' || tone === 'crunch') {
      const delayL = ctx.createDelay(0.6)
      const delayR = ctx.createDelay(0.6)
      delayL.delayTime.value = tone === 'lead' ? 0.23 : 0.21
      delayR.delayTime.value = tone === 'lead' ? 0.31 : 0.27

      const delayFilter = ctx.createBiquadFilter()
      delayFilter.type = 'lowpass'
      delayFilter.frequency.value = 2200

      const fbL = ctx.createGain()
      const fbR = ctx.createGain()
      fbL.gain.value = tone === 'lead' ? 0.26 : 0.14
      fbR.gain.value = tone === 'lead' ? 0.24 : 0.12

      const merger = ctx.createChannelMerger(2)
      const delayWet = ctx.createGain()
      delayWet.gain.value = tone === 'lead' ? 0.2 : 0.09

      cab.connect(delayFilter)
      delayFilter.connect(delayL)
      delayFilter.connect(delayR)
      delayL.connect(fbL)
      fbL.connect(delayL)
      delayR.connect(fbR)
      fbR.connect(delayR)
      delayL.connect(merger, 0, 0)
      delayR.connect(merger, 0, 1)
      merger.connect(delayWet)
      delayWet.connect(dest)
    }

    const rig: ToneRig = { input }
    this.rigs.set(tone, rig)
    return rig
  }

  private getStringBuffer(
    ctx: AudioContext,
    midi: number,
    profile: StringVoiceProfile,
  ): AudioBuffer {
    const key = `${midi}:${profile}`
    const cached = this.stringBufferCache.get(key)
    if (cached) return cached

    if (this.stringBufferCache.size >= 260) {
      const oldestKey = this.stringBufferCache.keys().next().value
      if (oldestKey) this.stringBufferCache.delete(oldestKey)
    }

    const samples = synthesizeGuitarStringSamples(midi, ctx.sampleRate, profile)
    const audioBuf = ctx.createBuffer(1, samples.length, ctx.sampleRate)
    audioBuf.copyToChannel(samples, 0)
    this.stringBufferCache.set(key, audioBuf)
    return audioBuf
  }

  private chokePreviousVoices(
    now: number,
    tone: GuitarToneId,
    isLegato: boolean,
    stringIdx?: number,
    polyphonic = false,
  ): void {
    this.activeVoices = this.activeVoices.filter((v) => v.stopAt > now)

    if (polyphonic) {
      if (typeof stringIdx === 'number') {
        for (const v of this.activeVoices) {
          if (v.stringIdx === stringIdx) {
            v.stop(0.03, now)
          }
        }
        this.activeVoices = this.activeVoices.filter(
          (v) => v.stringIdx !== stringIdx,
        )
      }
      return
    }

    const highGain = tone === 'metal' || tone === 'lead' || tone === 'crunch'
    const fadeSec = isLegato ? 0.012 : highGain ? 0.02 : 0.045

    for (const v of this.activeVoices) {
      const sameString =
        typeof stringIdx === 'number' && v.stringIdx === stringIdx
      if (highGain || sameString || isLegato || this.activeVoices.length >= 2) {
        v.stop(fadeSec, now)
      }
    }

    if (highGain || isLegato) {
      this.activeVoices = []
    } else if (typeof stringIdx === 'number') {
      this.activeVoices = this.activeVoices.filter(
        (v) => v.stringIdx !== stringIdx,
      )
    }
  }

  stopAll(): void {
    const ctx = this.ctx
    if (!ctx) return
    const now = ctx.currentTime
    for (const v of this.activeVoices) {
      v.stop(0.028, now)
    }
    this.activeVoices = []
  }

  playNote({
    midi,
    durationSec,
    technique = 'pick',
    bendSemitones,
    tone = 'crunch',
    fromMidi,
    stringIdx,
    pickStroke,
    polyphonic = false,
  }: PlayNoteOptions): void {
    const ctx = this.ensureContext()
    if (!ctx) return

    const now = ctx.currentTime
    const clampedDur = Math.max(0.09, Math.min(2.5, durationSec))
    const isPalmMute = technique === 'palm_mute'
    const isLegato = technique === 'hammer' || technique === 'pull'
    const isSlide = technique === 'slide_up' || technique === 'slide_down'
    const isBend = technique === 'bend_half' || technique === 'bend_full'
    const isRelease = technique === 'release'
    const isVibrato = technique === 'vibrato'
    const isSweep = pickStroke === 'sweep_down' || pickStroke === 'sweep_up'

    this.chokePreviousVoices(now, tone, isLegato, stringIdx, polyphonic)

    const profile: StringVoiceProfile = isPalmMute
      ? tone === 'metal' || tone === 'lead'
        ? 'pm_bridge'
        : 'pm_crunch'
      : tone === 'metal'
        ? 'bridge'
        : tone === 'lead'
          ? 'lead'
          : tone === 'acoustic'
            ? 'acoustic'
            : tone === 'jazz'
              ? 'neck'
              : tone === 'funk'
                ? 'funk'
                : 'crunch'

    const rig = this.getOrBuildRig(ctx, tone)
    const stringBuf = this.getStringBuffer(ctx, midi, profile)

    const src = ctx.createBufferSource()
    src.buffer = stringBuf

    // Authentic string-pluck sharpness (picked strings deflect ~12-18 cents sharp; fingertip pluck is gentler)
    if (!isLegato && !isSlide && !isRelease) {
      const pluckCents = isPalmMute
        ? 20
        : tone === 'acoustic'
          ? 4
          : isSweep
            ? 6
            : 12
      src.detune.setValueAtTime(pluckCents, now)
      src.detune.linearRampToValueAtTime(0, now + 0.022)
    }

    // Real-time pitch articulations via playbackRate
    if (isSlide && typeof fromMidi === 'number' && fromMidi !== midi) {
      const startRatio = Math.pow(2, (fromMidi - midi) / 12)
      const slideTime = Math.min(0.09, clampedDur * 0.4)
      src.playbackRate.setValueAtTime(startRatio, now)
      src.playbackRate.exponentialRampToValueAtTime(1.0, now + slideTime)
    } else if (isBend) {
      const semis = bendSemitones ?? (technique === 'bend_full' ? 2 : 1)
      const targetRatio = Math.pow(2, semis / 12)
      const bendStart = now + Math.min(0.035, clampedDur * 0.12)
      const bendEnd = now + Math.min(0.22, clampedDur * 0.52)
      src.playbackRate.setValueAtTime(1.0, now)
      src.playbackRate.setValueAtTime(1.0, bendStart)
      src.playbackRate.exponentialRampToValueAtTime(targetRatio, bendEnd)
    } else if (isRelease) {
      const semis = bendSemitones ?? 2
      const startRatio = Math.pow(2, semis / 12)
      const relEnd = now + Math.min(0.22, clampedDur * 0.62)
      src.playbackRate.setValueAtTime(startRatio, now)
      src.playbackRate.exponentialRampToValueAtTime(1.0, relEnd)
    }

    // Expressive guitarist vibrato LFO
    let lfo: OscillatorNode | null = null
    if (isVibrato || isBend) {
      lfo = ctx.createOscillator()
      const lfoGain = ctx.createGain()
      lfo.frequency.setValueAtTime(5.3, now)
      lfoGain.gain.setValueAtTime(0, now)
      const vibDelay = isBend ? Math.min(0.24, clampedDur * 0.55) : 0.07
      lfoGain.gain.setValueAtTime(0, now + vibDelay)
      lfoGain.gain.linearRampToValueAtTime(
        isVibrato ? 25 : 18,
        now + vibDelay + 0.085,
      )
      lfo.connect(lfoGain)
      lfoGain.connect(src.detune)
      lfo.start(now)
    }

    const voiceGain = ctx.createGain()
    const baseGain = isPalmMute
      ? 1.18
      : isLegato
        ? 0.9
        : pickStroke === 'down'
          ? 1.04
          : isSweep
            ? 0.94
            : 0.98
    const attackSec = isLegato ? 0.008 : tone === 'acoustic' ? 0.004 : 0.002
    const holdDur = isPalmMute ? Math.min(0.125, clampedDur * 0.72) : clampedDur
    const releaseSec = isPalmMute ? 0.042 : tone === 'acoustic' ? 0.18 : 0.1
    const stopAt = now + holdDur + releaseSec + 0.02

    voiceGain.gain.setValueAtTime(0.0001, now)
    voiceGain.gain.linearRampToValueAtTime(baseGain, now + attackSec)
    voiceGain.gain.setValueAtTime(baseGain, now + holdDur)
    voiceGain.gain.exponentialRampToValueAtTime(
      0.0001,
      now + holdDur + releaseSec,
    )

    src.connect(voiceGain)
    voiceGain.connect(rig.input)

    // Skip the 18ms pick-scrape transient cleanly on hammer-ons & pull-offs!
    const bufferOffset = isLegato ? 0.026 : 0
    src.start(now, bufferOffset)
    src.stop(stopAt)
    if (lfo) lfo.stop(stopAt)

    // Palm-mute low-end bridge chug thump & subtle pick-click transient
    if (this.noiseBuffer) {
      if (isPalmMute) {
        const thumpOsc = ctx.createOscillator()
        const thumpGain = ctx.createGain()
        thumpOsc.type = 'sine'
        thumpOsc.frequency.setValueAtTime(140, now)
        thumpOsc.frequency.exponentialRampToValueAtTime(64, now + 0.05)
        thumpGain.gain.setValueAtTime(0.0001, now)
        thumpGain.gain.linearRampToValueAtTime(0.58, now + 0.0025)
        thumpGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.055)
        thumpOsc.connect(thumpGain)
        thumpGain.connect(rig.input)
        thumpOsc.start(now)
        thumpOsc.stop(now + 0.06)
      }

      if (!isLegato || technique === 'hammer') {
        const pickSrc = ctx.createBufferSource()
        pickSrc.buffer = this.noiseBuffer

        const pickFilter = ctx.createBiquadFilter()
        pickFilter.type = 'bandpass'
        pickFilter.frequency.value = isLegato
          ? 880
          : tone === 'acoustic'
            ? 1250
            : tone === 'jazz'
              ? 1400
              : isPalmMute
                ? 1750
                : 2850
        pickFilter.Q.value = isLegato ? 2.4 : 1.5

        const pickGain = ctx.createGain()
        const pickAmp = isLegato
          ? 0.06
          : tone === 'acoustic'
            ? 0.04
            : isSweep
              ? 0.09
              : isPalmMute
                ? 0.24
                : tone === 'jazz'
                  ? 0.08
                  : 0.16
        const pickDur = isLegato ? 0.005 : isPalmMute ? 0.011 : 0.008

        pickGain.gain.setValueAtTime(pickAmp, now)
        pickGain.gain.exponentialRampToValueAtTime(0.0001, now + pickDur)

        pickSrc.connect(pickFilter)
        pickFilter.connect(pickGain)
        pickGain.connect(rig.input)
        pickSrc.start(now)
        pickSrc.stop(now + pickDur + 0.005)
      }
    }

    let stopped = false
    const voice: ActiveVoice = {
      gain: voiceGain,
      stopAt,
      stringIdx,
      stop: (fadeOutSec: number, atTime: number) => {
        if (stopped) return
        stopped = true
        try {
          voiceGain.gain.cancelScheduledValues(atTime)
          const currVal = Math.max(0.0001, voiceGain.gain.value)
          voiceGain.gain.setValueAtTime(currVal, atTime)
          voiceGain.gain.exponentialRampToValueAtTime(
            0.0001,
            atTime + fadeOutSec,
          )
          src.stop(atTime + fadeOutSec + 0.01)
          if (lfo) lfo.stop(atTime + fadeOutSec + 0.01)
        } catch {
          // Node may already have stopped cleanly
        }
      },
    }
    this.activeVoices.push(voice)
  }

  /** Studio wooden drumstick / rimshot metronome click. */
  playClick(accent = false): void {
    const ctx = this.ensureContext()
    if (!ctx) return

    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    const bp = ctx.createBiquadFilter()
    const gain = ctx.createGain()

    osc.type = 'sine'
    const startFreq = accent ? 1480 : 980
    osc.frequency.setValueAtTime(startFreq, now)
    osc.frequency.exponentialRampToValueAtTime(startFreq * 0.72, now + 0.022)

    bp.type = 'bandpass'
    bp.frequency.value = accent ? 1600 : 1100
    bp.Q.value = 3.0

    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.linearRampToValueAtTime(accent ? 0.16 : 0.1, now + 0.0015)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.028)

    osc.connect(bp)
    bp.connect(gain)
    gain.connect(ctx.destination)
    osc.start(now)
    osc.stop(now + 0.032)

    if (this.noiseBuffer) {
      const snap = ctx.createBufferSource()
      snap.buffer = this.noiseBuffer
      const hp = ctx.createBiquadFilter()
      hp.type = 'bandpass'
      hp.frequency.value = accent ? 3400 : 2500
      hp.Q.value = 2.0
      const sg = ctx.createGain()
      sg.gain.setValueAtTime(accent ? 0.12 : 0.07, now)
      sg.gain.exponentialRampToValueAtTime(0.0001, now + 0.008)
      snap.connect(hp)
      hp.connect(sg)
      sg.connect(ctx.destination)
      snap.start(now)
      snap.stop(now + 0.01)
    }
  }
}

export const guitarAudio = new GuitarAudioEngine()
