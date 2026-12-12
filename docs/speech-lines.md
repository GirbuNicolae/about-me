# Spoken lines: the recording script

The game speaks these lines when Sound is on (toolbar → **Sound**). Each plays once per visit and shows as a caption
while it plays:

- **intro:** at your first key press or tap in the game;
- **each stop:** as you get inside its building;
- **car:** by the first car you reach (keyboards only);
- **kiosk:** at the "Ask me" kiosk.

The text comes from `src/content.ts` (each stop's `speech` and the `speech` object), and that file wins: if a line
changes there, record it again. A line with no file plays nothing (and requests nothing), and its caption still shows. Add or replace a file, then
rebuild: the build links only the files that exist.

## Files
Put each original recording in `assets/speech/`, then run `npm run sounds` (needs ffmpeg). It writes the compressed copy
to `src/assets/speech/` under the name in the first column; a few recordings have shorter names, mapped in
`scripts/build-sounds.mjs` (`home` → `start`, `ai-stand` → `kiosk`…).

| File | Line |
|---|---|
| `intro.mp3` | Hi, I'm Nicolae, a senior frontend engineer in Brussels. This road is my career, from Moldova to Belgium. Walk along it, step into any building to read about that stop, or ask my AI assistant anything at the kiosk. |
| `start.mp3` | This is where it starts: Moldova, 1997. Every journey starts somewhere. Walk to the green spots to read a little more about me. |
| `cfb.mp3` | The College of Finance and Banking, 2013 to 2017: a professional bachelor's in Informatics. |
| `ase.mp3` | The Academy of Economic Studies of Moldova, 2016 to 2020: an honours bachelor's in Informatics, studied alongside my first job. |
| `indrivo.mp3` | INDRIVO, in Chișinău, 2017 to 2020. My first job: I built Drupal websites from scratch, then moved to the front end, building pixel-perfect interfaces in Vue.js. |
| `planeo.mp3` | planeo, 2020 to 2021: I refactored a large Magento shop step by step, with Vue.js and Nuxt. |
| `jivy-group.mp3` | Jivy Group, 2021: live casino games, built in React to work in every browser. |
| `it-school.mp3` | IT School in Romania, 2022 to 2023: I was a teacher there. I helped students learn programming, from HTML, CSS and JavaScript to React, so they could find a job in tech. |
| `amdaris.mp3` | Amdaris, in Timișoara: four years as a senior front end developer. I built the React and TypeScript front end of a recruitment CRM that replaced a twenty-year-old system. |
| `collibra.mp3` | Collibra, in Brussels. Here I learned to build for banks and regulated companies, where a blocking issue is never acceptable, and to work inside an enormous ecosystem of connected products and teams. |
| `impact-academies.mp3` | Impact Academies Bruxelles: what I'm building now. I co-founded an IT school for kids. It opened in April 2026, and has grown to 72 students in 12 classes in under eight months. |
| `finish.mp3` | You've reached the end of the road. Thanks for coming along! If you'd like to talk, my contact details are right here. |
| `car.mp3` | Want to go faster? Press E to hop in, and E again to get out and walk. |
| `kiosk.mp3` | This is my AI assistant. Ask it anything about my work: my experience, my skills, or what I'm doing now. Press E to start. |

## Recording
- **The voice:** your own (any quiet room and a phone or headset mic), or a text-to-speech service you choose. Use one
  voice for every line.
- **The format:** any MP3. `npm run sounds` makes it mono, 48 kbps, trimmed and loudness-matched. `npm run check` fails
  if the lines add up to more than 1 MB.
