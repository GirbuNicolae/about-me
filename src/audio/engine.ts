// The game's sounds, with Web Audio. The recorded effects (the car, day and night outdoors, the construction site,
// the last spot in a room) load in the background; the rest, and each recording until it has loaded, are made in the
// browser: a few oscillators or a burst of noise through a filter and a quick volume envelope. This module is its
// own chunk, loaded the first time sound is turned on.
import { type Ambience, CAR_PARTS, chimeNotes, engineLevel, engineRate, engineVoice, PULL_AWAY } from './params.ts'
import { loadSamples, type SampleName } from './samples.ts'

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
  /** The construction site's noise, 0 (silent) to 1. */
  construction(level: number): void
  tick(): void
  /** The recorded effects decoded so far, with their lengths in seconds (for tests). */
  loaded(): Partial<Record<SampleName, number>>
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
  construction() {},
  tick() {},
  loaded: () => ({}),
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

  // The recordings, as they load.
  const samples: Partial<Record<SampleName, AudioBuffer>> = {}
  loadSamples(ctx, (name, buffer) => {
    samples[name] = buffer
    // An ambience that was waiting for its recording switches over.
    if ((name === 'day' || name === 'night') && mode === name) {
      setBedLoop(name)
      breezeGain.gain.setTargetAtTime(0, now(), 0.5)
    }
  })
  /** Plays (part of) a recording once, at `gain`, from `at`. */
  function play(name: SampleName, gain: number, offset = 0, duration?: number, at = now()): AudioBufferSourceNode | null {
    const buffer = samples[name]
    if (!buffer) return null
    const src = ctx.createBufferSource()
    src.buffer = buffer
    const g = ctx.createGain()
    g.gain.value = gain
    src.connect(g).connect(master)
    src.start(at, offset, duration)
    return src
  }
  /** A recording looping from `loopStart` to `loopEnd` (the whole of it by default) into a gain node, silent at first. */
  function looping(name: SampleName, into: AudioNode, loopStart = 0, loopEnd = 0, at = now()) {
    const src = ctx.createBufferSource()
    src.buffer = samples[name]!
    src.loop = true
    src.loopStart = loopStart
    src.loopEnd = loopEnd
    const g = ctx.createGain()
    g.gain.value = 0
    src.connect(g).connect(into)
    src.start(at, loopStart)
    return { src, gain: g }
  }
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

  // The recorded car: the starter, then its idle looping, faster and louder with speed; a rev as it pulls away.
  let car: { src: AudioBufferSourceNode; gain: GainNode; starter: AudioBufferSourceNode | null } | null = null
  let slowAt = -Infinity
  let revAt = -Infinity
  function sampledEngine(speed: number | null) {
    const t = now()
    if (speed === null) {
      if (car) {
        const { src, gain, starter } = car
        gain.gain.setTargetAtTime(0, t, 0.1)
        src.stop(t + 0.6)
        // Getting out while it is still starting: the starter stops too.
        starter?.stop(t + 0.05)
        car = null
      }
      return
    }
    if (!car) {
      const [from, to] = CAR_PARTS.start
      const starter = play('car', 0.6, from, to - from, t)
      car = { ...looping('car', master, CAR_PARTS.idle[0], CAR_PARTS.idle[1], t + (to - from) - 0.25), starter }
      car.gain.gain.setTargetAtTime(engineLevel(0), t + (to - from) - 0.25, 0.1)
      slowAt = t
      return
    }
    car.src.playbackRate.setTargetAtTime(engineRate(speed), t, 0.25)
    car.gain.gain.setTargetAtTime(engineLevel(speed), t, 0.25)
    if (speed < PULL_AWAY.slow) slowAt = t
    else if (speed > PULL_AWAY.fast && t - slowAt < PULL_AWAY.within && t - revAt > PULL_AWAY.every) {
      revAt = t
      play('car-rev', 0.45)
    }
  }

  // The construction site's noise, looping once you first come near.
  let site: { src: AudioBufferSourceNode; gain: GainNode } | null = null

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
  // Outdoors, the recorded day or night loop (once loaded), crossfading as it changes.
  let bedLoop: { name: SampleName; src: AudioBufferSourceNode; gain: GainNode } | null = null
  function setBedLoop(name: 'day' | 'night' | null) {
    if (bedLoop?.name === name) return
    const t = now()
    if (bedLoop) {
      bedLoop.gain.gain.setTargetAtTime(0, t, 0.6)
      bedLoop.src.stop(t + 3)
      bedLoop = null
    }
    if (!name || !samples[name]) return
    const { src, gain } = looping(name, master)
    gain.gain.setTargetAtTime(name === 'day' ? 0.5 : 0.45, t, 0.8)
    bedLoop = { name, src, gain }
  }
  /** Outdoors with its recording loaded: the synth's birds, crickets and breeze give way to it. */
  const recorded = () => (mode === 'day' || mode === 'night') && samples[mode] !== undefined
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
    if (recorded()) {
      timer = setTimeout(events, 2000)
      return
    }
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
      if (samples.car) {
        // The recording arrived while the synth hum was playing: hush it for good.
        if (hum) hum.level.gain.setTargetAtTime(0, now(), 0.2)
        sampledEngine(speed)
        return
      }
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
      if (last && play('achievement', 0.7)) return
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
      setBedLoop(next === 'day' || next === 'night' ? next : null)
      if (next === 'off') {
        bed.gain.setTargetAtTime(0, t, 0.4)
        return
      }
      startBreeze()
      // Outdoors a breeze; indoors a low room tone (the same noise, filtered low and quiet).
      breezeFilter.frequency.setTargetAtTime(next === 'room' ? 160 : next === 'night' ? 420 : 700, t, 0.5)
      breezeGain.gain.setTargetAtTime(next === 'room' ? 0.05 : recorded() ? 0 : next === 'night' ? 0.05 : 0.07, t, 0.5)
      bed.gain.setTargetAtTime(1, t, 0.6)
      if (!timer) timer = setTimeout(events, 800)
    },
    construction(level) {
      if (!samples.construction || (!site && level <= 0)) return
      site ??= looping('construction', master)
      site.gain.gain.setTargetAtTime(level * 0.6, now(), 0.3)
    },
    tick() {
      tone('triangle', 1800, 0.06, 0.002, 0.035)
    },
    loaded() {
      return Object.fromEntries(Object.entries(samples).map(([name, b]) => [name, Math.round(b.duration * 10) / 10]))
    },
  }
}
