# Plan: "About me" portfolio: React + 3D career-road-trip platformer + AI chat

## Context
Nicolae wants a personal website for **recruiters and clients**: show work, make contact easy.
Decisions so far:
- A **React web app (Vite)**.
- A **3D platformer** in the spirit of nagyhunor.dev, themed as Nicolae's **career road trip** (Moldova → Romania → Belgium, with the real cars).
- **Automated accessibility checks** and a visible **"Fully responsive & accessible"** mark.
- An **AI chat that answers questions about Nicolae**. Its streaming backend comes later, so only the frontend and the API contract are built now.

Content comes from LinkedIn. Projects come later.

The repo (`GirbuNicolae/about-me`) holds only the **claude-pr** package (`scripts/ask-claude.sh`,
`.github/workflows/claude-task.yml`, `.github/workflows/claude.yml`, `docs/claude-pr.md`).
Feature work is driven through it: one `ask-claude.sh` task → one PR.

**Anti-goals:**
- A recruiter can't reach the CV or contact in about 10 s.
- The 3D game is the only way to read the content.
- The site is slow or broken on phones or older laptops.
- The accessibility mark is shown without checks backing it.
- The chat invents facts about Nicolae.

## Content source: LinkedIn
Profile: https://www.linkedin.com/in/nicolae-girbu/. It can't be fetched automatically: the host is outside
this environment's network, LinkedIn shows a login wall to bots, and its terms forbid scraping.
**Path:** Nicolae opens the profile, chooses **More → Save to PDF**, and commits the file as `content/Profile.pdf`
(or pastes the text). Claude reads it and fills `src/content.ts`: headline, about, experience (company, role,
dates, location, highlights), education and skills. The same file is the knowledge base for the AI chat.

## The game: "Career road trip" (3D platformer)
- **Tech:** React Three Fiber (`@react-three/fiber`), `@react-three/drei` (camera, text, loaders, performance helpers),
  `@react-three/rapier` (physics: jumping, collisions, driving), `zustand` (game state shared with the React UI).
- **Look:** a low-poly, toy-like diorama world with a third-person follow camera. Platforms float over the sky or sea,
  with soft lighting and stylised shadows.
- **Gameplay:** the player walks (and can jump) along **one continuous road**; invisible walls along every edge mean
  nobody can fall off. Each **employer is a checkpoint island** with its name in 3D text, and standing on it lets you
  open that job's panel. The car changes **at the point of the journey where it happened** (no marker in the world): the
  figure turns into the car with a short animation. Cars are **only shown as models on the road**: there is no text
  about cars anywhere on the site (no labels, status, toasts, or car lines in the timeline, panels or CV).

| Level | Segment | Vehicle |
|---|---|---|
| 1 · Moldova 🇲🇩 | Indrivo (first half) | on foot |
| | Indrivo (mid) | **VW Polo 2010 facelift, grey** |
| | Planeo | **VW Jetta Hybrid 2013, grey** |
| | Jivy Group | same Jetta |
| Border bridge ("Welcome to Romania") | | |
| 2 · Romania 🇷🇴 | start | **Renault Mégane 2010 estate (SW), dark blue** |
| | mid | **Lexus CT200h 2012, grey** |
| | end of Amdaris (2025) | **Hyundai Tucson 2021, black** |
| Border bridge ("Welcome to Belgium") | | |
| 3 · Belgium 🇧🇪 | Collibra → Impact Academies Bruxelles ("Now") | same Tucson, kept till now (Contact island at the finish) |

- Employers and dates come from the LinkedIn export (`content/Profile.pdf`); the exact segments live in `journey` in `src/content.ts`.
- The journey is **data-driven** (`journey` in `src/content.ts`), so a new job or car is a single data edit.
- **About** is the start island; **Contact** is the finish island.
- **Cars:** low-poly models in the right body style and colour (hatchback, sedan, estate, compact hybrid, SUV), built from
  primitives first so nothing needs downloading. They can be swapped later for CC0 or self-made `.glb` files in `public/models/`
  (Draco-compressed). No manufacturer logos.
- **Controls:** WASD or arrows to move, Space to jump, E or Enter to enter or open, and a "Fast travel" menu to jump to any checkpoint.
  Phones get an on-screen joystick and buttons.
- **Performance:**
  - The 3D chunk is lazy-loaded after the HTML page has painted.
  - Device pixel ratio is capped at 1.5, and drei `PerformanceMonitor` lowers quality on slow devices.
  - The scene budget is under 1.5 MB.
  - Without WebGL, or with "Save-Data" on, the site falls back to the timeline view.
- **Accessible mirror:** the canvas is `aria-hidden`. A real HTML **career timeline** (country → employer) and a
  section nav carry the same content, so nobody needs to play.

## AI chat ("Ask about Nicolae")
- **UI:** a floating "Ask me" button opens a chat drawer. In the game it's also a character or terminal on the start island.
  Built with `@ai-sdk/react` `useChat`, so it speaks the **AI SDK UI message stream protocol** and the future backend
  plugs straight in.
- **Contract (for the later backend):** `POST ${VITE_CHAT_API_URL}/chat`, body `{ messages: UIMessage[] }`, streamed response
  in AI SDK UI message stream format (SSE). The backend will ground its answers in `content.ts` and the LinkedIn text, refuse
  off-topic or private questions, and say "I don't know" rather than guess. It is documented in `docs/chat-api.md`.
- **Until the backend exists:** if `VITE_CHAT_API_URL` is unset, a **mock transport** streams canned answers token by token
  from a small FAQ in `content.ts` (role, stack, availability, location, contact). This keeps the UI and tests real,
  and a banner says "Preview: answers are pre-written".
- **Accessibility:**
  - Messages sit in an `aria-live="polite"` log, which announces each finished message rather than every token.
  - The input is labelled, Enter sends, and Esc closes.
  - A stop-generating button is available.
  - Suggested questions are shown as buttons.

## Approach (platform & quality)
- **Vite + React + TypeScript**, static build → **GitHub Pages** (the chat backend can later live on Vercel or similar).
- **Single content source:** `src/content.ts` feeds the game, panels, timeline, `/cv`, and the chat mock and knowledge base.
- **Accessibility by design (WCAG 2.2 AA):**
  - "Skip to CV" is the first focusable element.
  - Panels are `role="dialog"` with a focus trap, close on Esc, and return focus when closed.
  - `prefers-reduced-motion` gives a static camera, no shake and no particles, and opens in timeline view.
  - Contrast is at least 4.5:1, text resizes to 200%, content reflows at 320 px, and touch targets are at least 44 px.
- **Responsive:**
  - Desktop shows the game plus nav.
  - Tablet and phone open on a start card ("Play" / "View timeline" / "View CV") and use touch controls.
  - `/cv` is single-column and printable.
- **Mark:** a footer badge "♿ Fully responsive & accessible (WCAG 2.2 AA)" links to `/accessibility`. That page states:
  - the standard targeted;
  - the tested viewports, browsers and screen readers;
  - the date of the last automated run, injected at build;
  - how to report a problem.

  The claim is gated by CI.

## Repo changes needed for claude-pr
`claude-task.yml` only lets Claude edit files and run `npm test` / `npm run`, and a fresh checkout has no `node_modules`. So:
1. Add `actions/setup-node` and `npm ci` **before** the Claude step.
2. Add `npm run check` **after** Claude and before the commit, with the result appended to the PR body. Its PRs use
   `GITHUB_TOKEN`, so other workflows don't run on them (see `docs/claude-pr.md`).
3. Add `.github/workflows/ci.yml` (on push to the default branch and on human PRs): `npm ci`, `check`, `test:e2e` and Lighthouse CI.
4. Add `.github/workflows/pages.yml` to build and deploy `dist/` to GitHub Pages (Vite `base: '/about-me/'`).

## File layout (target)
```
package.json              scripts: dev, build, preview, lint, test, test:e2e, lhci, check
vite.config.ts            base path, manual chunk for three/r3f, vitest (jsdom)
eslint.config.js          + eslint-plugin-jsx-a11y (errors)
CLAUDE.md                 rules: content only in src/content.ts; a11y test per UI change; nothing canvas-only; 3D budget
content/Profile.pdf      LinkedIn export (Nicolae adds)
src/content.ts            profile, experience[], journey[], projects[], contact, chatFaq[]
src/App.tsx               routes: /, /timeline, /cv, /accessibility
src/game/World.tsx        <Canvas>, Physics, lights, camera, lazy-loaded
src/game/levels/          Moldova.tsx, Romania.tsx, Belgium.tsx, BorderBridge.tsx
src/game/player/          Walker.tsx, Vehicle.tsx, useControls.ts
src/game/vehicles/        polo.tsx, jetta.tsx, meganeSw.tsx, ct200h.tsx, tucson.tsx (primitive models)
src/game/Checkpoint.tsx   island + 3D sign + trigger → opens panel via zustand store
src/game/store.ts         zustand: current segment, vehicle, open panel, paused
src/chat/ChatDrawer.tsx   useChat UI, aria-live log, suggestions, stop button
src/chat/transport.ts     real transport (VITE_CHAT_API_URL) or mockTransport
docs/chat-api.md          backend contract for the later AI stream
src/components/           SkipLink, SectionNav, Timeline, Panel, TouchControls, StartCard, FastTravel, A11yBadge, Footer
src/pages/Cv.tsx, Timeline.tsx, Accessibility.tsx
src/**/*.test.tsx         Vitest + Testing Library + vitest-axe
e2e/a11y.spec.ts          axe on every route at 375/768/1280
e2e/game.spec.ts          keyboard play-through: all checkpoints, vehicle swaps, panels, fast travel
e2e/chat.spec.ts          open chat, ask a suggested question, streamed answer appears, keyboard-only
lighthouserc.json         a11y = 1.0 on all routes; perf ≥ 0.9 on /cv & /timeline, ≥ 0.75 on / (3D)
```

## Steps

### Workflow for every step: one branch, one PR, cleaned up after merge
- Each step is done on its own branch and **ends with a pull request into `main`**. A step isn't finished
  until its PR is open with `npm run check` green, and Claude never merges it.
  - Steps run through `scripts/ask-claude.sh` get their PR (branch `claude/task-<run id>`) from `claude-task.yml` automatically.
  - Steps done in an interactive Claude Code session (like step 1) push their branch and open the PR at the end.
  - The PR description lists what changed, the check results, and anything Nicolae has to do (files to add, settings).
- **Review the PR right after it's opened**, before handing it to Nicolae. The review covers:
  - correctness bugs;
  - the `CLAUDE.md` rules: content only in `src/content.ts`, nothing canvas-only, an a11y test per component, routes listed in
    `src/routes.ts`, the bundle budget, no manufacturer logos;
  - accessibility.

  Findings are posted on the PR as inline review comments ending with the "Generated by Claude Code" footer.
  - **Interactive steps:** confirmed bugs are fixed with follow-up commits on the same branch and `npm run check` is run
    again. The PR description gets a **Review** section listing what was found, what was fixed, and what was left for
    Nicolae and why.
  - **`ask-claude.sh` steps:** `claude-task.yml` runs a second Claude pass, "Review PR", that only comments. Nicolae
    replies `@claude fix …` on the PR to get fixes, which `claude.yml` handles.
  - Claude never approves or merges.
- Nicolae reviews and merges. The next step starts from the updated `main`.
- **Merged PR branches are deleted automatically:** Settings → General → **Automatically delete head branches** is on
  (`gh api -X PATCH repos/GirbuNicolae/about-me -F delete_branch_on_merge=true`). Branches from before the setting was turned on, or
  left behind by closed PRs, are cleaned up with `git push origin --delete <branch>` and `git fetch --prune`.

### 0. Prerequisites (Nicolae, once)
- Turn on **Automatically delete head branches** (see above).
- Merge the claude-pr files into the default branch.
- Install the Claude GitHub App.
- Set the `CLAUDE_CODE_OAUTH_TOKEN` or `ANTHROPIC_API_KEY` secret.
- Set Actions → Read & write and allow PR creation.
- Set Pages → Source: GitHub Actions.
- Commit the LinkedIn export (`content/Profile.pdf`) and the photo (`content/profile-picture.jpeg`). Done.

### 1. Scaffold (interactive Claude Code session; needs `npm install`)
- Vite React-TS app with the dependencies: three, @react-three/fiber, drei, rapier, zustand, react-router, ai, @ai-sdk/react,
  and the dev tools (eslint-plugin-jsx-a11y, vitest, testing-library, vitest-axe, playwright, @axe-core/playwright, @lhci/cli).
- Configs, `CLAUDE.md` and the workflow changes above.
- `npm run check` passes on an empty app. Ends with a PR into `main`.

### 2–10. Features (one `scripts/ask-claude.sh "…"` each → one PR; merge before the next)
2. **Content:** fill `src/content.ts` from `content/Profile.pdf`, including the `journey` table above; add `/cv`.
3. **Shell & a11y skeleton:** SkipLink, SectionNav, Timeline page, Panel dialog, Footer, routes, StartCard; tests.
4. **3D world base:** lazy `World.tsx`, physics, follow camera, Walker controller, the Moldova level platforms, the WebGL fallback.
   (First built on a separate `/play` page; step 5 made **Home the game**, see below.) Without WebGL or with Data Saver
   it shows the timeline/CV fallback.
5. **Checkpoints & panels:** Checkpoint islands driven by `journey`, the zustand store, panels opening from the game, FastTravel.
   Done with these decisions: **Home (`/`) is the game** (it loads straight away and takes keyboard focus; `/play` is gone),
   with a **Full screen** button. A panel opens with **E/Enter or an Open button** when you stand on an island (not
   automatically, so focus never jumps while you walk). Fast travel is a dialog. Island names are 3D text in a bundled
   font (`@fontsource/inter`, OFL). Levels were built leg by leg (`src/game/levels/built.ts`); since step 7 all of `journey` is.
   Home's Lighthouse performance is about 0.7 (the 3D world loads on arrival); a11y stays 1.0.
6. **Vehicles:** the five primitive car models, garage-pad swap animation and toast, driving physics on the road sections.
   Done with these decisions: a crossing is a **road** when you leave the island in a car, otherwise stepping stones
   (so cars never need to jump). A **garage pad** sits on each island where `journey` changes the ride; crossing it
   swaps the vehicle (both ways; changed in step 7, see below), with a pop animation (none with reduced motion), a visual toast and a "Ride:" status
   (`<output>`, announced). Car shapes per body style live in `src/game/vehicles/shapes.ts`; each car floats its model
   name. **Home fills the whole window**: the header and intro float over the game and the toolbar runs along the bottom.
7. **Romania & Belgium levels + border bridges:** level transitions and the finish island with Contact.
   Done with these decisions: the **whole journey is one world** (`buildWorld` in `src/game/levels/layout.ts`), so
   there is no loading between countries. Countries are joined by a long **border bridge** (a road, with kerbs) with a
   "Welcome to …" gate and flag at its middle; crossing it updates the toolbar status ("Romania 🇷🇴") and shows a
   "Welcome to …" toast. Each country's islands use its **flag colours** (`flagColours` in `content.ts`). The last island,
   **Finish**, has chequered flags and opens Contact. The sun follows the player so shadows reach the whole road.
   Also in step 7: **no falling and only road**. Stepping stones and respawning are gone; every crossing is a road, and
   invisible walls (4 m, well above a jump) run along the kerbs and round the islands (`islandWalls`, tested headless
   in `src/game/walls.test.ts`). **No garage pads**: the figure simply turns into the next car at the point of the
   journey where that car starts (`vehicleChanges` in the layout). **No text about cars at all**: the "Ride:" status,
   the "New ride" toast, the label floating over the car and the car lines in the timeline and panels are gone; the
   car models on the road are all there is. The toolbar shows the country only.
8. **Mobile & motion:** touch joystick, `prefers-reduced-motion`, PerformanceMonitor quality scaling, and the 3D budget check.
9. **AI chat (frontend):** ChatDrawer, `transport.ts` with the mock FAQ stream, the in-game chat terminal, `docs/chat-api.md`, e2e test.
10. **Accessibility statement & badge:** `/accessibility`, the badge, the build-time date, and Lighthouse CI thresholds in `ci.yml`.

Later:
- **Chat backend:** a streaming endpoint (e.g. a Vercel Function using the AI SDK with Claude) that follows `docs/chat-api.md`.
  Set `VITE_CHAT_API_URL` and the mock switches off.
- **Projects:** fill them in when ready.
- **Car models:** swap in `.glb` models.

## Verification
- `npm run check` = `eslint` (jsx-a11y errors fail the run), `vitest` (component axe tests), and `vite build` with a bundle-size check on the 3D chunk.
- `npm run test:e2e` (Playwright) checks:
  - zero axe violations on `/`, `/timeline`, `/cv` and `/accessibility` at 375, 768 and 1280 px;
  - no horizontal scroll at 320 px;
  - a keyboard-only play-through that reaches every checkpoint and sees each vehicle swap;
  - panel focus is trapped and then restored;
  - the chat streams a mock answer and is usable by keyboard only;
  - reduced-motion emulation opens the timeline;
  - WebGL disabled shows the fallback;
  - no console errors.
- `npm run lhci` enforces the thresholds in `lighthouserc.json`.
- Before launch, a manual pass with VoiceOver and NVDA, at 200% zoom, and on a real phone, recorded on `/accessibility`.
- After merge: the Pages deploy is green, the live URL loads, the game runs, the chat answers (mock) and the badge is visible.
