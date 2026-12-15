// src/utils/drums.ts
//
// Studio Acoustic Drum Kit Web Audio Engine + 7 Genre-Matched Grooves.
// Zero external sample dependencies — synthesizes punchy rock/metal/funk/jazz
// acoustic drums (kick + beater transient, snare + ghost notes, metallic hi-hat,
// ride cymbal, crash/china, and rack/floor toms) through a dedicated drum bus
// compressor & subtle studio room reverb, locked sample-accurately to any BPM.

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
  | 'crash'
  | 'tom_hi'
  | 'tom_lo'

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

class StudioDrumEngine {
  private ctx: AudioContext | null = null
  private drumBus: GainNode | null = null
  private noiseBuffer: AudioBuffer | null = null
  private timerId: number | null = null
  private running = false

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
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume()
    }
    return this.ctx
  }

  private initDrumBus(ctx: AudioContext): void {
    const bus = ctx.createGain()
    bus.gain.value = 0.82

    // Punchy studio drum-bus glue compressor
    const comp = ctx.createDynamicsCompressor()
    comp.threshold.value = -14
    comp.knee.value = 8
    comp.ratio.value = 4.5
    comp.attack.value = 0.008
    comp.release.value = 0.11

    // Short tight drum room ambience
    const roomLen = Math.floor(ctx.sampleRate * 0.28)
    const roomIr = ctx.createBuffer(2, roomLen, ctx.sampleRate)
    for (let ch = 0; ch < 2; ch++) {
      const rand = mulberry32(ch === 0 ? 4409 : 7717)
      const data = roomIr.getChannelData(ch)
      let lp = 0
      for (let i = 0; i < roomLen; i++) {
        const env = Math.pow(1 - i / roomLen, 3.0)
        lp = lp * 0.65 + (rand() * 2 - 1) * 0.35
        data[i] = lp * env * 0.28
      }
    }
    const room = ctx.createConvolver()
    room.buffer = roomIr
    const roomGain = ctx.createGain()
    roomGain.gain.value = 0.22

    bus.connect(comp)
    bus.connect(room)
    room.connect(roomGain)
    roomGain.connect(comp)
    comp.connect(ctx.destination)

    this.drumBus = bus

    // Reusable 0.6s noise buffer for snare wires & cymbal wash
    const nLen = Math.floor(ctx.sampleRate * 0.6)
    const nb = ctx.createBuffer(1, nLen, ctx.sampleRate)
    const nd = nb.getChannelData(0)
    const rand = mulberry32(5150)
    for (let i = 0; i < nLen; i++) {
      nd[i] = rand() * 2 - 1
    }
    this.noiseBuffer = nb
  }

  triggerHit(voice: DrumVoice, velocity = 0.9, when?: number): void {
    const ctx = this.ensureContext()
    if (!ctx || !this.drumBus || !this.noiseBuffer) return

    const now = when ?? ctx.currentTime
    const v = Math.max(0.05, Math.min(1, velocity))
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

    if (voice === 'tom_hi' || voice === 'tom_lo') {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      const startHz = voice === 'tom_hi' ? 165 : 112
      const endHz = voice === 'tom_hi' ? 98 : 66
      osc.frequency.setValueAtTime(startHz, now)
      osc.frequency.exponentialRampToValueAtTime(endHz, now + 0.14)
      gain.gain.setValueAtTime(0.0001, now)
      gain.gain.linearRampToValueAtTime(0.68 * v, now + 0.003)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24)
      osc.connect(gain)
      gain.connect(dest)
      osc.start(now)
      osc.stop(now + 0.26)
      return
    }

    // Metallic Cymbals (hi-hat closed/open/pedal, ride, crash)
    const isCrash = voice === 'crash'
    const isRide = voice === 'ride'
    const isOpenHat = voice === 'hihat_open'
    const isPedal = voice === 'hihat_pedal'

    const decay = isCrash
      ? 0.52
      : isRide
        ? 0.34
        : isOpenHat
          ? 0.21
          : isPedal
            ? 0.055
            : 0.042

    const noise = ctx.createBufferSource()
    noise.buffer = this.noiseBuffer

    const hp = ctx.createBiquadFilter()
    hp.type = 'highpass'
    hp.frequency.value = isCrash ? 3800 : isRide ? 5200 : 6800

    const bp = ctx.createBiquadFilter()
    bp.type = 'bandpass'
    bp.frequency.value = isCrash ? 5600 : isRide ? 6400 : 9200
    bp.Q.value = isRide ? 2.2 : 0.9

    const cg = ctx.createGain()
    const level = isCrash ? 0.44 : isRide ? 0.34 : isOpenHat ? 0.32 : 0.26
    cg.gain.setValueAtTime(0.0001, now)
    cg.gain.linearRampToValueAtTime(level * v, now + 0.002)
    cg.gain.exponentialRampToValueAtTime(0.0001, now + decay)

    noise.connect(hp)
    hp.connect(bp)
    bp.connect(cg)
    cg.connect(dest)
    noise.start(now)
    noise.stop(now + decay + 0.02)

    // Subtle metallic bell ping on Ride & Crash
    if (isRide || isCrash) {
      const bell = ctx.createOscillator()
      const bellGain = ctx.createGain()
      bell.type = 'triangle'
      bell.frequency.setValueAtTime(isRide ? 2760 : 1920, now)
      bellGain.gain.setValueAtTime(0.0001, now)
      bellGain.gain.linearRampToValueAtTime(
        (isRide ? 0.09 : 0.06) * v,
        now + 0.002,
      )
      bellGain.gain.exponentialRampToValueAtTime(
        0.0001,
        now + (isRide ? 0.16 : 0.12),
      )
      bell.connect(bellGain)
      bellGain.connect(dest)
      bell.start(now)
      bell.stop(now + 0.18)
    }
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
