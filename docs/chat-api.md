# Chat API contract

The site's chat ("Ask me" in the header, and the kiosk in the game) talks to a backend that does not exist yet. This
is the contract that backend must follow, so it plugs straight in. The frontend uses the AI SDK's `useChat`
(`@ai-sdk/react`) with its `DefaultChatTransport`, so the wire format is the **AI SDK UI message stream protocol**.

## Switching it on
- Build the site with `VITE_CHAT_API_URL` set to the backend's base URL, e.g. `https://chat.example.com` (no
  trailing slash needed). The frontend then posts to `${VITE_CHAT_API_URL}/chat`.
- With no `VITE_CHAT_API_URL`, the site uses the **preview**: `MockChatTransport` in `src/chat/transport.ts` streams
  pre-written answers from `chatFaq` in `src/content.ts`, and the chat shows "Preview: answers are pre-written".

## Request
`POST {VITE_CHAT_API_URL}/chat` with `Content-Type: application/json`:

```json
{
  "id": "chat id (one per visit)",
  "messages": [
    { "id": "…", "role": "user", "parts": [{ "type": "text", "text": "What is his tech stack?" }] },
    { "id": "…", "role": "assistant", "parts": [{ "type": "text", "text": "React, TypeScript and GraphQL…" }] },
    { "id": "…", "role": "user", "parts": [{ "type": "text", "text": "Has he led teams?" }] }
  ],
  "trigger": "submit-message"
}
```

- `messages` is the whole conversation so far (`UIMessage[]`), newest last. Only `text` parts are sent today.
- `trigger` is `submit-message` for a new question (or `regenerate-message`). `messageId` is optional: it is left out
  for a new question and only set when regenerating an answer.
- The site sends no cookies or credentials, and no personal data beyond what the visitor types.

## Response
A **server-sent events** stream (`Content-Type: text/event-stream`) with the header
`x-vercel-ai-ui-message-stream: v1`. Each event is `data: <JSON chunk>`, and the stream ends with `data: [DONE]`.
For one text answer:

```
data: {"type":"start","messageId":"msg_1"}
data: {"type":"text-start","id":"t1"}
data: {"type":"text-delta","id":"t1","delta":"React, "}
data: {"type":"text-delta","id":"t1","delta":"TypeScript and GraphQL…"}
data: {"type":"text-end","id":"t1"}
data: {"type":"finish","finishReason":"stop"}
data: [DONE]
```

On the server, the AI SDK's `streamText(...).toUIMessageStreamResponse()` produces exactly this (for example in a
Vercel Function using Claude). Errors are an `{"type":"error","errorText":"…"}` chunk, or a non-2xx status: the
chat then shows "Sorry, the answer could not be loaded".

**Stop:** when the visitor presses Stop, the browser aborts the request. The backend should stop generating when the
connection closes.

## CORS
The site is served from GitHub Pages (`https://<user>.github.io`, path `/about-me/`). The backend must answer the
`OPTIONS` preflight and the `POST` with `Access-Control-Allow-Origin` set to that origin (not `*` if it ever
needs credentials), `Access-Control-Allow-Methods: POST, OPTIONS` and `Access-Control-Allow-Headers: Content-Type`.

## What the backend may say
- **Only facts from the site's content**: `src/content.ts` (profile, experience, education, journey, FAQ) and the
  LinkedIn profile text it was written from. Ground every answer in them.
- **Say "I don't know"** rather than guess, and point to the CV or contact links.
- **Refuse** off-topic requests, and anything private (address, phone, salary, family, health) or not in the
  content. The email address is only shown on the CV page behind "Show email"; the chat should not print it.
- Answer briefly, in the third person ("Nicolae…"), in the language of the question.
- Rate-limit by IP and cap message length (the input allows 500 characters).
