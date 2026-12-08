import { DefaultChatTransport, type UIMessage, type UIMessageChunk } from 'ai'
import { describe, expect, it } from 'vitest'
import { chatFallback, chatFaq } from '../content.ts'
import { answerFor, chatTransport, MockChatTransport } from './transport.ts'

const ask = (text: string): UIMessage[] => [{ id: 'q', role: 'user', parts: [{ type: 'text', text }] }]

async function read(stream: ReadableStream<UIMessageChunk>, onChunk?: (chunk: UIMessageChunk) => void) {
  const chunks: UIMessageChunk[] = []
  const reader = stream.getReader()
  for (;;) {
    const { done, value } = await reader.read()
    if (done) return chunks
    chunks.push(value)
    onChunk?.(value)
  }
}

const send = (transport: MockChatTransport, text: string, abortSignal?: AbortSignal) =>
  transport.sendMessages({ trigger: 'submit-message', chatId: 'c', messageId: undefined, messages: ask(text), abortSignal })

const textOf = (chunks: UIMessageChunk[]) =>
  chunks.map((c) => (c.type === 'text-delta' ? c.delta : '')).join('')

describe('the preview answers', () => {
  it('answers every suggested question with its own pre-written answer', () => {
    for (const faq of chatFaq) expect(answerFor(faq.question)).toBe(faq.answer)
  })

  it('matches questions asked in other words', () => {
    const byQuestion = (q: string) => chatFaq.find((f) => f.question === q)!.answer
    expect(answerFor('Which technologies does he use?')).toBe(byQuestion('What is his tech stack?'))
    expect(answerFor('can I email him')).toBe(byQuestion('How can I contact him?'))
    expect(answerFor('Did he lead a team?')).toBe(byQuestion('Has he led teams?'))
    expect(answerFor('Where does he live?')).toBe(byQuestion('Where is he based?'))
  })

  it('never guesses: anything else gets the fallback', () => {
    expect(answerFor("What's his favourite food?")).toBe(chatFallback)
    expect(answerFor('')).toBe(chatFallback)
  })
})

describe('MockChatTransport', () => {
  it('streams the answer as a valid UI message stream', async () => {
    const chunks = await read(await send(new MockChatTransport(0), 'What is his tech stack?'))
    expect(chunks[0].type).toBe('start')
    expect(chunks[1].type).toBe('text-start')
    expect(chunks.at(-2)!.type).toBe('text-end')
    expect(chunks.at(-1)).toEqual({ type: 'finish', finishReason: 'stop' })
    expect(chunks.filter((c) => c.type === 'text-delta').length).toBeGreaterThan(5)
    expect(textOf(chunks)).toBe(answerFor('What is his tech stack?'))
  })

  it('stops where it is when aborted (the Stop button)', async () => {
    const abort = new AbortController()
    let deltas = 0
    const chunks = await read(await send(new MockChatTransport(1), 'Has he led teams?', abort.signal), (c) => {
      if (c.type === 'text-delta' && ++deltas === 3) abort.abort()
    })
    expect(chunks.at(-1)!.type).toBe('abort')
    expect(textOf(chunks).length).toBeLessThan(answerFor('Has he led teams?').length)
  })

  it('stops quietly when the reader cancels the stream', async () => {
    const stream = await send(new MockChatTransport(1), 'Has he led teams?')
    const reader = stream.getReader()
    await reader.read()
    await reader.cancel()
    // Give the stream time to reach its next word: it must not enqueue (which would throw) after the cancel.
    await new Promise((resolve) => setTimeout(resolve, 30))
  })

  it('has nothing to resume', async () => {
    expect(await new MockChatTransport().reconnectToStream()).toBeNull()
  })
})

describe('chatTransport', () => {
  it('uses the preview without VITE_CHAT_API_URL and the real backend with it', () => {
    expect(chatTransport(undefined)).toBeInstanceOf(MockChatTransport)
    expect(chatTransport('https://chat.example.com/')).toBeInstanceOf(DefaultChatTransport)
  })
})
