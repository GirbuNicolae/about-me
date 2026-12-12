// The recorded effects (src/assets/sounds/fx-<name>.mp3, made from assets/effects by `npm run sounds`): their URLs, and loading
// them into the audio context. Until one has loaded (or if it fails) the engine uses its synthesized sound instead.

export type SampleName = 'day' | 'night' | 'construction' | 'car' | 'car-rev' | 'achievement'

const urls = import.meta.glob<string>('../assets/sounds/*.mp3', { eager: true, query: '?url', import: 'default' })

/** The URL of an effect's file, or undefined if there is none. */
export const sampleUrl = (name: SampleName): string | undefined => urls[`../assets/sounds/fx-${name}.mp3`]

export const SAMPLE_NAMES: SampleName[] = ['day', 'night', 'construction', 'car', 'car-rev', 'achievement']

/** Loads every effect into `ctx`, calling `ready` with each one as it is decoded. */
export function loadSamples(ctx: BaseAudioContext, ready: (name: SampleName, buffer: AudioBuffer) => void) {
  for (const name of SAMPLE_NAMES) {
    const url = sampleUrl(name)
    if (!url) continue
    fetch(url)
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(r.statusText))))
      .then((data) => ctx.decodeAudioData(data))
      .then((buffer) => ready(name, buffer))
      .catch(() => {
        // Keeps the synthesized sound.
      })
  }
}
