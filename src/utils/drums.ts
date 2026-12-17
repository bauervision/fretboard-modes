// src/utils/drums.ts
//
// Sample-Backed Studio Acoustic Drum Kit Web Audio Engine + 7 Genre-Matched Grooves.
// Powered by real studio-recorded AVL Drumkits 1.1 ("Black Pearl", CC-BY-SA) one-shots
// with stereo kit panning, real hi-hat choke groups, multi-layer snare ghost notes,
// anti-machine-gun micro-humanization, genre-tuned drum bus EQ/compression, and
// automatic zero-latency Web Audio synthesis fallback.

import type { GenreId } from './genres'

export type DrumGrooveId =
  | 'metalcore'
  | 'breakdown'
  | 'classic_rock'
  | 'rock_80s'
  | 'funk'
  | 'jazz'
  | 'nu_metal'

export type DrumVoice =
  | 'kick'
  | 'snare'
  | 'hihat_closed'
  | 'hihat_open'
  | 'hihat_pedal'
  | 'ride'
  | 'ride_bell'
  | 'crash'
  | 'china'
  | 'tom_hi'
  | 'tom_mid'
  | 'tom_lo'
  | 'stick'

export type BassStyle =
  'pick_metal' | 'finger_rock' | 'funk_slap' | 'jazz_upright'

export type DrumKitProfile = 'modern_metal' | 'studio_rock' | 'warm_jazz'

export type DrumVisualPulse = {
  kick: number
  snare: number
  cymbal: number
  tom: number
  energy: number
}

export type DrumSampleKey = DrumVoice | 'snare_ghost'

export const DRUM_SAMPLE_URLS: Readonly<Record<DrumSampleKey, string>> = {
  kick: '/samples/drums/kick.wav',
  snare: '/samples/drums/snare.wav',
  snare_ghost: '/samples/drums/snare_ghost.wav',
  stick: '/samples/drums/stick.wav',
  hihat_closed: '/samples/drums/hihat_closed.wav',
  hihat_pedal: '/samples/drums/hihat_pedal.wav',
  hihat_open: '/samples/drums/hihat_open.wav',
  ride: '/samples/drums/ride.wav',
  ride_bell: '/samples/drums/ride_bell.wav',
  crash: '/samples/drums/crash.wav',
  china: '/samples/drums/china.wav',
  tom_hi: '/samples/drums/tom_hi.wav',
  tom_mid: '/samples/drums/tom_mid.wav',
  tom_lo: '/samples/drums/tom_lo.wav',
} as const

/** Natural drummer stereo field (-1 left .. +1 right) */
const DRUM_PAN_MAP: Readonly<Record<DrumVoice, number>> = {
  kick: 0,
  snare: -0.06,
  stick: -0.1,
  hihat_closed: -0.34,
  hihat_pedal: -0.34,
  hihat_open: -0.34,
  tom_hi: -0.24,
  tom_mid: 0.08,
  tom_lo: 0.38,
  crash: -0.42,
  ride: 0.36,
  ride_bell: 0.36,
  china: 0.46,
}

/** Per-voice relative mix trim so every acoustic kit piece sits balanced in the studio mix */
const DRUM_GAIN_MAP: Readonly<Record<DrumSampleKey, number>> = {
  kick: 1.08,
  snare: 1.0,
  snare_ghost: 0.72,
  stick: 0.75,
  hihat_closed: 0.62,
  hihat_pedal: 0.62,
  hihat_open: 0.66,
  ride: 0.74,
  ride_bell: 0.78,
  crash: 0.76,
  china: 0.82,
  tom_hi: 0.9,
  tom_mid: 0.92,
  tom_lo: 0.98,
}

export function getKitProfileForGenre(genre?: GenreId): DrumKitProfile {
  switch (genre) {
    case 'metalcore':
    case 'nu_metal':
    case 'rock_80s':
      return 'modern_metal'
    case 'jazz':
      return 'warm_jazz'
    case 'classic_rock':
    case 'funk':
    case 'grunge_alt':
    default:
      return 'studio_rock'
  }
}

export function getKitProfileForGroove(grooveId: DrumGrooveId): DrumKitProfile {
  switch (grooveId) {
    case 'metalcore':
    case 'breakdown':
    case 'nu_metal':
    case 'rock_80s':
      return 'modern_metal'
    case 'jazz':
      return 'warm_jazz'
    case 'classic_rock':
    case 'funk':
    default:
      return 'studio_rock'
  }
}

export type DrumHit = {
  voice: DrumVoice
  /** 0..1 dynamic velocity (supports crisp ghost notes & heavy accents) */
  velocity: number
}

export type DrumGrooveDef = {
  id: DrumGrooveId
  label: string
  shortLabel: string
  feel: 'straight' | 'swing'
  /** Steps per 4/4 bar: 16 for straight 16ths, 12 for jazz swing triplets */
  stepsPerBar: 16 | 12
  /** Pattern of 1 or 2 bars (total steps = stepsPerBar * bars) */
  pattern: ReadonlyArray<readonly DrumHit[]>
}

export const DRUM_GROOVES: readonly DrumGrooveDef[] = [
  {
    id: 'metalcore',
    label: 'Metalcore Gallop',
    shortLabel: 'Metalcore',
    feel: 'straight',
    stepsPerBar: 16,
    pattern: [
      // Bar 1: Double-kick gallop + crisp snare on 2 & 4 + crash on 1
      [
        { voice: 'kick', velocity: 1.0 },
        { voice: 'crash', velocity: 0.85 },
      ],
      [],
      [
        { voice: 'kick', velocity: 0.82 },
        { voice: 'hihat_open', velocity: 0.52 },
      ],
      [{ voice: 'kick', velocity: 0.88 }],
      [
        { voice: 'snare', velocity: 1.0 },
        { voice: 'hihat_open', velocity: 0.55 },
      ],
      [],
      [
        { voice: 'kick', velocity: 0.85 },
        { voice: 'hihat_open', velocity: 0.5 },
      ],
      [{ voice: 'kick', velocity: 0.88 }],
      [
        { voice: 'kick', velocity: 0.96 },
        { voice: 'hihat_open', velocity: 0.55 },
      ],
      [{ voice: 'kick', velocity: 0.78 }],
      [
        { voice: 'kick', velocity: 0.85 },
        { voice: 'hihat_open', velocity: 0.5 },
      ],
      [],
      [
        { voice: 'snare', velocity: 1.0 },
        { voice: 'hihat_open', velocity: 0.55 },
      ],
      [],
      [
        { voice: 'kick', velocity: 0.85 },
        { voice: 'hihat_open', velocity: 0.5 },
      ],
      [{ voice: 'kick', velocity: 0.8 }],
    ],
  },
  {
    id: 'breakdown',
    label: 'Half-Time Breakdown',
    shortLabel: 'Breakdown',
    feel: 'straight',
    stepsPerBar: 16,
    pattern: [
      [
        { voice: 'kick', velocity: 1.0 },
        { voice: 'crash', velocity: 0.92 },
      ],
      [],
      [{ voice: 'kick', velocity: 0.9 }],
      [{ voice: 'kick', velocity: 0.88 }],
      [{ voice: 'crash', velocity: 0.62 }],
      [],
      [{ voice: 'kick', velocity: 0.95 }],
      [],
      [
        { voice: 'snare', velocity: 1.0 },
        { voice: 'crash', velocity: 0.72 },
      ],
      [],
      [{ voice: 'kick', velocity: 0.9 }],
      [{ voice: 'kick', velocity: 0.88 }],
      [{ voice: 'crash', velocity: 0.65 }],
      [],
      [{ voice: 'tom_hi', velocity: 0.78 }],
      [{ voice: 'tom_lo', velocity: 0.86 }],
    ],
  },
  {
    id: 'classic_rock',
    label: 'Classic Rock Drive',
    shortLabel: 'Rock',
    feel: 'straight',
    stepsPerBar: 16,
    pattern: [
      [
        { voice: 'kick', velocity: 0.98 },
        { voice: 'hihat_closed', velocity: 0.78 },
      ],
      [],
      [{ voice: 'hihat_closed', velocity: 0.55 }],
      [],
      [
        { voice: 'snare', velocity: 0.96 },
        { voice: 'hihat_closed', velocity: 0.75 },
      ],
      [],
      [
        { voice: 'kick', velocity: 0.72 },
        { voice: 'hihat_closed', velocity: 0.55 },
      ],
      [],
      [
        { voice: 'kick', velocity: 0.95 },
        { voice: 'hihat_closed', velocity: 0.75 },
      ],
      [],
      [
        { voice: 'kick', velocity: 0.8 },
        { voice: 'hihat_closed', velocity: 0.58 },
      ],
      [],
      [
        { voice: 'snare', velocity: 0.98 },
        { voice: 'hihat_closed', velocity: 0.75 },
      ],
      [],
      [{ voice: 'hihat_open', velocity: 0.52 }],
      [],
    ],
  },
  {
    id: 'rock_80s',
    label: '80s Arena Rock',
    shortLabel: '80s Rock',
    feel: 'straight',
    stepsPerBar: 16,
    pattern: [
      [
        { voice: 'kick', velocity: 1.0 },
        { voice: 'crash', velocity: 0.7 },
      ],
      [],
      [{ voice: 'hihat_closed', velocity: 0.68 }],
      [{ voice: 'kick', velocity: 0.65 }],
      [
        { voice: 'snare', velocity: 1.0 },
        { voice: 'hihat_closed', velocity: 0.75 },
      ],
      [],
      [{ voice: 'hihat_closed', velocity: 0.65 }],
      [{ voice: 'kick', velocity: 0.75 }],
      [
        { voice: 'kick', velocity: 0.95 },
        { voice: 'hihat_closed', velocity: 0.72 },
      ],
      [],
      [
        { voice: 'kick', velocity: 0.82 },
        { voice: 'hihat_closed', velocity: 0.65 },
      ],
      [],
      [
        { voice: 'snare', velocity: 1.0 },
        { voice: 'hihat_closed', velocity: 0.75 },
      ],
      [],
      [{ voice: 'hihat_open', velocity: 0.62 }],
      [{ voice: 'kick', velocity: 0.72 }],
    ],
  },
  {
    id: 'funk',
    label: 'Funk 16th Pocket',
    shortLabel: 'Funk',
    feel: 'straight',
    stepsPerBar: 16,
    pattern: [
      [
        { voice: 'kick', velocity: 0.95 },
        { voice: 'hihat_closed', velocity: 0.8 },
      ],
      [{ voice: 'hihat_closed', velocity: 0.42 }],
      [{ voice: 'hihat_closed', velocity: 0.65 }],
      [{ voice: 'hihat_closed', velocity: 0.4 }],
      [
        { voice: 'snare', velocity: 0.96 },
        { voice: 'hihat_closed', velocity: 0.78 },
      ],
      [{ voice: 'hihat_closed', velocity: 0.4 }],
      [{ voice: 'hihat_closed', velocity: 0.62 }],
      [
        { voice: 'snare', velocity: 0.3 },
        { voice: 'hihat_closed', velocity: 0.42 },
      ],
      [{ voice: 'hihat_closed', velocity: 0.72 }],
      [
        { voice: 'snare', velocity: 0.28 },
        { voice: 'hihat_closed', velocity: 0.42 },
      ],
      [
        { voice: 'kick', velocity: 0.92 },
        { voice: 'hihat_closed', velocity: 0.68 },
      ],
      [{ voice: 'hihat_closed', velocity: 0.42 }],
      [
        { voice: 'snare', velocity: 0.98 },
        { voice: 'hihat_closed', velocity: 0.78 },
      ],
      [{ voice: 'hihat_closed', velocity: 0.4 }],
      [{ voice: 'hihat_open', velocity: 0.55 }],
      [{ voice: 'kick', velocity: 0.75 }],
    ],
  },
  {
    id: 'jazz',
    label: 'Jazz Swing Ride',
    shortLabel: 'Jazz',
    feel: 'swing',
    stepsPerBar: 12,
    pattern: [
      // Triplet grid (3 subdivisions per beat): ding - - ding - a - ding - - ding - a
      [
        { voice: 'ride', velocity: 0.82 },
        { voice: 'kick', velocity: 0.42 },
      ],
      [],
      [],
      [
        { voice: 'ride', velocity: 0.76 },
        { voice: 'hihat_pedal', velocity: 0.72 },
      ],
      [],
      [{ voice: 'ride', velocity: 0.58 }],
      [
        { voice: 'ride', velocity: 0.8 },
        { voice: 'kick', velocity: 0.35 },
      ],
      [],
      [{ voice: 'snare', velocity: 0.28 }],
      [
        { voice: 'ride', velocity: 0.76 },
        { voice: 'hihat_pedal', velocity: 0.75 },
      ],
      [],
      [{ voice: 'ride', velocity: 0.6 }],
    ],
  },
  {
    id: 'nu_metal',
    label: 'Nu Metal Bounce',
    shortLabel: 'Nu Metal',
    feel: 'straight',
    stepsPerBar: 16,
    pattern: [
      [
        { voice: 'kick', velocity: 1.0 },
        { voice: 'hihat_closed', velocity: 0.8 },
      ],
      [],
      [{ voice: 'hihat_closed', velocity: 0.6 }],
      [{ voice: 'kick', velocity: 0.9 }],
      [
        { voice: 'snare', velocity: 1.0 },
        { voice: 'hihat_closed', velocity: 0.75 },
      ],
      [],
      [
        { voice: 'kick', velocity: 0.88 },
        { voice: 'hihat_open', velocity: 0.55 },
      ],
      [],
      [{ voice: 'hihat_closed', velocity: 0.7 }],
      [{ voice: 'snare', velocity: 0.34 }],
      [
        { voice: 'kick', velocity: 0.96 },
        { voice: 'hihat_closed', velocity: 0.65 },
      ],
      [{ voice: 'kick', velocity: 0.82 }],
      [
        { voice: 'snare', velocity: 1.0 },
        { voice: 'hihat_closed', velocity: 0.78 },
      ],
      [],
      [{ voice: 'hihat_open', velocity: 0.6 }],
      [],
    ],
  },
] as const

export function getDrumGroove(id: DrumGrooveId): DrumGrooveDef {
  return DRUM_GROOVES.find((g) => g.id === id) ?? DRUM_GROOVES[0]
}

export function getDefaultGrooveForGenre(genre?: GenreId): DrumGrooveId {
  switch (genre) {
    case 'metalcore':
      return 'metalcore'
    case 'nu_metal':
      return 'nu_metal'
    case 'jazz':
      return 'jazz'
    case 'funk':
      return 'funk'
    case 'rock_80s':
      return 'rock_80s'
    case 'grunge_alt':
      return 'breakdown'
    case 'classic_rock':
    default:
      return 'classic_rock'
  }
}

// ---------- Acoustic Drum Synthesizer Engine ----------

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

type ActiveVoiceHandle = {
  source: AudioBufferSourceNode
  gain: GainNode
}

class StudioDrumEngine {
  private ctx: AudioContext | null = null
  private drumBus: GainNode | null = null
  private bassBus: GainNode | null = null
  private analyser: AnalyserNode | null = null
  private roomGain: GainNode | null = null
  private eqLow: BiquadFilterNode | null = null
  private eqMid: BiquadFilterNode | null = null
  private eqHigh: BiquadFilterNode | null = null
  private noiseBuffer: AudioBuffer | null = null
  private sampleBuffers = new Map<DrumSampleKey, AudioBuffer>()
  private sampleLoadPromise: Promise<void> | null = null
  private activeOpenHats = new Set<ActiveVoiceHandle>()
  private kitProfile: DrumKitProfile = 'modern_metal'
  private humanizeRand = mulberry32(90210)
  private timerId: number | null = null
  private running = false
  private pulse: DrumVisualPulse = {
    kick: 0,
    snare: 0,
    cymbal: 0,
    tom: 0,
    energy: 0,
  }
  private lastPulseTimeMs = 0

  getAudioContext(): AudioContext | null {
    return this.ensureContext()
  }

  getAnalyser(): AnalyserNode | null {
    return this.analyser
  }

  /**
   * Returns decaying real-time per-kit-group energy (0..1) for smooth 60fps
   * drum-reactive visuals even when audio is scheduled slightly ahead.
   */
  getVisualPulse(nowMs = performance.now()): DrumVisualPulse {
    const dtSec = Math.max(
      0,
      Math.min(0.25, (nowMs - this.lastPulseTimeMs) / 1000),
    )
    this.lastPulseTimeMs = nowMs
    const decayFast = Math.exp(-dtSec * 11)
    const decayMed = Math.exp(-dtSec * 7.5)
    const decaySlow = Math.exp(-dtSec * 4.5)

    this.pulse.kick *= decayFast
    this.pulse.snare *= decayFast
    this.pulse.tom *= decayMed
    this.pulse.cymbal *= decaySlow
    this.pulse.energy = Math.min(
      1,
      Math.max(
        this.pulse.kick,
        this.pulse.snare * 0.95,
        this.pulse.tom * 0.85,
        this.pulse.cymbal * 0.78,
      ),
    )
    return { ...this.pulse }
  }

  private recordVisualHit(
    voice: DrumVoice,
    velocity: number,
    when: number,
  ): void {
    const ctx = this.ctx
    const apply = () => {
      this.lastPulseTimeMs = performance.now()
      if (voice === 'kick') {
        this.pulse.kick = Math.max(this.pulse.kick, velocity)
      } else if (voice === 'snare' || voice === 'stick') {
        this.pulse.snare = Math.max(this.pulse.snare, velocity)
      } else if (
        voice === 'tom_hi' ||
        voice === 'tom_mid' ||
        voice === 'tom_lo'
      ) {
        this.pulse.tom = Math.max(this.pulse.tom, velocity)
      } else {
        this.pulse.cymbal = Math.max(
          this.pulse.cymbal,
          velocity * (voice === 'crash' || voice === 'china' ? 1.0 : 0.62),
        )
      }
      this.pulse.energy = Math.min(
        1,
        Math.max(
          this.pulse.kick,
          this.pulse.snare * 0.95,
          this.pulse.tom * 0.85,
          this.pulse.cymbal * 0.78,
        ),
      )
    }

    if (!ctx) {
      apply()
      return
    }
    const delayMs = Math.max(0, Math.round((when - ctx.currentTime) * 1000))
    if (delayMs <= 8) {
      apply()
    } else if (typeof window !== 'undefined') {
      window.setTimeout(apply, delayMs)
    }
  }

  getKitProfile(): DrumKitProfile {
    return this.kitProfile
  }

  hasLoadedSamples(): boolean {
    return this.sampleBuffers.size > 0
  }

  /**
   * Preloads all 14 real studio acoustic drum one-shots into AudioBuffers.
   * Safe to call repeatedly; fetches each sample at most once and falls back
   * gracefully to synthesis if any sample is unavailable.
   */
  preloadSamples(): Promise<void> {
    if (this.sampleLoadPromise) return this.sampleLoadPromise
    const ctx = this.ensureContext()
    if (!ctx || typeof fetch !== 'function') {
      return Promise.resolve()
    }

    const entries = Object.entries(DRUM_SAMPLE_URLS) as Array<
      [DrumSampleKey, string]
    >
    this.sampleLoadPromise = Promise.all(
      entries.map(async ([key, url]) => {
        try {
          const res = await fetch(url)
          if (!res.ok) return
          const arrayBuf = await res.arrayBuffer()
          const decoded = await ctx.decodeAudioData(arrayBuf.slice(0))
          this.sampleBuffers.set(key, decoded)
        } catch {
          // Graceful fallback to synthesized drum voice if decoding/fetch fails
        }
      }),
    ).then(() => undefined)

    return this.sampleLoadPromise
  }

  setKitProfile(profile: DrumKitProfile): void {
    this.kitProfile = profile
    this.applyKitProfileEq()
  }

  setKitProfileForGenre(genre?: GenreId): void {
    this.setKitProfile(getKitProfileForGenre(genre))
  }

  private applyKitProfileEq(): void {
    if (!this.eqLow || !this.eqMid || !this.eqHigh || !this.roomGain) return
    if (this.kitProfile === 'modern_metal') {
      // Punchy sub kick, scooped boxy low-mids, crisp beater & snare crack, tight room
      this.eqLow.frequency.value = 68
      this.eqLow.gain.value = 3.5
      this.eqMid.frequency.value = 360
      this.eqMid.gain.value = -3.0
      this.eqHigh.frequency.value = 4300
      this.eqHigh.gain.value = 3.6
      this.roomGain.gain.value = 0.16
    } else if (this.kitProfile === 'warm_jazz') {
      // Natural acoustic warmth, silky ride shimmer, open jazz room
      this.eqLow.frequency.value = 88
      this.eqLow.gain.value = 0.8
      this.eqMid.frequency.value = 420
      this.eqMid.gain.value = -0.6
      this.eqHigh.frequency.value = 6400
      this.eqHigh.gain.value = -1.2
      this.roomGain.gain.value = 0.28
    } else {
      // Balanced classic rock / funk studio kit
      this.eqLow.frequency.value = 78
      this.eqLow.gain.value = 2.2
      this.eqMid.frequency.value = 350
      this.eqMid.gain.value = -1.4
      this.eqHigh.frequency.value = 5200
      this.eqHigh.gain.value = 2.0
      this.roomGain.gain.value = 0.22
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext
      if (!AudioCtx) return null
      this.ctx = new AudioCtx()
      this.initDrumBus(this.ctx)
      void this.preloadSamples()
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume()
    }
    return this.ctx
  }

  private initDrumBus(ctx: AudioContext): void {
    const bus = ctx.createGain()
    bus.gain.value = 0.9

    // 3-band genre-adaptive studio drum bus EQ
    const eqLow = ctx.createBiquadFilter()
    eqLow.type = 'lowshelf'
    eqLow.frequency.value = 68
    eqLow.gain.value = 3.5

    const eqMid = ctx.createBiquadFilter()
    eqMid.type = 'peaking'
    eqMid.frequency.value = 360
    eqMid.Q.value = 1.1
    eqMid.gain.value = -3.0

    const eqHigh = ctx.createBiquadFilter()
    eqHigh.type = 'highshelf'
    eqHigh.frequency.value = 4300
    eqHigh.gain.value = 3.6

    // Punchy studio drum-bus glue compressor
    const comp = ctx.createDynamicsCompressor()
    comp.threshold.value = -13
    comp.knee.value = 7
    comp.ratio.value = 4.2
    comp.attack.value = 0.008
    comp.release.value = 0.1

    // Short tight studio drum room ambience
    const roomLen = Math.floor(ctx.sampleRate * 0.34)
    const roomIr = ctx.createBuffer(2, roomLen, ctx.sampleRate)
    for (let ch = 0; ch < 2; ch++) {
      const rand = mulberry32(ch === 0 ? 4409 : 7717)
      const data = roomIr.getChannelData(ch)
      let lp = 0
      for (let i = 0; i < roomLen; i++) {
        const env = Math.pow(1 - i / roomLen, 2.8)
        lp = lp * 0.62 + (rand() * 2 - 1) * 0.38
        data[i] = lp * env * 0.3
      }
    }
    const room = ctx.createConvolver()
    room.buffer = roomIr
    const roomGain = ctx.createGain()
    roomGain.gain.value = 0.16

    bus.connect(eqLow)
    eqLow.connect(eqMid)
    eqMid.connect(eqHigh)
    eqHigh.connect(comp)
    eqHigh.connect(room)
    room.connect(roomGain)
    roomGain.connect(comp)

    // Real-time master analyser node for Jam Stage audio visualization
    const analyser = ctx.createAnalyser()
    analyser.fftSize = 256
    analyser.smoothingTimeConstant = 0.78
    comp.connect(analyser)
    analyser.connect(ctx.destination)

    this.drumBus = bus
    this.analyser = analyser
    this.eqLow = eqLow
    this.eqMid = eqMid
    this.eqHigh = eqHigh
    this.roomGain = roomGain
    this.applyKitProfileEq()

    // Dedicated warm bass bus feeding master compressor so bass sits tightly under drums
    const bassGain = ctx.createGain()
    bassGain.gain.value = 0.42
    const bassLowShelf = ctx.createBiquadFilter()
    bassLowShelf.type = 'lowshelf'
    bassLowShelf.frequency.value = 110
    bassLowShelf.gain.value = 3.5
    bassGain.connect(bassLowShelf)
    bassLowShelf.connect(comp)
    this.bassBus = bassGain

    // Reusable 0.6s noise buffer for fallback snare wires & cymbal wash
    const nLen = Math.floor(ctx.sampleRate * 0.6)
    const nb = ctx.createBuffer(1, nLen, ctx.sampleRate)
    const nd = nb.getChannelData(0)
    const rand = mulberry32(5150)
    for (let i = 0; i < nLen; i++) {
      nd[i] = rand() * 2 - 1
    }
    this.noiseBuffer = nb
  }

  private chokeOpenHats(when: number): void {
    if (this.activeOpenHats.size === 0) return
    for (const handle of this.activeOpenHats) {
      try {
        handle.gain.gain.cancelScheduledValues(when)
        handle.gain.gain.setValueAtTime(
          Math.max(0.0001, handle.gain.gain.value),
          when,
        )
        handle.gain.gain.exponentialRampToValueAtTime(0.0001, when + 0.028)
        handle.source.stop(when + 0.032)
      } catch {
        // Ignore already-stopped nodes
      }
    }
    this.activeOpenHats.clear()
  }

  private triggerSampleHit(
    ctx: AudioContext,
    voice: DrumVoice,
    velocity: number,
    when: number,
  ): boolean {
    if (!this.drumBus) return false

    // Use real soft Porkpie ghost-note sample for low-velocity snare ghost hits
    const sampleKey: DrumSampleKey =
      voice === 'snare' &&
      velocity < 0.48 &&
      this.sampleBuffers.has('snare_ghost')
        ? 'snare_ghost'
        : voice
    const buffer = this.sampleBuffers.get(sampleKey)
    if (!buffer) return false

    // Hi-hat choke group: closed or pedal hat immediately cuts off ringing open hi-hat!
    if (voice === 'hihat_closed' || voice === 'hihat_pedal') {
      this.chokeOpenHats(when)
    }

    const src = ctx.createBufferSource()
    src.buffer = buffer

    // Subtle anti-machine-gun pitch humanization (±1.4% on drums/hats, crisp on stick count-in)
    const jitter =
      voice === 'stick'
        ? velocity >= 0.9
          ? 1.06
          : 0.97
        : voice === 'china'
          ? 0.93 + (this.humanizeRand() * 2 - 1) * 0.015
          : 1 + (this.humanizeRand() * 2 - 1) * 0.014
    src.playbackRate.setValueAtTime(jitter, when)

    // Velocity-sensitive tone shaping: soft hits sound warmer, hard hits cut brightly
    const toneFilter = ctx.createBiquadFilter()
    if (voice === 'china') {
      // Shape dark Zildjian K crash into a cutting trashy breakdown china contour
      toneFilter.type = 'peaking'
      toneFilter.frequency.value = 2600
      toneFilter.Q.value = 1.6
      toneFilter.gain.value = 5.5
    } else if (voice === 'kick' && this.kitProfile === 'modern_metal') {
      // Extra modern metalcore beater click presence so fast double-kicks cut cleanly
      toneFilter.type = 'peaking'
      toneFilter.frequency.value = 3400
      toneFilter.Q.value = 1.4
      toneFilter.gain.value = 4.2
    } else {
      toneFilter.type = 'lowpass'
      const cutoff = 4200 + Math.pow(velocity, 0.75) * 14500
      toneFilter.frequency.setValueAtTime(cutoff, when)
    }

    const velJitter = voice === 'stick' ? 1 : 0.96 + this.humanizeRand() * 0.08
    const baseGain = DRUM_GAIN_MAP[sampleKey] ?? 0.9
    const gain = ctx.createGain()
    const level = Math.max(
      0.04,
      Math.min(1.35, baseGain * Math.pow(velocity, 0.88) * velJitter),
    )
    gain.gain.setValueAtTime(level, when)

    src.connect(toneFilter)
    toneFilter.connect(gain)

    // Natural drummer stereo placement
    if (typeof ctx.createStereoPanner === 'function') {
      const panner = ctx.createStereoPanner()
      panner.pan.setValueAtTime(DRUM_PAN_MAP[voice] ?? 0, when)
      gain.connect(panner)
      panner.connect(this.drumBus)
    } else {
      gain.connect(this.drumBus)
    }

    if (voice === 'hihat_open') {
      const handle: ActiveVoiceHandle = { source: src, gain }
      this.activeOpenHats.add(handle)
      src.onended = () => {
        this.activeOpenHats.delete(handle)
      }
    }

    src.start(when)
    return true
  }

  triggerHit(voice: DrumVoice, velocity = 0.9, when?: number): void {
    const ctx = this.ensureContext()
    if (!ctx || !this.drumBus || !this.noiseBuffer) return

    const now = when ?? ctx.currentTime
    const v = Math.max(0.05, Math.min(1, velocity))

    this.recordVisualHit(voice, v, now)

    // Play real studio-recorded AVL Black Pearl sample when loaded; synth fallback otherwise
    if (this.triggerSampleHit(ctx, voice, v, now)) {
      return
    }

    const dest = this.drumBus

    if (voice === 'kick') {
      // Sub-punch kick body + crisp beater attack
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(155, now)
      osc.frequency.exponentialRampToValueAtTime(46, now + 0.055)
      osc.frequency.exponentialRampToValueAtTime(38, now + 0.18)

      gain.gain.setValueAtTime(0.0001, now)
      gain.gain.linearRampToValueAtTime(0.95 * v, now + 0.002)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22)

      osc.connect(gain)
      gain.connect(dest)
      osc.start(now)
      osc.stop(now + 0.24)

      // Beater click transient so double-kick cuts through Metalcore!
      const click = ctx.createBufferSource()
      click.buffer = this.noiseBuffer
      const bp = ctx.createBiquadFilter()
      bp.type = 'bandpass'
      bp.frequency.value = 3200
      bp.Q.value = 1.6
      const cg = ctx.createGain()
      cg.gain.setValueAtTime(0.38 * v, now)
      cg.gain.exponentialRampToValueAtTime(0.0001, now + 0.014)
      click.connect(bp)
      bp.connect(cg)
      cg.connect(dest)
      click.start(now)
      click.stop(now + 0.018)
      return
    }

    if (voice === 'snare') {
      // Snare drum shell tone
      const body = ctx.createOscillator()
      const bodyGain = ctx.createGain()
      body.type = 'triangle'
      body.frequency.setValueAtTime(195, now)
      body.frequency.exponentialRampToValueAtTime(132, now + 0.06)
      bodyGain.gain.setValueAtTime(0.0001, now)
      bodyGain.gain.linearRampToValueAtTime(0.52 * v, now + 0.002)
      bodyGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.12)
      body.connect(bodyGain)
      bodyGain.connect(dest)
      body.start(now)
      body.stop(now + 0.13)

      // Snare wire rattle
      const wires = ctx.createBufferSource()
      wires.buffer = this.noiseBuffer
      const hp = ctx.createBiquadFilter()
      hp.type = 'highpass'
      hp.frequency.value = 1350
      const peak = ctx.createBiquadFilter()
      peak.type = 'peaking'
      peak.frequency.value = 3100
      peak.Q.value = 1.2
      peak.gain.value = 4.5
      const wg = ctx.createGain()
      const dur = v < 0.45 ? 0.08 : 0.19
      wg.gain.setValueAtTime(0.0001, now)
      wg.gain.linearRampToValueAtTime(0.62 * v, now + 0.002)
      wg.gain.exponentialRampToValueAtTime(0.0001, now + dur)
      wires.connect(hp)
      hp.connect(peak)
      peak.connect(wg)
      wg.connect(dest)
      wires.start(now)
      wires.stop(now + dur + 0.02)
      return
    }

    if (voice === 'stick') {
      // Crisp wooden drumstick count-in click (higher pitch & punchier on accented 1)
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'triangle'
      const baseHz = v >= 0.9 ? 1580 : 1220
      osc.frequency.setValueAtTime(baseHz, now)
      osc.frequency.exponentialRampToValueAtTime(baseHz * 0.65, now + 0.025)
      gain.gain.setValueAtTime(0.0001, now)
      gain.gain.linearRampToValueAtTime(0.62 * v, now + 0.0015)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.045)
      osc.connect(gain)
      gain.connect(dest)
      osc.start(now)
      osc.stop(now + 0.055)

      const snap = ctx.createBufferSource()
      snap.buffer = this.noiseBuffer
      const bp = ctx.createBiquadFilter()
      bp.type = 'bandpass'
      bp.frequency.value = 2600
      bp.Q.value = 2.8
      const sg = ctx.createGain()
      sg.gain.setValueAtTime(0.32 * v, now)
      sg.gain.exponentialRampToValueAtTime(0.0001, now + 0.018)
      snap.connect(bp)
      bp.connect(sg)
      sg.connect(dest)
      snap.start(now)
      snap.stop(now + 0.022)
      return
    }

    if (voice === 'tom_hi' || voice === 'tom_mid' || voice === 'tom_lo') {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      const startHz = voice === 'tom_hi' ? 172 : voice === 'tom_mid' ? 138 : 104
      const endHz = voice === 'tom_hi' ? 102 : voice === 'tom_mid' ? 80 : 60
      osc.frequency.setValueAtTime(startHz, now)
      osc.frequency.exponentialRampToValueAtTime(endHz, now + 0.14)
      gain.gain.setValueAtTime(0.0001, now)
      gain.gain.linearRampToValueAtTime(0.7 * v, now + 0.003)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.25)
      osc.connect(gain)
      gain.connect(dest)
      osc.start(now)
      osc.stop(now + 0.27)
      return
    }

    // Metallic Cymbals (hi-hat closed/open/pedal, ride, ride_bell, crash, china)
    const isCrash = voice === 'crash'
    const isChina = voice === 'china'
    const isRide = voice === 'ride'
    const isRideBell = voice === 'ride_bell'
    const isOpenHat = voice === 'hihat_open'
    const isPedal = voice === 'hihat_pedal'

    const decay = isCrash
      ? 0.56
      : isChina
        ? 0.42
        : isRide || isRideBell
          ? 0.34
          : isOpenHat
            ? 0.22
            : isPedal
              ? 0.055
              : 0.042

    const noise = ctx.createBufferSource()
    noise.buffer = this.noiseBuffer

    const hp = ctx.createBiquadFilter()
    hp.type = 'highpass'
    hp.frequency.value = isChina
      ? 2400
      : isCrash
        ? 3800
        : isRide || isRideBell
          ? 5200
          : 6800

    const bp = ctx.createBiquadFilter()
    bp.type = 'bandpass'
    bp.frequency.value = isChina
      ? 3600
      : isCrash
        ? 5600
        : isRideBell
          ? 4400
          : isRide
            ? 6400
            : 9200
    bp.Q.value = isChina ? 1.8 : isRide || isRideBell ? 2.2 : 0.9

    const cg = ctx.createGain()
    const level = isChina
      ? 0.5
      : isCrash
        ? 0.44
        : isRideBell
          ? 0.3
          : isRide
            ? 0.34
            : isOpenHat
              ? 0.32
              : 0.26
    cg.gain.setValueAtTime(0.0001, now)
    cg.gain.linearRampToValueAtTime(level * v, now + 0.002)
    cg.gain.exponentialRampToValueAtTime(0.0001, now + decay)

    noise.connect(hp)
    hp.connect(bp)
    bp.connect(cg)
    cg.connect(dest)
    noise.start(now)
    noise.stop(now + decay + 0.02)

    // Metallic bell ping on Ride, Ride Bell, Crash & China trash overtone
    if (isRide || isRideBell || isCrash || isChina) {
      const bell = ctx.createOscillator()
      const bellGain = ctx.createGain()
      bell.type = isChina ? 'sawtooth' : 'triangle'
      bell.frequency.setValueAtTime(
        isRideBell ? 2980 : isRide ? 2760 : isChina ? 1420 : 1920,
        now,
      )
      bellGain.gain.setValueAtTime(0.0001, now)
      bellGain.gain.linearRampToValueAtTime(
        (isRideBell ? 0.2 : isChina ? 0.11 : isRide ? 0.09 : 0.06) * v,
        now + 0.002,
      )
      bellGain.gain.exponentialRampToValueAtTime(
        0.0001,
        now + (isRideBell ? 0.24 : isRide ? 0.16 : 0.13),
      )
      bell.connect(bellGain)
      bellGain.connect(dest)
      bell.start(now)
      bell.stop(now + 0.26)
    }
  }

  /**
   * Triggers a punchy, genre-voiced bass note locked to the exact same Web Audio
   * clock as the drum kit so the root pulse sits tightly inside the groove.
   */
  triggerBassNote(
    midi: number,
    durationSec: number,
    velocity = 0.85,
    style: BassStyle = 'finger_rock',
    when?: number,
  ): void {
    const ctx = this.ensureContext()
    if (!ctx || !this.bassBus) return

    const now = when ?? ctx.currentTime
    const dur = Math.max(0.07, Math.min(2.4, durationSec))
    const v = Math.max(0.08, Math.min(1, velocity))
    const freq = 440 * Math.pow(2, (midi - 69) / 12)

    // Fundamental sub + harmonic body oscillator
    const sub = ctx.createOscillator()
    const body = ctx.createOscillator()
    sub.type = 'sine'
    body.type =
      style === 'pick_metal'
        ? 'sawtooth'
        : style === 'funk_slap'
          ? 'sawtooth'
          : 'triangle'

    sub.frequency.setValueAtTime(freq, now)
    body.frequency.setValueAtTime(freq, now)

    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    const peakCutoff =
      style === 'pick_metal'
        ? 1150
        : style === 'funk_slap'
          ? 1650
          : style === 'jazz_upright'
            ? 480
            : 820
    const sustainCutoff =
      style === 'pick_metal'
        ? 440
        : style === 'funk_slap'
          ? 360
          : style === 'jazz_upright'
            ? 240
            : 340
    filter.Q.value = style === 'funk_slap' ? 3.2 : 1.4
    filter.frequency.setValueAtTime(peakCutoff, now)
    filter.frequency.exponentialRampToValueAtTime(
      sustainCutoff,
      now + Math.min(0.16, dur * 0.65),
    )

    const subGain = ctx.createGain()
    subGain.gain.value = 0.62
    const bodyGain = ctx.createGain()
    bodyGain.gain.value = style === 'jazz_upright' ? 0.34 : 0.48

    const env = ctx.createGain()
    const attack = style === 'jazz_upright' ? 0.012 : 0.004
    env.gain.setValueAtTime(0.0001, now)
    env.gain.linearRampToValueAtTime(0.9 * v, now + attack)
    env.gain.exponentialRampToValueAtTime(
      0.55 * v,
      now + Math.min(0.12, dur * 0.5),
    )
    env.gain.exponentialRampToValueAtTime(0.0001, now + dur)

    sub.connect(subGain)
    body.connect(bodyGain)
    subGain.connect(filter)
    bodyGain.connect(filter)
    filter.connect(env)
    env.connect(this.bassBus)

    sub.start(now)
    body.start(now)
    sub.stop(now + dur + 0.03)
    body.stop(now + dur + 0.03)
  }

  /**
   * Starts a continuous drift-compensated drum loop at exact BPM for the given
   * groove (used both synced with exercise playback and in Standalone Drum Jam).
   */
  startLoop(grooveId: DrumGrooveId, bpm: number): void {
    this.stop()
    const ctx = this.ensureContext()
    if (!ctx) return

    const groove = getDrumGroove(grooveId)
    this.setKitProfile(getKitProfileForGroove(grooveId))
    void this.preloadSamples()
    const clampedBpm = Math.max(40, Math.min(240, bpm))
    const stepsPerBeat = groove.stepsPerBar / 4
    const stepMs = (60 / clampedBpm / stepsPerBeat) * 1000

    this.running = true
    let stepIdx = 0
    let expectedAt = performance.now()

    const tick = () => {
      if (!this.running) return
      const hits = groove.pattern[stepIdx % groove.pattern.length] ?? []
      for (const hit of hits) {
        this.triggerHit(hit.voice, hit.velocity)
      }
      stepIdx++
      expectedAt += stepMs
      const delayMs = Math.max(6, expectedAt - performance.now())
      this.timerId = window.setTimeout(tick, delayMs)
    }

    tick()
  }

  stop(): void {
    this.running = false
    if (this.timerId !== null) {
      window.clearTimeout(this.timerId)
      this.timerId = null
    }
  }
}

export const drumEngine = new StudioDrumEngine()
