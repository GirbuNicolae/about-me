# about-me

**Live site: [about-me-one-khaki.vercel.app](https://about-me-one-khaki.vercel.app)**

There is also a copy on GitHub Pages: [girbunicolae.github.io/about-me](https://girbunicolae.github.io/about-me/).

This is Nicolae Girbu's portfolio site, written for recruiters and clients. It has three views:

- **Career road trip.** A 3D platformer where you walk down one road from Moldova to Romania to Belgium and stop at a bus stop for each job.
- **Timeline / CV.** The same content as plain HTML, at `/cv`.
- **AI chat.** Ask questions about Nicolae's experience.

It is built with React, Vite and TypeScript, and the 3D view uses React Three Fiber and Rapier. The target is WCAG 2.2 AA, and automated checks back it up.

## Development

```bash
npm ci
```

```bash
npm run dev      # http://localhost:5173/about-me/
```

```bash
npm run check    # lint, unit + a11y tests, build and bundle budget
```

```bash
npm run test:e2e # Playwright + axe at 375/768/1280 px (needs a built dist/)
```

All site content is in `src/content.ts`. The project plan is in [`docs/website-plan.md`](docs/website-plan.md), the chat backend contract is in [`docs/chat-api.md`](docs/chat-api.md), and the contributor rules are in [`CLAUDE.md`](CLAUDE.md).

## Deployment

- **Vercel** builds every push to `main` and serves the site from `/`.
- **GitHub Pages** builds it with `.github/workflows/pages.yml` and serves it from `/about-me/`.
