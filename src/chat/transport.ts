// How the chat talks to its backend: the AI SDK UI message stream protocol (docs/chat-api.md). With no
// VITE_CHAT_API_URL, a mock transport streams the pre-written answers from content.ts instead.
import { type ChatTransport, DefaultChatTransport, type UIMessage, type UIMessageChunk } from 'ai'
import { chatFallback, chatFaq } from '../content.ts'

/** The backend's base URL, or undefined in the preview (mock answers). */
export const chatApiUrl = (): string | undefined => import.meta.env.VITE_CHAT_API_URL || undefined

const words = (text: string) => text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []

/** The pre-written answer for a question: its exact FAQ entry, else the best keyword match, else the fallback. */
export function answerFor(question: string): string {
  const asked = question.trim().toLowerCase()
  const exact = chatFaq.find((f) => f.question.toLowerCase() === asked)
  if (exact) return exact.answer
  const said = new Set(words(question))
  let best: { answer: string; score: number } = { answer: chatFallback, score: 0 }
  for (const faq of chatFaq) {
    const score = faq.keywords.filter((k) => said.has(k)).length
    if (score > best.score) best = { answer: faq.answer, score }
  }
  return best.answer
}

/** The text of a message (its text parts joined). */
export const messageText = (message: UIMessage) =>
  message.parts.map((part) => (part.type === 'text' ? part.text : '')).join('')

/** Time between streamed words in the preview. */
export const MOCK_WORD_DELAY = 25

const sleep = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve) => {
    if (ms <= 0 || signal?.aborted) return resolve()
    const timer = setTimeout(resolve, ms)
    signal?.addEventListener('abort', () => {
      clearTimeout(timer)
      resolve()
    })
  })

let ids = 0
const nextId = (prefix: string) => `${prefix}-${++ids}`

/**
 * The preview transport: answers the last user message from the FAQ, streamed word by word like a real model
 * (so the UI and tests are the real thing). Stop (abort) ends the stream where it is.
 */
export class MockChatTransport implements ChatTransport<UIMessage> {
  private readonly delay: number
  constructor(delay = MOCK_WORD_DELAY) {
    this.delay = delay
  }

  async sendMessages({ messages, abortSignal }: Parameters<ChatTransport<UIMessage>['sendMessages']>[0]) {
    const last = [...messages].reverse().find((m) => m.role === 'user')
    const answer = answerFor(last ? messageText(last) : '')
    const delay = this.delay
    const textId = nextId('text')
    // Set when the reader cancels the stream: then nothing more may be enqueued.
    let cancelled = false
    return new ReadableStream<UIMessageChunk>({
      async start(controller) {
        const send = (chunk: UIMessageChunk) => {
          if (!cancelled) controller.enqueue(chunk)
        }
        send({ type: 'start', messageId: nextId('answer') })
        send({ type: 'text-start', id: textId })
        for (const piece of answer.match(/\S+\s*/g) ?? []) {
          await sleep(delay, abortSignal)
          if (cancelled) return
          if (abortSignal?.aborted) {
            send({ type: 'abort' })
            controller.close()
            return
          }
          send({ type: 'text-delta', id: textId, delta: piece })
        }
        if (cancelled) return
        send({ type: 'text-end', id: textId })
        send({ type: 'finish', finishReason: 'stop' })
        controller.close()
      },
      cancel() {
        cancelled = true
      },
    })
  }

  async reconnectToStream() {
    return null
  }
}

/** The transport to use: the real backend when VITE_CHAT_API_URL is set, otherwise the preview. */
export function chatTransport(url = chatApiUrl()): ChatTransport<UIMessage> {
  return url ? new DefaultChatTransport({ api: `${url.replace(/\/$/, '')}/chat` }) : new MockChatTransport()
}
