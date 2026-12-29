// Makes the game's sound files small enough to ship (run with `npm run sounds`; needs ffmpeg on the PATH).
// The recordings in assets/ are the originals (committed, never served); this writes compressed copies into
// src/assets/speech and src/assets/sounds, which the build links. Run it again after replacing a recording.
import { execFileSync } from 'node:child_process'
import { mkdirSync, readdirSync, rmSync } from 'node:fs'
import { basename, join } from 'node:path'

const SPEECH_IN = 'assets/speech'
const SPEECH_OUT = 'src/assets/speech'
const EFFECTS_IN = 'assets/effects'
const EFFECTS_OUT = 'src/assets/sounds'

/** Recording names that differ from the line's key in content.ts (a stop's id, or intro/car/kiosk). */
const SPEECH_KEYS = { home: 'start', cfbc: 'cfb', asem: 'ase', jivy: 'jivy-group', itschool: 'it-school', impact: 'impact-academies', 'ai-stand': 'kiosk' }

const ffmpeg = (...args) => execFileSync('ffmpeg', ['-v', 'error', '-y', ...args], { stdio: 'inherit' })
const mono = (kbps) => ['-ac', '1', '-ar', '44100', '-c:a', 'libmp3lame', '-b:a', `${kbps}k`]
const LOUD = 'loudnorm=I=-16:TP=-1.5:LRA=11'

/**
 * A seamless loop of `length` s from `from` s on: the stretch just after the loop is faded in over its start, so
 * the end runs straight on into the beginning.
 */
function loop(input, output, from, length, fade = 2, kbps = 64) {
  const part = (start, seconds) => ['-ss', String(start), '-t', String(seconds), '-i', input]
  const graph = [
    `[0:a]afade=t=in:d=${fade}[head]`,
    `[1:a]afade=t=out:d=${fade}[tail]`,
    '[head][tail]amix=inputs=2:normalize=0[joined]',
    `[joined][2:a]concat=n=2:v=0:a=1,${LOUD}[out]`,
  ].join(';')
  ffmpeg(...part(from, fade), ...part(from + length, fade), ...part(from + fade, length - fade), '-filter_complex', graph, '-map', '[out]', ...mono(kbps), output)
}

for (const dir of [SPEECH_OUT, EFFECTS_OUT]) {
  rmSync(dir, { recursive: true, force: true })
  mkdirSync(dir, { recursive: true })
}

// The spoken lines: mono, 48 kbps, silence trimmed at both ends, all at the same loudness.
for (const file of readdirSync(SPEECH_IN).filter((f) => f.endsWith('.mp3'))) {
  const name = basename(file, '.mp3')
  const key = SPEECH_KEYS[name] ?? name
  const trim = 'silenceremove=start_periods=1:start_threshold=-50dB,areverse,silenceremove=start_periods=1:start_threshold=-50dB,areverse'
  ffmpeg('-i', join(SPEECH_IN, file), '-af', `${trim},${LOUD}`, ...mono(48), join(SPEECH_OUT, `${key}.mp3`))
}

// The effects. Ambience loops are cut from a steady stretch of each recording.
const fx = (name) => join(EFFECTS_IN, name)
// Named fx-… so the build (and its size check) tells them apart from the spoken lines.
const out = (name) => join(EFFECTS_OUT, `fx-${name}`)
loop(fx('day-birds.mp3'), out('day.mp3'), 60, 40)
loop(fx('night.mp3'), out('night.mp3'), 0, 24)
loop(fx('construction site.mp3'), out('construction.mp3'), 2, 20)
// The car: start (0-1.7 s), idle (2.2-6.3 s) and a rev, cut apart by the game (src/audio/samples.ts).
ffmpeg('-i', fx('car-start-idle-and-rev.mp3'), '-af', LOUD, ...mono(80), out('car.mp3'))
ffmpeg('-i', fx('car-rev.mp3'), '-af', LOUD, ...mono(80), out('car-rev.mp3'))
ffmpeg('-i', fx('achievement.mp3'), '-af', LOUD, ...mono(80), out('achievement.mp3'))
console.log('Sounds written to', SPEECH_OUT, 'and', EFFECTS_OUT)
