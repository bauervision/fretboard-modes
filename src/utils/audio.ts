// src/utils/audio.ts

import type { GuitarTechnique } from './exercises'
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
}

function createDistortionCurve(amount: number): Float32Array<ArrayBuffer> {
  const samples = 256
  const buffer = new ArrayBuffer(samples * Float32Array.BYTES_PER_ELEMENT)
  const curve = new Float32Array(buffer)
  const deg = Math.PI / 180
  for (let i = 0; i < samples; i++) {
    const x = (i * 2) / samples - 1
    curve[i] = ((3 + amount) * x * 20 * deg) / (Math.PI + amount * Math.abs(x))
  }
  return curve
}

class GuitarAudioEngine {
  private ctx: AudioContext | null = null
  private distortionCache = new Map<number, Float32Array<ArrayBuffer>>()

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext
      if (!AudioCtx) return null
      this.ctx = new AudioCtx()
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume()
    }
    return this.ctx
  }

  private getCurve(drive: number): Float32Array<ArrayBuffer> {
    let curve = this.distortionCache.get(drive)
    if (!curve) {
      curve = createDistortionCurve(drive)
      this.distortionCache.set(drive, curve)
    }
    return curve
  }

  playNote({
    midi,
    durationSec,
    technique = 'pick',
    bendSemitones,
    tone = 'crunch',
    fromMidi,
  }: PlayNoteOptions): void {
    const ctx = this.ensureContext()
    if (!ctx) return

    const now = ctx.currentTime
    const clampedDur = Math.max(0.12, Math.min(2.6, durationSec))
    const isPalmMute = technique === 'palm_mute'
    const isLegato = technique === 'hammer' || technique === 'pull'
    const isSlide = technique === 'slide_up' || technique === 'slide_down'
    const isBend = technique === 'bend_half' || technique === 'bend_full'
    const isRelease = technique === 'release'
    const isVibrato = technique === 'vibrato'

    const baseFreq = midiToFrequency(midi)

    // Primary oscillator + subtle harmonic layer for plucked string realism
    const osc1 = ctx.createOscillator()
    const osc2 = ctx.createOscillator()

    if (tone === 'jazz') {
      osc1.type = 'triangle'
      osc2.type = 'sine'
    } else if (tone === 'funk') {
      osc1.type = 'sawtooth'
      osc2.type = 'triangle'
    } else {
      osc1.type = 'sawtooth'
      osc2.type = 'square'
    }

    osc1.frequency.setValueAtTime(baseFreq, now)
    osc2.frequency.setValueAtTime(baseFreq * 2, now)
    osc2.detune.setValueAtTime(tone === 'metal' ? 6 : 3, now)

    // Pitch articulations: slides, bends, releases, vibrato
    if (isSlide && typeof fromMidi === 'number' && fromMidi !== midi) {
      const startFreq = midiToFrequency(fromMidi)
      const slideTime = Math.min(0.1, clampedDur * 0.35)
      osc1.frequency.setValueAtTime(startFreq, now)
      osc1.frequency.exponentialRampToValueAtTime(baseFreq, now + slideTime)
      osc2.frequency.setValueAtTime(startFreq * 2, now)
      osc2.frequency.exponentialRampToValueAtTime(baseFreq * 2, now + slideTime)
    } else if (isBend) {
      const semis = bendSemitones ?? (technique === 'bend_full' ? 2 : 1)
      const targetFreq = midiToFrequency(midi + semis)
      const bendStart = now + Math.min(0.05, clampedDur * 0.15)
      const bendEnd = now + Math.min(0.28, clampedDur * 0.6)
      osc1.frequency.setValueAtTime(baseFreq, bendStart)
      osc1.frequency.exponentialRampToValueAtTime(targetFreq, bendEnd)
      osc2.frequency.setValueAtTime(baseFreq * 2, bendStart)
      osc2.frequency.exponentialRampToValueAtTime(targetFreq * 2, bendEnd)
    } else if (isRelease) {
      const semis = bendSemitones ?? 2
      const startFreq = midiToFrequency(midi + semis)
      const relEnd = now + Math.min(0.24, clampedDur * 0.65)
      osc1.frequency.setValueAtTime(startFreq, now)
      osc1.frequency.exponentialRampToValueAtTime(baseFreq, relEnd)
      osc2.frequency.setValueAtTime(startFreq * 2, now)
      osc2.frequency.exponentialRampToValueAtTime(baseFreq * 2, relEnd)
    }

    // Vibrato LFO
    let lfo: OscillatorNode | null = null
    if (isVibrato || isBend) {
      lfo = ctx.createOscillator()
      const lfoGain = ctx.createGain()
      lfo.frequency.setValueAtTime(5.6, now)
      lfoGain.gain.setValueAtTime(0, now)
      const vibDelay = isBend ? Math.min(0.3, clampedDur * 0.62) : 0.08
      lfoGain.gain.linearRampToValueAtTime(
        isVibrato ? 24 : 16,
        now + vibDelay + 0.08,
      )
      lfo.connect(lfoGain)
      lfoGain.connect(osc1.detune)
      lfoGain.connect(osc2.detune)
      lfo.start(now)
    }

    // Mix oscillators
    const mix = ctx.createGain()
    const osc1Gain = ctx.createGain()
    const osc2Gain = ctx.createGain()
    osc1Gain.gain.value = 0.78
    osc2Gain.gain.value = tone === 'jazz' ? 0.12 : tone === 'funk' ? 0.28 : 0.24
    osc1.connect(osc1Gain)
    osc2.connect(osc2Gain)
    osc1Gain.connect(mix)
    osc2Gain.connect(mix)

    // Amp / cabinet shaping
    let tailNode: AudioNode = mix

    if (tone === 'metal' || tone === 'crunch') {
      const shaper = ctx.createWaveShaper()
      shaper.curve = this.getCurve(tone === 'metal' ? 85 : 28)
      shaper.oversample = '2x'
      tailNode.connect(shaper)
      tailNode = shaper
    }

    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    const brightCutoff = isPalmMute
      ? 680
      : tone === 'jazz'
        ? 1450
        : tone === 'funk'
          ? 3400
          : tone === 'metal'
            ? 2700
            : 2300
    const sustainCutoff = isPalmMute
      ? 360
      : tone === 'jazz'
        ? 950
        : tone === 'funk'
          ? 1800
          : 1500
    filter.frequency.setValueAtTime(brightCutoff, now)
    filter.frequency.exponentialRampToValueAtTime(
      sustainCutoff,
      now + Math.min(0.22, clampedDur),
    )
    filter.Q.value = tone === 'metal' ? 1.8 : 1.1
    tailNode.connect(filter)

    // Amplitude envelope
    const amp = ctx.createGain()
    const peakGain = isPalmMute
      ? 0.22
      : tone === 'metal'
        ? 0.17
        : tone === 'crunch'
          ? 0.2
          : 0.24
    const attack = isLegato ? 0.018 : 0.006
    const effectiveDur = isPalmMute
      ? Math.min(0.14, clampedDur * 0.7)
      : clampedDur

    amp.gain.setValueAtTime(0.0001, now)
    amp.gain.linearRampToValueAtTime(peakGain, now + attack)
    amp.gain.exponentialRampToValueAtTime(
      peakGain * (isPalmMute ? 0.15 : 0.55),
      now + Math.min(0.12, effectiveDur * 0.55),
    )
    amp.gain.exponentialRampToValueAtTime(0.0001, now + effectiveDur + 0.06)

    filter.connect(amp)
    amp.connect(ctx.destination)

    const stopAt = now + effectiveDur + 0.08
    osc1.start(now)
    osc2.start(now)
    osc1.stop(stopAt)
    osc2.stop(stopAt)
    if (lfo) lfo.stop(stopAt)
  }

  playClick(accent = false): void {
    const ctx = this.ensureContext()
    if (!ctx) return

    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()

    osc.type = 'triangle'
    osc.frequency.setValueAtTime(accent ? 1320 : 920, now)
    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.linearRampToValueAtTime(accent ? 0.11 : 0.07, now + 0.003)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.045)

    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start(now)
    osc.stop(now + 0.05)
  }
}

export const guitarAudio = new GuitarAudioEngine()
