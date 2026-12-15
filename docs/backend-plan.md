# Plan: Python backend for the chat (and, later, an auth layer)

The site is static (GitHub Pages, and Vercel). Its chat already speaks the **AI SDK UI message stream protocol** and
falls back to a mock while `VITE_CHAT_API_URL` is unset (`src/chat/transport.ts`). This plan builds the backend that
contract describes (`docs/chat-api.md`) in **Python**, then, for practice, a small database and an auth layer on top.

Nicolae writes the backend himself to learn Python and AI: the lesson-by-lesson guide is `docs/backend-learning-plan.md`.

Goal order: **the streaming chat first** (steps B1–B6), persistence and auth last (B7–B9). Each step is one branch
and one PR into `main`, as in `docs/website-plan.md`.

## Technology choices

| Concern | Choice | Why |
|---|---|---|
| Language / runtime | **Python 3.13** | Current, fast enough, good typing. |
| Project & deps | **uv** (`pyproject.toml` + `uv.lock`) | One fast tool for venv, lockfile, running scripts; CI-friendly. |
| Web framework | **FastAPI** (on Starlette) + **Uvicorn** | Async, Pydantic validation built in, `StreamingResponse` for SSE, OpenAPI docs for free. |
| Validation / config | **Pydantic v2** + **pydantic-settings** | Typed request models for `UIMessage`; env-based settings (`ANTHROPIC_API_KEY`, `ALLOWED_ORIGINS`, …). |
| LLM | **Anthropic Python SDK** (`anthropic`, `AsyncAnthropic`) with **Claude Opus 5.5** (`claude-opus-5-5`), `effort: "low"` | Official SDK, async streaming (`messages.stream(...).text_stream`). Low effort suits short chat answers; the model id is a setting, so it can be changed without code. |
| LLM, self-hosted option | **Ollama** on your own server (Python `ollama` package, `AsyncClient.chat(..., stream=True)`) with a small model, e.g. a 3–4B instruct model such as Qwen3 4B, Llama 3.2 3B or Gemma 3 4B (pick by the evals in B5) | No per-token bill and good practice running a server. Trade-offs: small models invent facts more easily (the chat must not), answer more slowly on a CPU-only server, and need a VPS with about 4–8 GB RAM. Ollama cannot run on Vercel Functions. |
| Streaming | Hand-written **UI message stream encoder** over `StreamingResponse` (`text/event-stream`) | The protocol is small (`start`, `text-start`, `text-delta`, `text-end`, `finish`, `error`, `[DONE]`); writing it yourself is the main learning point and keeps deps light. (`sse-starlette` is an option if pings/keep-alives are wanted.) |
| Rate limiting | In-memory limiter first (**limits** / **slowapi**), **Redis** (Upstash) when deployed on serverless | Per-IP limit plus a global daily cap protects the API bill. |
| Lint / types | **Ruff** (lint + format) + **Pyright** (strict on `app/`) | Same "check must pass" discipline as `npm run check`. |
| Tests | **pytest**, **pytest-asyncio**, **httpx** `AsyncClient` (ASGI transport) | Contract tests against the SSE output without a network; the LLM is a swappable interface with a fake in tests. |
| Hosting | **Vercel Python Function** (FastAPI is supported; same platform as the site) — or **Google Cloud Run** with a Dockerfile | Vercel: no servers, same dashboard, can sit on the same domain (useful for auth cookies later). Cloud Run: plain container, easy to move. Decide in B6. |
| Later: DB | **PostgreSQL** (Neon) + **SQLAlchemy 2.0** (async) + **Alembic** migrations | Standard, typed, migrations in git. |
| Later: auth | **pwdlib** (Argon2) for passwords, **PyJWT** for short-lived access tokens, rotating refresh tokens in an `HttpOnly` cookie; optional **Authlib** for "Sign in with GitHub" | Built by hand on purpose (for the experience) instead of a turnkey library like `fastapi-users`. |

## Where it lives

A `backend/` folder in this repo (one repo, so the knowledge export and the contract stay in step with the site):

```
backend/
  pyproject.toml  uv.lock  README.md
  app/
    main.py          FastAPI app, CORS, routes (/health, /chat)
    settings.py      pydantic-settings
    protocol.py      UIMessage models (request) + UI message stream encoder (response)
    llm.py           LLM interface: ClaudeLLM (real) and FakeLLM (tests, local dev without a key)
    prompt.py        system prompt built from knowledge.json
    limits.py        rate limiting / budget
    knowledge.json   generated from src/content.ts (committed)
  tests/
    test_protocol.py test_chat_contract.py test_cors.py test_limits.py
  evals/             a few real questions with expected behaviour (run by hand; they cost money)
scripts/export-knowledge.ts   content.ts → backend/app/knowledge.json
```

**Single content source stays true** (rule 1 in `CLAUDE.md`): the backend never hard-codes facts. `export-knowledge.ts`
imports `src/content.ts` (Node runs `.ts` scripts already, see `npm run og`) and writes the profile, experience,
education, skills, journey notes and FAQ to JSON. CI fails if the committed JSON is out of date.

## How a request flows

1. `POST /chat` with `{ id, messages: UIMessage[], trigger }` → Pydantic validates: roles `user`/`assistant`, only
   `text` parts, last message from the user, ≤ 500 characters per user message, ≤ 20 messages.
2. Rate limit by IP (and global daily cap). Over the limit → `429` (the chat shows its error message).
3. Convert `UIMessage[]` → Anthropic `messages` (join text parts). System prompt = the rules from `docs/chat-api.md`
   (only facts from the knowledge, say "I don't know", refuse private/off-topic, third person, the question's
   language, never print the email) + `knowledge.json`, marked with `cache_control` so repeated visits reuse it.
4. Stream from Claude and translate on the fly:

   ```python
   async def ui_stream(messages):
       yield sse({"type": "start", "messageId": new_id()})
       yield sse({"type": "text-start", "id": "t1"})
       async with client.messages.stream(
           model=settings.model, max_tokens=2048,
           system=[{"type": "text", "text": SYSTEM, "cache_control": {"type": "ephemeral"}}],
           output_config={"effort": "low"},
           messages=messages,
       ) as stream:
           async for text in stream.text_stream:
               yield sse({"type": "text-delta", "id": "t1", "delta": text})
           final = await stream.get_final_message()
       # stop_reason == "refusal" → stream a short polite decline instead of nothing
       yield sse({"type": "text-end", "id": "t1"})
       yield sse({"type": "finish", "finishReason": "stop"})
       yield "data: [DONE]\n\n"
   ```

   Response headers: `Content-Type: text/event-stream`, `x-vercel-ai-ui-message-stream: v1`, `Cache-Control: no-cache`.
5. **Stop button:** when the browser aborts, Starlette cancels the generator; leaving the `async with` closes the
   Anthropic stream, so generation (and billing) stops.
6. **Errors** after streaming started → `{"type":"error","errorText":"…"}` chunk (generic text, details only in logs).
7. **Refusals:** enable server-side fallbacks (`client.beta.messages.stream(..., betas=["server-side-fallback-2026-07-01"],
   fallbacks="default")`) and still handle `stop_reason == "refusal"`.

CORS: FastAPI `CORSMiddleware` with `ALLOWED_ORIGINS` (the GitHub Pages origin, the Vercel domain,
`http://localhost:5173`), methods `POST, OPTIONS`, header `Content-Type`, no credentials (until B8).

## Steps

### B1. Scaffold
`backend/` with uv, FastAPI, `/health`, settings, Ruff, Pyright, pytest; a `backend` job in `.github/workflows/ci.yml`
(`uv sync --locked`, `ruff check`, `ruff format --check`, `pyright`, `pytest`); `backend/README.md` with
`uv run fastapi dev app/main.py`.
**Done when:** CI green, `/health` returns `{"ok": true}`.

### B2. Knowledge export
`scripts/export-knowledge.ts` + `npm run knowledge`; committed `backend/app/knowledge.json`; CI check that re-running it
changes nothing; a test in Vitest that the export holds no email/phone (the chat must not print them).
**Done when:** the JSON matches `content.ts` and CI catches drift.

### B3. Protocol + `/chat` with a fake model
`protocol.py` (request models, SSE encoder), `/chat` wired to `FakeLLM` (streams a canned answer word by word, like
`MockChatTransport`). Contract tests: event order, headers, `[DONE]`, error chunk, 422 on bad input, CORS preflight.
Manual check: `VITE_CHAT_API_URL=http://localhost:8000 npm run dev` and chat in the real UI (the Preview notice goes).
**Done when:** the real frontend chats with the local backend, all contract tests pass.

### B4. Claude
`ClaudeLLM` with `AsyncAnthropic`, the system prompt from the knowledge, prompt caching, effort `low`, fallbacks,
cancellation on disconnect, typed error handling (`RateLimitError`, `APIStatusError`, `APIConnectionError` → error
chunk). `LLM_PROVIDER=fake|claude` setting so tests and local dev need no key.
**Done when:** real answers stream locally; aborting mid-answer stops the upstream request (verified in logs).

### B4b. Ollama provider (self-hosted option)
`OllamaLLM` behind the same interface (`LLM_PROVIDER=fake|claude|ollama`, `OLLAMA_URL`, `OLLAMA_MODEL`). It streams
`/api/chat` chunks into the same UI message stream, so the frontend sees no difference. Keep answers grounded with a
stricter prompt for small models: temperature 0, short answers, "only answer from the facts below, otherwise say you
don't know". A `docker-compose.yml` runs `ollama` + the API locally (pull the model on first start).
**Done when:** the same contract tests pass with `ollama`, and the B5 evals run against both providers so the choice
rests on measured results (correct answers, refusals, speed).

### B5. Guardrails and quality
Per-IP rate limit and a global daily request cap; request size limits; structured JSON logs (request id, latency,
token usage, cache hits; **no** message text); an `evals/` set of ~15 questions (tech stack, a job's dates, "what is
his salary?" → refuse, "who won the 2018 World Cup?" → off-topic, a question in Romanian → answer in Romanian, an
unknown fact → "I don't know") with a small script that runs them and checks the behaviour. Set a spend limit in the
Anthropic Console.
**Done when:** the evals pass and limits are tested.

### B6. Deploy and switch on
Pick the host by the provider: with **Claude**, a Vercel Python Function (recommended) or Cloud Run; with **Ollama**, a
small VPS (e.g. Hetzner, 4–8 GB RAM, ~€5–10/month) running Docker Compose: Caddy (HTTPS) → FastAPI → Ollama, with
Ollama not exposed to the internet. With a VPS, put the API on a subdomain and note the cookie point in B8, add the `ANTHROPIC_API_KEY` secret
there, set `VITE_CHAT_API_URL` in `pages.yml` (and the Vercel build), update `docs/chat-api.md` with the real URL
and limits, and add an e2e smoke test that runs only when a backend URL is configured.
**Done when:** the live site answers from Claude, the mock is only used without the URL.

### B7. Persistence (prerequisite for auth)
Postgres (Neon) + SQLAlchemy 2.0 async + Alembic. Tables: `conversations` (id, created_at, ip hash, message count,
tokens, cost) — metadata only, and only if the privacy note on the site says so. Testcontainers or a local Docker
Postgres for tests.

### B8. Auth layer (for the experience)
- `users` (id, email, password_hash, role: `admin`|`viewer`, created_at), `refresh_tokens` (hashed, family id, expiry, revoked).
- Endpoints: `POST /auth/login`, `POST /auth/refresh` (rotation + reuse detection: a reused refresh token revokes its
  whole family), `POST /auth/logout`, `GET /auth/me`. Registration is admin-only (no public sign-up: there is no need).
- Passwords: Argon2 via pwdlib. Access token: JWT, 15 min, in memory on the client, sent as `Authorization: Bearer`.
  Refresh token: `HttpOnly; Secure; SameSite=Strict` cookie, which works only if the API is on the **same site** as the
  frontend (Vercel rewrite `/api/*` → backend); GitHub Pages + a separate API domain would need third-party cookies,
  which browsers block. Decide this in B6.
- Login rate limit and lockout, constant-time comparisons, CSRF not needed for Bearer endpoints (needed for the
  cookie refresh endpoint: check `Origin`).
- Optional: "Sign in with GitHub" (Authlib, OAuth 2 + PKCE) for the admin.
- Tests for every rule above (expired token, wrong role, refresh reuse, logout).

### B9. Admin page in the site
`/login` and `/admin` pages (added to `src/routes.ts`, axe tests, keyboard and focus rules of `CLAUDE.md`): chat
usage per day, token cost, most asked questions (from B7 metadata). The chat itself stays anonymous; a logged-in
admin could get a higher rate limit. Update `docs/chat-api.md` (credentials now sent for admin calls only).

## Open decisions
- **Host:** Vercel Python Function (same site, cookies easy) vs Cloud Run (container, portable). Recommendation: Vercel.
- **Provider:** Claude (best grounding, pay per token, serverless) vs self-hosted Ollama (fixed server cost, more to
  run yourself, weaker model). Recommendation: build both behind the interface (B4 + B4b), compare with the evals, and
  ship the one that passes them; Ollama can also be the fallback if the Claude budget runs out.
- **Model:** with Claude, Opus 5.5 at low effort by default; Sonnet 5.5 or Haiku 5.5 are cheaper options if cost matters more.
- **Storing questions** (B7/B9): only metadata by default; storing question text needs a privacy note on the site.
