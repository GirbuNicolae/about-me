import { createStore } from 'zustand/vanilla'

/** Whether the chat dialog is open. Shared by the header's "Ask me" button and the kiosk in the game. */
export const chatStore = createStore<{ open: boolean }>(() => ({ open: false }))

export const openChat = () => chatStore.setState({ open: true })
export const closeChat = () => chatStore.setState({ open: false })
