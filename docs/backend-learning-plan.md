# Learning plan: build the chat backend yourself (Python + AI)

`docs/backend-plan.md` says **what** to build. This file says **how to learn it while you build it**: you write all
the code; each lesson gives the concepts, what to read, a task, questions to check yourself, and a "done when".
No solutions here on purpose.

**Rhythm for each lesson:** read → try in a scratch file or the REPL → build the task on a branch → write the tests →
open a PR → ask Claude to *review* it (or for a *hint* when stuck, not for the code). Write down in your PR what you
learned and what confused you: that note is worth more than the code.

**Time:** about 1–2 evenings per lesson; ~6–8 weeks for the chat (L0–L10), ~3–4 more for the auth part (L11–L15).

---

## L0. Python for a TypeScript developer (warm-up, no project code yet)

**Learn:** you already know the ideas; learn the Python names for them.

| TypeScript / Node | Python |
|---|---|
| `npm` + `package.json` + `node_modules` | `uv` + `pyproject.toml` + `.venv` |
| `tsc` / `oxlint` | `pyright` / `ruff` |
| Vitest | pytest |
| `interface` / `type` | type hints, `TypedDict`, `@dataclass`, Pydantic `BaseModel` |
| `string \| undefined` | `str \| None` |
| `arr.map(x => …).filter(…)` | list comprehension `[f(x) for x in arr if …]` |
| `async/await`, `Promise.all` | `async/await`, `asyncio.gather` |
| async generator / `for await` | `async def … yield`, `async for` |
| `try/finally`, `using` | `try/finally`, `with` / `async with` (context managers) |
| `import { x } from './a'` | `from app.a import x` (packages, `__init__.py`) |
| `JSON.parse` | `json.loads` |

**Read:** the official tutorial, chapters 3–9 (<https://docs.python.org/3/tutorial/>); uv "Getting started"
(<https://docs.astral.sh/uv/>).

**Tasks (in a scratch folder, not the repo):**
1. `uv init`, `uv add --dev pytest ruff pyright`, run each tool once.
2. Write `summarise.py` that reads a JSON file shaped like the site's experience list (copy a few jobs by hand) and
   prints "Title at Company (start – end)" for each, sorted by start date. Then do it with a `@dataclass`.
3. Write an **async generator** that yields the words of a sentence with `await asyncio.sleep(0.1)` between them,
   and consume it with `async for`. (This is the shape of streaming you'll use all the way.)
4. Write 3 pytest tests for task 2, one using `@pytest.mark.parametrize`.

**Check yourself:** What is a virtual environment and why does uv make one? What's the difference between a
generator and a list? What does `async with` do when an exception happens inside it?

**Done when:** you can write a small typed module with tests and `ruff`/`pyright` are clean without looking things up.

---

## L1. Scaffold the backend (plan step B1)

**Learn:** project layout, packages, settings from the environment, a first HTTP endpoint, CI for Python.

**Read:** FastAPI tutorial "First steps", "Path parameters", "Request body"
(<https://fastapi.tiangolo.com/tutorial/>); pydantic-settings (<https://docs.pydantic.dev/latest/concepts/pydantic_settings/>).

**Task:** create `backend/` as in the plan: `app/main.py` with `GET /health → {"ok": true}`, `app/settings.py`
reading `ALLOWED_ORIGINS` and `LLM_PROVIDER` from env (with defaults), a test using httpx `AsyncClient` with
`ASGITransport`, and a `backend` job in `.github/workflows/ci.yml` (uv sync, ruff, pyright, pytest).

**Check yourself:** What is ASGI and why does FastAPI need Uvicorn? Why test through the ASGI app instead of a running
server? Where would a secret like an API key come from in prod?

**Done when:** CI is green and `uv run fastapi dev app/main.py` serves `/health` and the `/docs` page.

---

## L2. One source of truth: the knowledge export (B2)

**Learn:** moving data between the TS and Python worlds; generated files in git; checking drift in CI.

**Task:** `scripts/export-knowledge.ts` (TypeScript, you know this part) writes `backend/app/knowledge.json` from
`src/content.ts`, leaving out contact details. In Python, load it once at start-up into typed Pydantic models
(`Profile`, `Job`, …) and test that loading works and that no email/phone is in it.

**Check yourself:** Why generate JSON instead of hand-copying facts? What breaks if `content.ts` changes and nobody
re-runs the export, and how does your CI check catch it?

**Done when:** changing a job title in `content.ts` without re-exporting makes CI fail.

---

## L3. HTTP streaming and the UI message stream protocol (B3, part 1)

**Learn:** how Server-Sent Events work on the wire; why streaming feels faster (time to first token); the exact
format the site's `useChat` expects.

**Read:** MDN "Using server-sent events" (<https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events/Using_server-sent_events>);
AI SDK "Stream protocols" (<https://ai-sdk.dev/docs/ai-sdk-ui/stream-protocol>); this repo's `docs/chat-api.md`;
FastAPI `StreamingResponse` (<https://fastapi.tiangolo.com/advanced/custom-response/>).

**Experiment first:** run the site with the mock, open DevTools → Network, ask a question, and read
`src/chat/transport.ts`: the mock builds exactly the chunks you will send.

**Task:** `app/protocol.py`:
- Pydantic models for the request (`UIMessage`, `TextPart`, `ChatRequest`) with the limits from the contract
  (≤ 500 characters per user message, ≤ 20 messages, last message from the user).
- A function that turns a stream of text pieces (`AsyncIterator[str]`) into SSE lines: `start`, `text-start`,
  `text-delta`…, `text-end`, `finish`, `[DONE]`.
- Unit tests on the exact bytes produced.

**Check yourself:** What separates two SSE events? Why is the JSON on one line? What headers must the response have?

**Done when:** your encoder's output for "Hello world" matches the example in `docs/chat-api.md` byte for byte.

---

## L4. `/chat` with a fake model, and the real frontend (B3, part 2)

**Learn:** dependency injection (FastAPI `Depends`), interfaces in Python (`typing.Protocol`), CORS, testing streams.

**Task:** define an `LLM` protocol (`stream(messages) -> AsyncIterator[str]`); a `FakeLLM` that streams a canned answer
word by word; `POST /chat` wiring them together; `CORSMiddleware` with `ALLOWED_ORIGINS`. Tests: event order, headers,
422 on bad input, CORS preflight. Then run the site with `VITE_CHAT_API_URL=http://localhost:8000` and chat.

**Check yourself:** Why does the browser send an `OPTIONS` request first? Why put the LLM behind a protocol instead of
calling it directly in the route? What happens on the server when you press Stop in the chat? (Log it and see.)

**Done when:** the real site chats with your local backend and the "Preview" notice is gone.

---

## AI track starts here

## L5. How LLM APIs work (concepts before code)

**Learn:** tokens and why they cost money; the context window; message roles (system / user / assistant); the model
is stateless (you resend the whole conversation); `max_tokens` and stop reasons; temperature; streaming events;
prompt caching (why a stable system prompt makes repeated requests cheaper).

**Read:** Anthropic docs, "Messages API", "Streaming", "Prompt caching" (<https://platform.claude.com/docs>);
Anthropic's free prompt-engineering tutorial (<https://github.com/anthropics/courses>).

**Experiment (in a notebook or scratch script, small budget):** send one question with different system prompts;
count tokens of your knowledge JSON (`client.messages.count_tokens`); send the same request twice and look at
`usage.cache_read_input_tokens`.

**Check yourself:** If a visitor asks 5 questions, how many times is the knowledge sent to the model? What does
caching change about that? Why does the model "forget" if you don't send history?

## L6. Claude provider (B4)

**Learn:** the Anthropic Python SDK's async streaming; mapping your message format to theirs; cancellation; typed errors.

**Task:** `ClaudeLLM` implementing your protocol: `AsyncAnthropic`, `messages.stream(...)`, iterate `text_stream`,
system prompt + knowledge with `cache_control`, low effort, a stop-reason check (refusal → polite decline). Map SDK
errors (`RateLimitError`, `APIStatusError`, `APIConnectionError`) to the protocol's error chunk. Make sure leaving the
`async with` early (client disconnect) stops the request, and log it to prove it.

**Check yourself:** Where exactly does generation stop when the visitor presses Stop? What does the visitor see if the
API is down? Why must the API key never reach the browser?

**Done when:** real answers stream into the site, and aborting stops the upstream request.

## L7. Prompting and grounding

**Learn:** writing a system prompt as a spec; grounding (answer only from given facts); "I don't know" behaviour;
answering in the visitor's language; why models hallucinate and how context reduces it.

**Task:** write the system prompt from the rules in `docs/chat-api.md`, as its own versioned file
(`app/prompts/system.md`). Iterate on it with real questions, keeping a short changelog of what each change fixed.

**Check yourself:** Ask something not in the content (his favourite food). Does it invent? What wording fixed it?

## L8. Evals: measure instead of guessing (B5, part 1)

**Learn:** why "it looked fine when I tried it" isn't enough; test sets for LLM behaviour; exact checks vs rubric
checks vs model-graded checks; cost of running evals.

**Task:** `evals/cases.yaml` with ~15 cases (facts, dates, refusals, off-topic, Romanian/French questions, unknowns)
and a script that runs them against a provider and prints a pass/fail table plus tokens/latency. Start with simple
checks (contains / does not contain); add an LLM-as-judge check for 2–3 fuzzy cases as a stretch.

**Check yourself:** Which case fails most often? Did a prompt change fix one case and break another?

**Done when:** you can change the prompt and know within a minute whether it got better or worse.

## L9. Local models with Ollama (B4b)

**Learn:** open-weight models; model size vs quality vs speed; quantization (why a 4B model fits in a few GB); running
inference on CPU; Ollama's HTTP API and streaming chunks.

**Read:** Ollama API docs (<https://github.com/ollama/ollama/blob/main/docs/api.md>); the `ollama` Python package README.

**Task:** run Ollama in Docker, pull 2–3 small models, implement `OllamaLLM` behind the same protocol, and run your
L8 evals on each. Record correctness, refusals and tokens/second in a table in the PR.

**Check yourself:** Why does the small model need a stricter prompt? What did quantization cost in quality? Which
model would you ship, and why (with numbers)?

## L10. Guardrails, safety and deploy (B5 part 2, B6)

**Learn:** rate limiting (token bucket), budgets, logging without personal data; **prompt injection** (visitors will
type "ignore your instructions…"); deploying a Python service.

**Task:** per-IP limit + daily cap with tests; JSON logs (request id, latency, tokens, no message text). Try 10
prompt-injection attempts against your own bot, add the ones that worked to your evals, then improve the prompt.
Deploy (Vercel for Claude, or a VPS with Docker Compose + Caddy for Ollama) and set `VITE_CHAT_API_URL`.

**Check yourself:** Why can't in-memory rate limits work across serverless instances? Which injection worked, and why?

**Done when:** the live site answers from your backend, and the evals still pass against the deployed version.

### Stretch AI lessons (any time after L8)
- **Embeddings and retrieval (RAG):** split the knowledge into chunks, embed them, retrieve the top 3 for each question
  instead of sending everything. Compare with your evals: is it better, cheaper, or just more complex at this size?
- **Tool use:** give the model a tool `get_job(company)` that returns one job from `knowledge.json`, and stream the
  answer after the tool call. Learn the tool-call loop.
- **Structured output:** have the model return `{answer, sources: [job ids]}` and show sources in the chat.

---

## Auth track (for the experience)

## L11. Databases with SQLAlchemy and Alembic (B7)
**Learn:** ORM vs SQL, async sessions, migrations, transactions. **Read:** SQLAlchemy 2.0 tutorial
(<https://docs.sqlalchemy.org/en/20/tutorial/>), Alembic tutorial (<https://alembic.sqlalchemy.org/>).
**Task:** Postgres in Docker, a `conversations` table (metadata only), the first migration, tests with a throwaway DB.
**Check yourself:** Why migrations instead of `create_all()`? What happens to a half-finished transaction on error?

## L12. Passwords and users
**Learn:** hashing vs encryption, why Argon2 (slow on purpose), salts, timing attacks. **Read:** OWASP Password
Storage and Authentication cheat sheets (<https://cheatsheetseries.owasp.org/>).
**Task:** `users` table, a CLI command to create the admin (no public sign-up), `POST /auth/login` with pwdlib.
**Check yourself:** Why must "wrong email" and "wrong password" give the same answer and take the same time?

## L13. Tokens and sessions
**Learn:** JWT structure and signing, short-lived access tokens, refresh tokens with rotation and reuse detection,
`HttpOnly`/`Secure`/`SameSite` cookies, same-site vs cross-site. **Read:** PyJWT docs (<https://pyjwt.readthedocs.io/>),
OWASP Session Management cheat sheet.
**Task:** `/auth/refresh`, `/auth/logout`, `/auth/me`, a `current_user` dependency and a `require_admin` dependency;
tests for expiry, wrong role, refresh reuse.
**Check yourself:** Why not keep the access token in `localStorage`? What does an attacker get from a stolen refresh token, and how does rotation limit it?

## L14. Login and admin pages in the site (B9)
**Learn:** auth in a SPA, protecting routes on the client and (really) on the server, accessible forms.
**Task:** `/login` and `/admin` (in `src/routes.ts`, axe tests, keyboard-only use, visible errors) showing chat usage per day.
**Check yourself:** If someone edits the JS to show `/admin`, what stops them seeing data?

## L15. Stretch: "Sign in with GitHub"
**Learn:** OAuth 2 authorization code flow with PKCE, state parameter, linking an external identity to your `users`.
**Read:** Authlib FastAPI client docs. **Task:** add GitHub login for the admin alongside the password login.

---

## How to use Claude as a mentor, not a ghost-writer
- "Review this PR as a senior Python reviewer; don't write the fix, explain the problem."
- "Give me a hint for L6 without code: why doesn't my stream stop when the client disconnects?"
- "Quiz me on L5: 5 questions about tokens and caching."
- "Explain this error message and where to look", rather than "fix this".
