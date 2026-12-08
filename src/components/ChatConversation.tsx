import { useChat } from '@ai-sdk/react'
import { type FormEvent, useEffect, useId, useRef, useState } from 'react'
import { chat } from '../chat/conversation.ts'
import { chatApiUrl, messageText } from '../chat/transport.ts'
import { chatFaq, profile } from '../content.ts'

/** How many suggested questions to offer. */
const SUGGESTIONS = 4

/**
 * The conversation: messages, suggested questions and the question box. Messages stream in visually; screen
 * readers hear each answer once it is complete (from a separate live region), not token by token.
 */
export default function ChatConversation() {
  const { messages, sendMessage, setMessages, status, stop, error } = useChat({ chat })
  const [question, setQuestion] = useState('')
  const input = useRef<HTMLInputElement>(null)
  const inputId = useId()
  const suggestionsId = useId()
  const preview = !chatApiUrl()
  const busy = status === 'submitted' || status === 'streaming'

  // Start in the question box. A frame later than mount, so the dialog's own opening focus comes first.
  useEffect(() => {
    const frame = requestAnimationFrame(() => input.current?.focus())
    return () => cancelAnimationFrame(frame)
  }, [])

  function ask(text: string) {
    const trimmed = text.trim()
    if (!trimmed) return
    void sendMessage({ text: trimmed })
    setQuestion('')
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    ask(question)
  }

  function clear() {
    void stop()
    setMessages([])
    input.current?.focus()
  }

  // Suggest the questions not asked yet.
  const asked = new Set(messages.filter((m) => m.role === 'user').map(messageText))
  const suggestions = chatFaq.filter((f) => !asked.has(f.question)).slice(0, SUGGESTIONS)
  const suggestionList = (
    <ul className="chat-suggestions" aria-labelledby={suggestionsId} role="list">
      {suggestions.map((f) => (
        <li key={f.question}>
          <button type="button" className="chat-suggestion" onClick={() => ask(f.question)}>
            {f.question}
          </button>
        </li>
      ))}
    </ul>
  )
  const photo = (
    <img
      className="chat-avatar"
      src={`${import.meta.env.BASE_URL}${profile.photo.src}`}
      alt=""
      width={profile.photo.width}
      height={profile.photo.height}
    />
  )

  const last = messages.at(-1)
  const finished = !busy && last?.role === 'assistant' ? last : undefined

  return (
    <div className="chat">
      {preview && (
        <p className="chat-preview">
          <strong>Preview:</strong> answers are pre-written from the CV, until the AI assistant is connected.
        </p>
      )}
      {messages.length === 0 ? (
        <p>Ask anything about {profile.name}&apos;s work, or pick a question below.</p>
      ) : (
        <ol className="chat-log" aria-label="Conversation">
          {messages.map((m) => (
            <li key={m.id} className={m.role === 'user' ? 'chat-message chat-question' : 'chat-message chat-answer'}>
              {m.role === 'assistant' && photo}
              <span className="chat-bubble">
                <span className="visually-hidden">{m.role === 'user' ? 'You: ' : 'Answer: '}</span>
                {messageText(m)}
              </span>
            </li>
          ))}
          {status === 'submitted' && (
            <li className="chat-message chat-answer" aria-hidden="true">
              {photo}
              <span className="chat-bubble chat-typing">
                <span />
                <span />
                <span />
              </span>
            </li>
          )}
        </ol>
      )}
      {/* Each finished answer, announced once (a new element per answer, so a repeated answer is read again). */}
      <div aria-live="polite" className="visually-hidden">
        {finished && <p key={finished.id}>{messageText(finished)}</p>}
      </div>
      {error && <p role="alert">Sorry, the answer could not be loaded. Please try again.</p>}
      {messages.length === 0 ? (
        <div className="chat-suggestions-box">
          <p id={suggestionsId} className="chat-suggestions-title">
            Try asking
          </p>
          {suggestionList}
        </div>
      ) : (
        // After the first question the suggestions fold away, so the conversation has the room.
        <div className="chat-suggestions-box chat-more-box">
          {suggestions.length > 0 && (
            <details className="chat-more">
              <summary id={suggestionsId}>More questions</summary>
              {suggestionList}
            </details>
          )}
          <button type="button" className="chat-clear" onClick={clear}>
            Clear conversation
          </button>
        </div>
      )}
      <form className="chat-form" onSubmit={onSubmit}>
        <label htmlFor={inputId}>Your question</label>
        <div className="chat-form-row">
          <input
            ref={input}
            id={inputId}
            type="text"
            autoComplete="off"
            maxLength={500}
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
          />
          <button type="submit" className="button button-small">
            Send
          </button>
          {busy && (
            <button type="button" className="button button-small chat-stop" onClick={() => void stop()}>
              Stop
            </button>
          )}
        </div>
      </form>
    </div>
  )
}
