// The game's sounds, made in the browser with Web Audio: no audio files. Each sound is a few oscillators or a burst
// of noise through a filter and a quick volume envelope. Loaded (as its own chunk) the first time sound is turned on.
import { type Ambience, chimeNotes, engineVoice } from './params.ts'

export interface SoundEngine {
  resume(): void
  suspend(): void
  step(indoors: boolean): void
  /** The car's hum: speed in m/s, or null on foot (it fades out). */
  engine(speed: number | null): void
  carDoor(): void
  buildingDoor(): void
  chime(last: boolean): void
  ambience(mode: Ambience, office?: boolean): void
  tick(): void
}

const silent: SoundEngine = {
  resume() {},
  suspend() {},
  step() {},
  engine() {},
  carDoor() {},
  buildingDoor() {},
  chime() {},
  ambience() {},
  tick() {},
}

export function createSoundEngine(): SoundEngine {
  const Ctx = typeof window === 'undefined' ? undefined : (window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext)
  if (!Ctx) return silent
  const ctx = new Ctx()
  const master = ctx.createGain()
  master.gain.value = 0.5
  const comp = ctx.createDynamicsCompressor()
  master.connect(comp).connect(ctx.destination)

  // Two seconds of white noise, shared by every noisy sound.
  const noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
  const data = noise.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1

  const now = () => ctx.currentTime
  /** A gain that rises to `peak` in `attack` s and dies away over `decay` s, from `at`. */
  function envelope(peak: number, attack: number, decay: number, at = now(), into: AudioNode = master) {
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, at)
    g.gain.exponentialRampToValueAtTime(peak, at + attack)
    g.gain.exponentialRampToValueAtTime(0.0001, at + attack + decay)
    g.connect(into)
    return g
  }
  function burst(filter: BiquadFilterType, freq: number, q: number, peak: number, attack: number, decay: number, at = now(), into: AudioNode = master) {
    const src = ctx.createBufferSource()
    src.buffer = noise
    src.playbackRate.value = 0.8 + Math.random() * 0.4
    const f = ctx.createBiquadFilter()
    f.type = filter
    f.frequency.value = freq
    f.Q.value = q
    src.connect(f).connect(envelope(peak, attack, decay, at, into))
    src.start(at, Math.random() * 1.5, attack + decay + 0.05)
    return f
  }
  function tone(type: OscillatorType, freq: number, peak: number, attack: number, decay: number, at = now(), into: AudioNode = master, glideTo?: number) {
    const o = ctx.createOscillator()
    o.type = type
    o.frequency.setValueAtTime(freq, at)
    if (glideTo) o.frequency.exponentialRampToValueAtTime(glideTo, at + attack + decay)
    o.connect(envelope(peak, attack, decay, at, into))
    o.start(at)
    o.stop(at + attack + decay + 0.05)
  }

  // The car's hum: two detuned low oscillators through a lowpass, always running while sound is on, its level following the car.
  let hum: { level: GainNode; oscs: OscillatorNode[]; filter: BiquadFilterNode } | null = null
  function ensureHum() {
    if (hum) return hum
    const level = ctx.createGain()
    level.gain.value = 0
    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = 380
    filter.connect(level).connect(master)
    const oscs = (['sawtooth', 'square'] as const).map((type, i) => {
      const o = ctx.createOscillator()
      o.type = type
      o.frequency.value = 50 * (i ? 1.01 : 1)
      const g = ctx.createGain()
      g.gain.value = i ? 0.35 : 0.6
      o.connect(g).connect(filter)
      o.start()
      return o
    })
    hum = { level, oscs, filter }
    return hum
  }

  // Ambience: loops that crossfade, and little events (birds, crickets, keys) scheduled on a timer.
  const bed = ctx.createGain()
  bed.gain.value = 0
  bed.connect(master)
  let breeze: AudioBufferSourceNode | null = null
  const breezeFilter = ctx.createBiquadFilter()
  breezeFilter.type = 'bandpass'
  breezeFilter.Q.value = 0.6
  const breezeGain = ctx.createGain()
  breezeFilter.connect(breezeGain).connect(bed)
  let mode: Ambience = 'off'
  let office = false
  let timer: ReturnType<typeof setTimeout> | null = null
  function startBreeze() {
    if (breeze) return
    breeze = ctx.createBufferSource()
    breeze.buffer = noise
    breeze.loop = true
    breeze.connect(breezeFilter)
    breeze.start()
  }
  function events() {
    timer = null
    if (ctx.state !== 'running' || mode === 'off') return
    const at = now() + 0.05
    if (mode === 'day') {
      // A bird: two or three quick chirps, gliding.
      const base = 2200 + Math.random() * 1600
      for (let i = 0, n = 2 + Math.floor(Math.random() * 2); i < n; i++) tone('sine', base, 0.05, 0.01, 0.09, at + i * 0.13, bed, base * 1.35)
      // The breeze swells and falls.
      breezeFilter.frequency.setTargetAtTime(500 + Math.random() * 500, at, 1.5)
    } else if (mode === 'night') {
      // A cricket: a few fast pulses of a high note.
      const f = 4200 + Math.random() * 600
      for (let i = 0; i < 4; i++) tone('sine', f, 0.025, 0.004, 0.03, at + i * 0.055, bed)
    } else if (mode === 'room' && office) {
      // Someone typing: a few soft clicks.
      for (let i = 0, n = 3 + Math.floor(Math.random() * 5); i < n; i++) burst('highpass', 2500, 1, 0.03, 0.002, 0.03, at + i * (0.08 + Math.random() * 0.1), bed)
    }
    const wait = mode === 'night' ? 600 + Math.random() * 1200 : mode === 'room' ? 900 + Math.random() * 2500 : 1800 + Math.random() * 4000
    timer = setTimeout(events, wait)
  }

  return {
    resume() {
      void ctx.resume().then(() => {
        if (!timer && mode !== 'off') timer = setTimeout(events, 500)
      })
    },
    suspend() {
      if (timer) clearTimeout(timer)
      timer = null
      void ctx.suspend()
    },
    step(indoors) {
      // A footfall: a short, low thud of filtered noise (softer and brighter on a floor indoors).
      const vary = 0.85 + Math.random() * 0.3
      burst('bandpass', (indoors ? 900 : 520) * vary, 1.2, indoors ? 0.18 : 0.28, 0.004, 0.09)
    },
    engine(speed) {
      const h = ensureHum()
      const t = now()
      if (speed === null) {
        h.level.gain.setTargetAtTime(0, t, 0.25)
        return
      }
      const { pitch, level } = engineVoice(speed)
      h.oscs.forEach((o, i) => o.frequency.setTargetAtTime(pitch * (i ? 1.01 : 1), t, 0.15))
      h.filter.frequency.setTargetAtTime(260 + pitch * 3, t, 0.2)
      h.level.gain.setTargetAtTime(level, t, 0.2)
    },
    carDoor() {
      // A car door: a dull thump and the latch.
      const t = now()
      tone('sine', 110, 0.5, 0.005, 0.18, t, master, 60)
      burst('lowpass', 700, 0.8, 0.35, 0.003, 0.12, t)
      burst('highpass', 3000, 2, 0.12, 0.002, 0.04, t + 0.06)
    },
    buildingDoor() {
      // A door: a soft whoosh of air and a latch click.
      const t = now()
      const f = burst('bandpass', 400, 0.7, 0.16, 0.15, 0.45, t)
      f.frequency.exponentialRampToValueAtTime(1400, t + 0.5)
      burst('highpass', 2600, 3, 0.14, 0.002, 0.05, t + 0.42)
    },
    chime(last) {
      const t = now()
      chimeNotes(last).forEach((f, i) => {
        tone('sine', f, 0.18, 0.008, last ? 0.9 : 0.7, t + i * (last ? 0.09 : 0.12))
        tone('sine', f * 2, 0.04, 0.008, 0.4, t + i * (last ? 0.09 : 0.12))
      })
    },
    ambience(next, isOffice = false) {
      office = isOffice
      if (next === mode) return
      mode = next
      const t = now()
      if (next === 'off') {
        bed.gain.setTargetAtTime(0, t, 0.4)
        return
      }
      startBreeze()
      // Outdoors a breeze; indoors a low room tone (the same noise, filtered low and quiet).
      breezeFilter.frequency.setTargetAtTime(next === 'room' ? 160 : next === 'night' ? 420 : 700, t, 0.5)
      breezeGain.gain.setTargetAtTime(next === 'room' ? 0.05 : next === 'night' ? 0.05 : 0.07, t, 0.5)
      bed.gain.setTargetAtTime(1, t, 0.6)
      if (!timer) timer = setTimeout(events, 800)
    },
    tick() {
      tone('triangle', 1800, 0.06, 0.002, 0.035)
    },
  }
}
