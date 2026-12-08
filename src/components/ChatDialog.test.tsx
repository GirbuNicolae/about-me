import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { resetConversation } from '../chat/conversation.ts'
import { chatStore, closeChat } from '../chat/store.ts'
import { answerFor } from '../chat/transport.ts'
import { chatFallback, chatFaq, profile } from '../content.ts'
import { axeViolations } from '../test/axe.ts'
import { AskButton } from './AskButton.tsx'
import { ChatDialog } from './ChatDialog.tsx'

function Page() {
  return (
    <>
      <AskButton />
      <ChatDialog />
    </>
  )
}

const title = `Ask about ${profile.name}`

async function openChat() {
  const user = userEvent.setup()
  const result = render(<Page />)
  await user.click(screen.getByRole('button', { name: 'Ask me' }))
  const dialog = screen.getByRole('dialog', { name: title })
  await within(dialog).findByLabelText('Your question')
  return { user, dialog, ...result }
}

const liveRegion = (dialog: HTMLElement) => dialog.querySelector('[aria-live="polite"]')!

beforeEach(() => {
  act(() => closeChat())
  resetConversation()
})

describe('the chat', () => {
  it('opens from the Ask me button as a labelled dialog, in preview mode, with no axe violations', async () => {
    const { dialog, container } = await openChat()
    expect(chatStore.getState().open).toBe(true)
    expect(within(dialog).getByText(/answers are pre-written/)).toBeInTheDocument()
    const suggestions = within(dialog).getByRole('list', { name: 'Try asking' })
    expect(within(suggestions).getAllByRole('button')).toHaveLength(4)
    expect(await axeViolations(container)).toEqual([])
  })

  it('streams the answer to a suggested question, then announces it once complete', async () => {
    const { user, dialog, container } = await openChat()
    const question = chatFaq[2].question
    await user.click(within(dialog).getByRole('button', { name: question }))
    const log = within(dialog).getByRole('list', { name: 'Conversation' })
    expect(within(log).getByText(question)).toBeInTheDocument()
    // While it answers: a Stop button, and nothing announced yet.
    expect(await within(dialog).findByRole('button', { name: 'Stop' })).toBeInTheDocument()
    expect(liveRegion(dialog)).toHaveTextContent('')
    await waitFor(() => expect(liveRegion(dialog)).toHaveTextContent(answerFor(question)), { timeout: 5000 })
    expect(within(log).getByText(answerFor(question))).toBeInTheDocument()
    expect(within(dialog).queryByRole('button', { name: 'Stop' })).not.toBeInTheDocument()
    expect(await axeViolations(container)).toEqual([])
  })

  it('folds the suggestions away after the first question, without the ones already asked', async () => {
    const { user, dialog, container } = await openChat()
    const asked = chatFaq[0].question
    await user.click(within(dialog).getByRole('button', { name: asked }))
    await waitFor(() => expect(liveRegion(dialog)).toHaveTextContent(answerFor(asked)), { timeout: 5000 })
    expect(within(dialog).queryByRole('list', { name: 'Try asking' })).not.toBeInTheDocument()
    await user.click(within(dialog).getByText('More questions'))
    const more = within(dialog).getByRole('list', { name: 'More questions' })
    expect(within(more).getAllByRole('button')).toHaveLength(4)
    expect(within(more).queryByRole('button', { name: asked })).not.toBeInTheDocument()
    expect(await axeViolations(container)).toEqual([])
  })

  it('clears the conversation and goes back to the question box', async () => {
    const { user, dialog } = await openChat()
    await user.type(within(dialog).getByLabelText('Your question'), 'Where is he based?{Enter}')
    await user.click(within(dialog).getByRole('button', { name: 'Clear conversation' }))
    expect(within(dialog).queryByRole('list', { name: 'Conversation' })).not.toBeInTheDocument()
    expect(within(dialog).getByRole('list', { name: 'Try asking' })).toBeInTheDocument()
    expect(within(dialog).getByLabelText('Your question')).toHaveFocus()
  })

  it('answers a typed question with Enter, and never guesses', async () => {
    const { user, dialog } = await openChat()
    const input = within(dialog).getByLabelText('Your question')
    await user.type(input, 'What is his favourite food?{Enter}')
    expect(input).toHaveValue('')
    await waitFor(() => expect(liveRegion(dialog)).toHaveTextContent(chatFallback), { timeout: 5000 })
  })

  it('stops answering with the Stop button', async () => {
    const { user, dialog } = await openChat()
    await user.click(within(dialog).getByRole('button', { name: chatFaq[3].question }))
    await user.click(await within(dialog).findByRole('button', { name: 'Stop' }))
    await waitFor(() => expect(within(dialog).queryByRole('button', { name: 'Stop' })).not.toBeInTheDocument())
    const said = liveRegion(dialog).textContent ?? ''
    expect(said.length).toBeLessThan(answerFor(chatFaq[3].question).length)
  })

  it('keeps the conversation when closed and opened again, and returns focus to Ask me', async () => {
    const { user, dialog } = await openChat()
    await user.type(within(dialog).getByLabelText('Your question'), 'Where is he based?{Enter}')
    await user.click(within(dialog).getByRole('button', { name: `Close ${title}` }))
    expect(screen.getByRole('button', { name: 'Ask me' })).toHaveFocus()
    await user.click(screen.getByRole('button', { name: 'Ask me' }))
    expect(await screen.findByText('Where is he based?')).toBeInTheDocument()
  })
})
