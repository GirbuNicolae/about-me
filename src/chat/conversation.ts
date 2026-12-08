import { Chat } from '@ai-sdk/react'
import type { UIMessage } from 'ai'
import { chatTransport } from './transport.ts'

// One conversation per visit: it lives outside the components, so closing and reopening the chat keeps it.
// Only the lazy chat chunk imports this file.
export const chat = new Chat<UIMessage>({ transport: chatTransport() })

/** For tests: start a fresh conversation. */
export function resetConversation() {
  void chat.stop()
  chat.messages = []
}
