# about-me

Nicolae Girbu's portfolio site for recruiters and clients: a React + Vite + TypeScript app with a 3D
"career road trip" platformer, a plain timeline/CV view, and an AI chat. The full plan, with its step list,
is in `docs/website-plan.md`. Read it before starting a step.

## Commands
- `npm run dev`: local dev server (http://localhost:5173/about-me/)
- `npm run check`: lint (oxlint + jsx-a11y) → unit/a11y tests (Vitest) → build + bundle budget. **Must pass before you finish.**
- `npm run test:e2e`: Playwright + axe at 375/768/1280 px (needs a built `dist/`)
- `npm run lhci`: Lighthouse (accessibility must be 100)

## Rules
1. **Content lives only in `src/content.ts`.** Never hard-code names, jobs, dates, cars or contact details in components.
   The game, panels, timeline, `/cv` and the chat all read from it.
2. **Nothing canvas-only.** Everything shown in the 3D game must also be reachable as real HTML (timeline, panels,
   `/cv`). The `<canvas>` is `aria-hidden`.
3. **Accessibility is part of "done"** (target WCAG 2.2 AA):
   - every new component or page gets a Vitest test that calls `axeViolations()` from `src/test/axe.ts` and expects `[]`;
   - every new route is added to `e2e/routes.ts`;
   - keyboard: everything works without a mouse, focus is visible, dialogs trap focus, Esc closes them and focus returns;
   - respect `prefers-reduced-motion`; contrast ≥ 4.5:1; touch targets ≥ 44px; no horizontal scroll at 320px.
4. **Performance:** the 3D world (three, @react-three/*) is loaded with `React.lazy`, never imported from the initial bundle.
   Budgets are enforced by `scripts/check-bundle.mjs` (initial JS ≤ 150 KB gzip, all JS ≤ 1.5 MB gzip). Cap DPR at 1.5.
5. **Cars:** low-poly models with the right body style and colour, labelled with the model name. No manufacturer logos.
6. **AI chat:** the frontend talks to `VITE_CHAT_API_URL` using the AI SDK UI message stream protocol (contract in
   `docs/chat-api.md`). With no URL set, it uses the mock transport and shows a "Preview" notice. Never invent facts about Nicolae.
7. Don't add dependencies in GitHub Actions tasks: `npm install` isn't available there. If a step needs a new package, say
   so in the PR description.
8. The site is served from `/about-me/` (Vite `base`). Use `import.meta.env.BASE_URL` for links to static files.

## Branches and pull requests
- Each step of `docs/website-plan.md` is one branch and **ends with a pull request into `main`**, with `npm run check`
  green and the result in the PR description. Never merge, and never push to `main` directly.
- Merged PR branches are deleted automatically (repo setting "Automatically delete head branches"). Start each new step
  from the latest `main`.

## Note on the claude-pr workflows
`.github/workflows/claude-task.yml` and `claude.yml` came from the claude-pr package and have small
about-me additions (marked `# about-me:`): Node setup, `npm ci`, and running `npm run check` before the PR is opened.
Re-running claude-pr's `install.sh` would overwrite them, so re-apply those steps after updating.
