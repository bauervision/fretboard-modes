// src/utils/audio.ts
//
// Physical-modeled Electric Guitar + Tube Amp + Cabinet IR Web Audio Engine.
// Zero external assets or CDN fetches — synthesizes Karplus-Strong steel-string
// waveforms, pickup comb filtering, multi-stage asymmetric tube saturation,
// realistic 4x12 / 2x12 / 1x12 speaker cabinet impulse responses, stereo room
// ambience, and smart monophonic voice choking for fast legato & sweep runs.

import type { GuitarTechnique, PickStroke } from './exercises'
import type { GenreId } from './genres'

export type GuitarToneId = 'metal' | 'crunch' | 'jazz' | 'funk'

export type GuitarToneDef = {
  id: GuitarToneId
  label: string
}

export const GUITAR_TONES: readonly GuitarToneDef[] = [
  { id: 'metal', label: 'Metal' },
  { id: 'crunch', label: 'Crunch' },
  { id: 'jazz', label: 'Jazz' },
  { id: 'funk', label: 'Funk' },
] as const

export function getDefaultToneForGenre(genre?: GenreId): GuitarToneId {
  switch (genre) {
    case 'metalcore':
    case 'nu_metal':
      return 'metal'
    case 'jazz':
      return 'jazz'
    case 'funk':
      return 'funk'
    case 'classic_rock':
    case 'rock_80s':
    case 'grunge_alt':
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
}

// ---------- Pure DSP Primitives (also exported for unit testing) ----------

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
    // lowshelf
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
  'bridge' | 'crunch' | 'neck' | 'funk' | 'pm_bridge' | 'pm_crunch'

/**
 * Synthesizes a physically modeled plucked steel guitar string waveform using
 * extended Karplus-Strong synthesis with 1st-order allpass fractional-delay
 * tuning, magnetic pickup comb filtering, and frequency-calibrated string damping.
 */
export function synthesizeKarplusStringSamples(
  midi: number,
  sampleRate: number,
  profile: StringVoiceProfile,
  durationSec = 1.65,
): Float32Array<ArrayBuffer> {
  const freq = midiToFrequency(midi)
  const isPalmMute = profile === 'pm_bridge' || profile === 'pm_crunch'
  const totalSamples = Math.max(
    Math.floor(sampleRate * (isPalmMute ? 0.45 : durationSec)),
    1024,
  )
  const buf = new ArrayBuffer(totalSamples * Float32Array.BYTES_PER_ELEMENT)
  const out = new Float32Array(buf)

  // Reserve 0.5 samples for the 1-pole loop lowpass phase delay + fractional allpass
  const exactPeriod = sampleRate / freq
  const delayLen = Math.max(4, Math.floor(exactPeriod - 0.5))
  const frac = Math.max(0.02, Math.min(0.98, exactPeriod - 0.5 - delayLen))
  const apCoeff = (1 - frac) / (1 + frac)

  // Pickup position along string length (comb-filter harmonic signature)
  const pickupPos =
    profile === 'neck'
      ? 0.27
      : profile === 'funk'
        ? 0.19
        : profile === 'crunch' || profile === 'pm_crunch'
          ? 0.16
          : 0.125 // Bridge humbucker bite

  // Brightness & damping characteristics per voice profile
  const exciteSmooth =
    profile === 'neck'
      ? 0.62
      : isPalmMute
        ? 0.58
        : profile === 'funk'
          ? 0.24
          : 0.32
  const loopDamp = isPalmMute
    ? 0.72
    : profile === 'neck'
      ? 0.52
      : profile === 'funk'
        ? 0.22
        : profile === 'crunch'
          ? 0.34
          : 0.28

  // Calibrate per-cycle decay so low D2 and high e20 sustain naturally
  const targetT60 = isPalmMute
    ? 0.17
    : profile === 'neck'
      ? 1.85
      : profile === 'funk'
        ? 1.4
        : 2.25
  const cyclesPerT60 = Math.max(8, freq * targetT60)
  const loopGain = Math.min(0.9985, Math.pow(0.001, 1 / cyclesPerT60))

  // Build deterministic pick-pluck excitation burst
  const rand = mulberry32(midi * 7919 + profile.length * 1013 + 42)
  const raw = new Float32Array(delayLen)
  let lpPrev = 0
  for (let i = 0; i < delayLen; i++) {
    const white = rand() * 2 - 1
    // Blend smoothed noise with a subtle triangular string displacement
    const phase = i / delayLen
    const tri = phase < 0.5 ? phase * 4 - 1 : 3 - phase * 4
    const mixed = white * 0.84 + tri * 0.28
    lpPrev = (1 - exciteSmooth) * mixed + exciteSmooth * lpPrev
    raw[i] = lpPrev
  }

  // Apply magnetic pickup comb filter & DC removal
  const ring = new Float32Array(delayLen)
  const combOffset = Math.max(1, Math.round(delayLen * pickupPos))
  let mean = 0
  for (let i = 0; i < delayLen; i++) {
    const delayed = raw[(i - combOffset + delayLen) % delayLen]
    const v = raw[i] - 0.78 * delayed
    ring[i] = v
    mean += v
  }
  mean /= delayLen
  for (let i = 0; i < delayLen; i++) {
    ring[i] -= mean
  }

  // Run waveguide delay loop with 1-pole damping + allpass fractional tuning
  let idx = 0
  let prevLp = ring[delayLen - 1]
  let apInPrev = 0
  let apOutPrev = 0

  for (let n = 0; n < totalSamples; n++) {
    const curr = ring[idx]
    out[n] = curr

    // 1-pole string stiffness/bridge lowpass damping
    const damped = ((1 - loopDamp) * curr + loopDamp * prevLp) * loopGain
    prevLp = damped

    // 1st-order allpass fractional delay for razor-sharp pitch across all frets
    const apOut = apCoeff * (damped - apOutPrev) + apInPrev
    apInPrev = damped
    apOutPrev = apOut

    ring[idx] = apOut
    idx++
    if (idx >= delayLen) idx = 0
  }

  // Soft 1.8ms onset de-click & tail fade BEFORE peak normalization so the
  // sustained string body always reaches full calibrated pickup level.
  const attackSamples = Math.min(Math.floor(sampleRate * 0.0018), totalSamples)
  for (let i = 0; i < attackSamples; i++) {
    out[i] *= i / attackSamples
  }
  const tailFade = Math.min(Math.floor(sampleRate * 0.03), totalSamples)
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
 * Synthesizes a realistic guitar speaker cabinet impulse response (4x12 V30,
 * 4x12 Greenback, 1x12 Jazz combo, or 2x12 Funk Twin) with cabinet thump,
 * speaker cone midrange bark, mic early reflections, and steep speaker rolloff
 * above ~4.5kHz to eliminate digital synth fizz.
 */
export function createCabinetIRSamples(
  tone: GuitarToneId,
  sampleRate: number,
): Float32Array<ArrayBuffer> {
  const len = Math.max(1024, Math.floor(sampleRate * 0.045))
  const buf = new ArrayBuffer(len * Float32Array.BYTES_PER_ELEMENT)
  const ir = new Float32Array(buf)

  // Direct speaker cone impulse + subtle dual-mic & wooden cabinet reflections
  ir[0] = 1.0
  const taps: ReadonlyArray<readonly [number, number]> =
    tone === 'metal'
      ? [
          [0.00075, -0.22],
          [0.0019, 0.16],
          [0.0041, -0.09],
          [0.0074, 0.05],
        ]
      : tone === 'crunch'
        ? [
            [0.0009, -0.18],
            [0.0024, 0.18],
            [0.0052, -0.1],
            [0.009, 0.06],
          ]
        : [
            [0.0011, 0.16],
            [0.0029, -0.11],
            [0.0061, 0.07],
          ]

  for (const [sec, amp] of taps) {
    const pos = Math.min(len - 1, Math.floor(sec * sampleRate))
    ir[pos] += amp
  }

  if (tone === 'metal') {
    // 4x12 Closed-Back Celestion Vintage 30
    applyBiquadInPlace(ir, sampleRate, 'highpass', 88, 0.85)
    applyBiquadInPlace(ir, sampleRate, 'highpass', 78, 0.72)
    applyBiquadInPlace(ir, sampleRate, 'peaking', 112, 2.2, 5.5) // tight cab thump
    applyBiquadInPlace(ir, sampleRate, 'peaking', 360, 1.8, -5.0) // clear box mud
    applyBiquadInPlace(ir, sampleRate, 'peaking', 2150, 1.6, 5.5) // V30 bark
    applyBiquadInPlace(ir, sampleRate, 'peaking', 4150, 2.4, -7.5) // fizz notch
    applyBiquadInPlace(ir, sampleRate, 'lowpass', 4700, 0.82)
    applyBiquadInPlace(ir, sampleRate, 'lowpass', 5100, 0.7)
    applyBiquadInPlace(ir, sampleRate, 'lowpass', 5600, 0.65)
  } else if (tone === 'crunch') {
    // 4x12 Marshall Greenback
    applyBiquadInPlace(ir, sampleRate, 'highpass', 82, 0.8)
    applyBiquadInPlace(ir, sampleRate, 'peaking', 124, 1.9, 4.5)
    applyBiquadInPlace(ir, sampleRate, 'peaking', 420, 1.6, -3.0)
    applyBiquadInPlace(ir, sampleRate, 'peaking', 1650, 1.4, 4.5)
    applyBiquadInPlace(ir, sampleRate, 'peaking', 3900, 2.2, -5.5)
    applyBiquadInPlace(ir, sampleRate, 'lowpass', 4300, 0.78)
    applyBiquadInPlace(ir, sampleRate, 'lowpass', 4800, 0.7)
  } else if (tone === 'jazz') {
    // 1x12 Warm Open-Back Jazz Combo
    applyBiquadInPlace(ir, sampleRate, 'highpass', 72, 0.7)
    applyBiquadInPlace(ir, sampleRate, 'peaking', 165, 1.4, 3.8)
    applyBiquadInPlace(ir, sampleRate, 'peaking', 780, 1.2, 2.0)
    applyBiquadInPlace(ir, sampleRate, 'lowpass', 2900, 0.72)
    applyBiquadInPlace(ir, sampleRate, 'lowpass', 3600, 0.65)
  } else {
    // 2x12 Bright Fender Twin Clean
    applyBiquadInPlace(ir, sampleRate, 'highpass', 95, 0.8)
    applyBiquadInPlace(ir, sampleRate, 'peaking', 145, 1.5, 2.0)
    applyBiquadInPlace(ir, sampleRate, 'peaking', 480, 1.5, -3.0)
    applyBiquadInPlace(ir, sampleRate, 'peaking', 3100, 1.3, 4.5)
    applyBiquadInPlace(ir, sampleRate, 'lowpass', 5800, 0.75)
    applyBiquadInPlace(ir, sampleRate, 'lowpass', 6400, 0.65)
  }

  // Smooth exponential window near end + energy-normalized output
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
    ir[i] *= rmsScale * 0.75
  }

  return ir
}

function createStereoRoomIR(
  ctx: AudioContext,
  durationSec = 0.42,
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
      const env = Math.pow(1 - t, 2.8)
      const white = rand() * 2 - 1
      // Dark studio room damping so reverb adds space, never metallic hiss
      lp = lp * 0.72 + white * 0.28
      data[i] = lp * env * 0.35
    }
    // Slight stereo pre-delay offset
    const preDelay = Math.floor(sr * (ch === 0 ? 0.008 : 0.012))
    for (let i = 0; i < Math.min(preDelay, len); i++) {
      data[i] = 0
    }
  }
  return ir
}

// ---------- Persistent Amp Rig & Voice Manager ----------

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
    masterIn.gain.value = 0.92

    // Subtle stereo studio room ambience
    const roomConvolver = ctx.createConvolver()
    roomConvolver.buffer = createStereoRoomIR(ctx, 0.44)
    const roomWet = ctx.createGain()
    roomWet.gain.value = 0.22

    // Master studio limiter/compressor for punchy, consistent playback
    const compressor = ctx.createDynamicsCompressor()
    compressor.threshold.value = -10
    compressor.knee.value = 12
    compressor.ratio.value = 4
    compressor.attack.value = 0.004
    compressor.release.value = 0.12

    masterIn.connect(compressor)
    masterIn.connect(roomConvolver)
    roomConvolver.connect(roomWet)
    roomWet.connect(compressor)
    compressor.connect(ctx.destination)

    this.masterBus = masterIn

    // Short reusable noise burst buffer for pick clicks & studio metronome snap
    const noiseLen = Math.floor(ctx.sampleRate * 0.05)
    const nb = ctx.createBuffer(1, noiseLen, ctx.sampleRate)
    const nd = nb.getChannelData(0)
    const rand = mulberry32(2026)
    for (let i = 0; i < noiseLen; i++) {
      nd[i] = rand() * 2 - 1
    }
    this.noiseBuffer = nb
  }

  private getOrBuildRig(ctx: AudioContext, tone: GuitarToneId): ToneRig {
    const cached = this.rigs.get(tone)
    if (cached) return cached

    const input = ctx.createGain()
    let node: AudioNode = input

    if (tone === 'metal') {
      // Tube Screamer tight boost (kills Drop-D mud + pushes tight upper-mids)
      const tsHp = ctx.createBiquadFilter()
      tsHp.type = 'highpass'
      tsHp.frequency.value = 110
      tsHp.Q.value = 0.7

      const tsMid = ctx.createBiquadFilter()
      tsMid.type = 'peaking'
      tsMid.frequency.value = 820
      tsMid.Q.value = 1.1
      tsMid.gain.value = 5.5

      const preGain1 = ctx.createGain()
      preGain1.gain.value = 3.8

      // Preamp Tube Stage 1 (asymmetric triode)
      const stage1 = ctx.createWaveShaper()
      stage1.curve = createTubeSaturationCurve(3.4, 0.16)
      stage1.oversample = '4x'

      // Inter-stage coupling & fizz control
      const interHp = ctx.createBiquadFilter()
      interHp.type = 'highpass'
      interHp.frequency.value = 135
      const interLp = ctx.createBiquadFilter()
      interLp.type = 'lowpass'
      interLp.frequency.value = 5200

      // Preamp Tube Stage 2 (cascaded high-gain lead sustain)
      const preGain2 = ctx.createGain()
      preGain2.gain.value = 2.1
      const stage2 = ctx.createWaveShaper()
      stage2.curve = createTubeSaturationCurve(2.9, -0.12)
      stage2.oversample = '4x'

      // Modern 5150/Mesa Tone Stack
      const low = ctx.createBiquadFilter()
      low.type = 'lowshelf'
      low.frequency.value = 120
      low.gain.value = 3.5

      const mid = ctx.createBiquadFilter()
      mid.type = 'peaking'
      mid.frequency.value = 460
      mid.Q.value = 1.1
      mid.gain.value = -3.0

      const presence = ctx.createBiquadFilter()
      presence.type = 'peaking'
      presence.frequency.value = 2400
      presence.Q.value = 1.0
      presence.gain.value = 3.0

      const outGain = ctx.createGain()
      outGain.gain.value = 0.48

      node.connect(tsHp)
      tsHp.connect(tsMid)
      tsMid.connect(preGain1)
      preGain1.connect(stage1)
      stage1.connect(interHp)
      interHp.connect(interLp)
      interLp.connect(preGain2)
      preGain2.connect(stage2)
      stage2.connect(low)
      low.connect(mid)
      mid.connect(presence)
      presence.connect(outGain)
      node = outGain
    } else if (tone === 'crunch') {
      // Classic Marshall JCM800 / Plexi rock crunch
      const preHp = ctx.createBiquadFilter()
      preHp.type = 'highpass'
      preHp.frequency.value = 88

      const preMid = ctx.createBiquadFilter()
      preMid.type = 'peaking'
      preMid.frequency.value = 950
      preMid.Q.value = 0.9
      preMid.gain.value = 3.5

      const preGain = ctx.createGain()
      preGain.gain.value = 2.4

      const stage1 = ctx.createWaveShaper()
      stage1.curve = createTubeSaturationCurve(2.5, 0.14)
      stage1.oversample = '4x'

      const interLp = ctx.createBiquadFilter()
      interLp.type = 'lowpass'
      interLp.frequency.value = 4900

      const stage2 = ctx.createWaveShaper()
      stage2.curve = createTubeSaturationCurve(1.6, -0.08)
      stage2.oversample = '4x'

      const outGain = ctx.createGain()
      outGain.gain.value = 0.54

      node.connect(preHp)
      preHp.connect(preMid)
      preMid.connect(preGain)
      preGain.connect(stage1)
      stage1.connect(interLp)
      interLp.connect(stage2)
      stage2.connect(outGain)
      node = outGain
    } else if (tone === 'funk') {
      // Spanky Strat clean + snappy optical compressor
      const comp = ctx.createDynamicsCompressor()
      comp.threshold.value = -22
      comp.knee.value = 8
      comp.ratio.value = 5.5
      comp.attack.value = 0.006
      comp.release.value = 0.085

      const quack = ctx.createBiquadFilter()
      quack.type = 'peaking'
      quack.frequency.value = 1750
      quack.Q.value = 1.4
      quack.gain.value = 3.5

      const sparkle = ctx.createBiquadFilter()
      sparkle.type = 'highshelf'
      sparkle.frequency.value = 3200
      sparkle.gain.value = 3.5

      const warmth = ctx.createWaveShaper()
      warmth.curve = createTubeSaturationCurve(1.15, 0.05)
      warmth.oversample = '2x'

      const outGain = ctx.createGain()
      outGain.gain.value = 0.72

      node.connect(comp)
      comp.connect(quack)
      quack.connect(sparkle)
      sparkle.connect(warmth)
      warmth.connect(outGain)
      node = outGain
    } else {
      // Warm Jazz hollowbody clean
      const warmth = ctx.createWaveShaper()
      warmth.curve = createTubeSaturationCurve(1.05, 0.06)
      warmth.oversample = '2x'

      const body = ctx.createBiquadFilter()
      body.type = 'peaking'
      body.frequency.value = 210
      body.Q.value = 0.9
      body.gain.value = 3.0

      const smooth = ctx.createBiquadFilter()
      smooth.type = 'lowpass'
      smooth.frequency.value = 2600
      smooth.Q.value = 0.7

      const outGain = ctx.createGain()
      outGain.gain.value = 0.78

      node.connect(warmth)
      warmth.connect(body)
      body.connect(smooth)
      smooth.connect(outGain)
      node = outGain
    }

    // Speaker Cabinet IR Convolver (eliminates digital synth fizz!)
    const cab = ctx.createConvolver()
    const cabSamples = createCabinetIRSamples(tone, ctx.sampleRate)
    const cabBuf = ctx.createBuffer(1, cabSamples.length, ctx.sampleRate)
    cabBuf.copyToChannel(cabSamples, 0)
    cab.buffer = cabBuf

    node.connect(cab)
    cab.connect(this.masterBus ?? ctx.destination)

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

    // Evict oldest entries if cache grows large
    if (this.stringBufferCache.size >= 240) {
      const oldestKey = this.stringBufferCache.keys().next().value
      if (oldestKey) this.stringBufferCache.delete(oldestKey)
    }

    const samples = synthesizeKarplusStringSamples(
      midi,
      ctx.sampleRate,
      profile,
    )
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
  ): void {
    // Prune already-finished voices
    this.activeVoices = this.activeVoices.filter((v) => v.stopAt > now)

    const highGain = tone === 'metal' || tone === 'crunch'
    // Under high gain (or on the same string), choke cleanly to avoid ugly distorted mud
    const fadeSec = isLegato ? 0.014 : highGain ? 0.022 : 0.045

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
      v.stop(0.03, now)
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
  }: PlayNoteOptions): void {
    const ctx = this.ensureContext()
    if (!ctx) return

    const now = ctx.currentTime
    const clampedDur = Math.max(0.1, Math.min(2.4, durationSec))
    const isPalmMute = technique === 'palm_mute'
    const isLegato = technique === 'hammer' || technique === 'pull'
    const isSlide = technique === 'slide_up' || technique === 'slide_down'
    const isBend = technique === 'bend_half' || technique === 'bend_full'
    const isRelease = technique === 'release'
    const isVibrato = technique === 'vibrato'
    const isSweep = pickStroke === 'sweep_down' || pickStroke === 'sweep_up'

    this.chokePreviousVoices(now, tone, isLegato, stringIdx)

    const profile: StringVoiceProfile = isPalmMute
      ? tone === 'metal'
        ? 'pm_bridge'
        : 'pm_crunch'
      : tone === 'metal'
        ? 'bridge'
        : tone === 'jazz'
          ? 'neck'
          : tone === 'funk'
            ? 'funk'
            : 'crunch'

    const rig = this.getOrBuildRig(ctx, tone)
    const stringBuf = this.getStringBuffer(ctx, midi, profile)

    const src = ctx.createBufferSource()
    src.buffer = stringBuf

    // Subtle real-string pluck sharpness (picked strings start ~14 cents sharp!)
    if (!isLegato && !isSlide && !isRelease) {
      const pluckCents = isPalmMute ? 22 : isSweep ? 8 : 14
      src.detune.setValueAtTime(pluckCents, now)
      src.detune.linearRampToValueAtTime(0, now + 0.024)
    }

    // Real-time pitch articulations via playbackRate
    if (isSlide && typeof fromMidi === 'number' && fromMidi !== midi) {
      const startRatio = Math.pow(2, (fromMidi - midi) / 12)
      const slideTime = Math.min(0.095, clampedDur * 0.42)
      src.playbackRate.setValueAtTime(startRatio, now)
      src.playbackRate.exponentialRampToValueAtTime(1.0, now + slideTime)
    } else if (isBend) {
      const semis = bendSemitones ?? (technique === 'bend_full' ? 2 : 1)
      const targetRatio = Math.pow(2, semis / 12)
      const bendStart = now + Math.min(0.04, clampedDur * 0.14)
      const bendEnd = now + Math.min(0.24, clampedDur * 0.55)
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

    // Expressive guitarist vibrato LFO (kicks in after bend peak or onset)
    let lfo: OscillatorNode | null = null
    if (isVibrato || isBend) {
      lfo = ctx.createOscillator()
      const lfoGain = ctx.createGain()
      lfo.frequency.setValueAtTime(5.4, now)
      lfoGain.gain.setValueAtTime(0, now)
      const vibDelay = isBend ? Math.min(0.26, clampedDur * 0.58) : 0.075
      lfoGain.gain.setValueAtTime(0, now + vibDelay)
      lfoGain.gain.linearRampToValueAtTime(
        isVibrato ? 26 : 18,
        now + vibDelay + 0.09,
      )
      lfo.connect(lfoGain)
      lfoGain.connect(src.detune)
      lfo.start(now)
    }

    // Voice envelope: silky legato entry, tight palm-mute chug, or full pick sustain
    const voiceGain = ctx.createGain()
    const baseGain = isPalmMute
      ? 1.15
      : isLegato
        ? 0.86
        : pickStroke === 'down'
          ? 1.04
          : isSweep
            ? 0.94
            : 0.98
    const attackSec = isLegato ? 0.009 : 0.0025
    const holdDur = isPalmMute ? Math.min(0.13, clampedDur * 0.75) : clampedDur
    const releaseSec = isPalmMute ? 0.045 : 0.095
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

    // Skip initial pick transient for hammer-ons & pull-offs so legato flows smoothly!
    const bufferOffset = isLegato ? 0.024 : 0
    src.start(now, bufferOffset)
    src.stop(stopAt)
    if (lfo) lfo.stop(stopAt)

    // Realistic pick-attack click or palm-mute bridge thump transient
    if (this.noiseBuffer) {
      if (isPalmMute) {
        // Low-end bridge palm chug thump into the preamp!
        const thumpOsc = ctx.createOscillator()
        const thumpGain = ctx.createGain()
        thumpOsc.type = 'sine'
        thumpOsc.frequency.setValueAtTime(145, now)
        thumpOsc.frequency.exponentialRampToValueAtTime(68, now + 0.055)
        thumpGain.gain.setValueAtTime(0.0001, now)
        thumpGain.gain.linearRampToValueAtTime(0.55, now + 0.003)
        thumpGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.06)
        thumpOsc.connect(thumpGain)
        thumpGain.connect(rig.input)
        thumpOsc.start(now)
        thumpOsc.stop(now + 0.065)
      }

      if (!isLegato || technique === 'hammer') {
        const pickSrc = ctx.createBufferSource()
        pickSrc.buffer = this.noiseBuffer

        const pickFilter = ctx.createBiquadFilter()
        pickFilter.type = 'bandpass'
        pickFilter.frequency.value = isLegato
          ? 950 // subtle fretboard fingertip tap on hammer-on
          : tone === 'jazz'
            ? 1500
            : isPalmMute
              ? 1900
              : 3100
        pickFilter.Q.value = isLegato ? 2.5 : 1.6

        const pickGain = ctx.createGain()
        const pickAmp = isLegato
          ? 0.08
          : isSweep
            ? 0.12
            : isPalmMute
              ? 0.28
              : tone === 'jazz'
                ? 0.1
                : 0.22
        const pickDur = isLegato ? 0.006 : isPalmMute ? 0.012 : 0.009

        pickGain.gain.setValueAtTime(pickAmp, now)
        pickGain.gain.exponentialRampToValueAtTime(0.0001, now + pickDur)

        pickSrc.connect(pickFilter)
        pickFilter.connect(pickGain)
        pickGain.connect(rig.input)
        pickSrc.start(now)
        pickSrc.stop(now + pickDur + 0.005)
      }
    }

    // Register voice for clean choking on next note or pause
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

  /**
   * Studio wooden drumstick / rimshot metronome click (no synth beep!).
   */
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
