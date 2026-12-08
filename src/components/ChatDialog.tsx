import { lazy, Suspense } from 'react'
import { useStore } from 'zustand'
import { chatStore, closeChat } from '../chat/store.ts'
import { profile } from '../content.ts'
import { ErrorBoundary } from './ErrorBoundary.tsx'
import { Panel } from './Panel.tsx'

// The conversation (with the AI SDK) is its own chunk, loaded the first time the chat opens.
const ChatConversation = lazy(() => import('./ChatConversation.tsx'))

/** The chat about Nicolae: a drawer opened from the header's "Ask me" button or the kiosk in the game. */
export function ChatDialog() {
  const open = useStore(chatStore, (s) => s.open)
  return (
    <Panel open={open} title={`Ask about ${profile.name}`} onClose={closeChat} variant="drawer">
      <ErrorBoundary
        fallback={
          <p role="alert">The chat could not be loaded. Please try again later, or read the CV for the full story.</p>
        }
      >
        <Suspense fallback={<output>Loading the chat…</output>}>
          <ChatConversation />
        </Suspense>
      </ErrorBoundary>
    </Panel>
  )
}
