import { render, screen, within } from '@testing-library/react'
import type { ConversationSummary } from '../../domain/conversationSummary'
import { ConversationsLayout } from '../ConversationsLayout'

const create = (id: number, participantName: string, day: number, isReceived = true): ConversationSummary => ({
  id,
  participantName,
  dateTime: `2021-07-0${day}T06:04:09.000Z`,
  dateLabel: `${day} juillet 2021`,
  ...(isReceived && { isLastMessageReceived: true }),
})

const layout = (conversations: ConversationSummary[], activeConversationId?: number) => (
  <ConversationsLayout
    conversations={conversations}
    hasHiddenConversations={false}
    activeConversationId={activeConversationId}
    isDetailOpen={activeConversationId !== undefined}
  >
    Contenu
  </ConversationsLayout>
)

const getRow = (name: string) => within(screen.getByRole('list')).getByRole('link', { name: new RegExp(`^${name}`) })

describe('ConversationsLayout', () => {
  it('marks and announces the conversation that receives a message, until it is opened', () => {
    const before = [create(1, 'Jeremie', 2), create(2, 'Patrick', 1)]
    const after = [create(2, 'Patrick', 5), create(1, 'Jeremie', 2)]
    const { rerender } = render(layout(before))
    expect(screen.queryByText(/Nouveau message/)).not.toBeInTheDocument()

    rerender(layout(after))
    expect(getRow('Patrick')).toHaveTextContent('Nouveau message, 5 juillet 2021')
    expect(getRow('Jeremie')).not.toHaveTextContent('Nouveau message')
    const announcement = screen.getByText('Nouveau message : Patrick')
    expect(announcement.closest('[role=status]')).toBeInTheDocument()
    // Not in the list, which is hidden on a phone while a conversation is open
    expect(announcement.closest('nav')).toBeNull()

    // A second message: a new text to announce, and not the same one
    rerender(layout([create(2, 'Patrick', 6), create(1, 'Jeremie', 2)]))
    expect(announcement).not.toBeInTheDocument()
    expect(screen.getByText('Nouveau message : Patrick')).toBeInTheDocument()

    rerender(layout([create(2, 'Patrick', 6), create(1, 'Jeremie', 2)], 2))
    rerender(layout([create(2, 'Patrick', 6), create(1, 'Jeremie', 2)]))
    expect(screen.queryByText(/Nouveau message/)).not.toBeInTheDocument()
  })

  it('does not mark the open conversation, whose messages are visible', () => {
    const { rerender } = render(layout([create(1, 'Jeremie', 2)], 1))
    rerender(layout([create(1, 'Jeremie', 5)], 1))

    expect(screen.queryByText(/Nouveau message/)).not.toBeInTheDocument()
  })

  it.each([
    ['I wrote the last message, in another tab', [create(1, 'Jeremie', 5, false)]],
    ['a conversation is opened without a message', [create(3, 'Camille', 5, false), create(1, 'Jeremie', 2)]],
  ])('marks nothing when %s', (_case, after) => {
    const { rerender } = render(layout([create(1, 'Jeremie', 2)]))
    rerender(layout(after))

    expect(screen.queryByText(/Nouveau message/)).not.toBeInTheDocument()
  })

  it('marks a conversation that someone starts', () => {
    const { rerender } = render(layout([create(1, 'Jeremie', 2)]))
    rerender(layout([create(3, 'Camille', 3), create(1, 'Jeremie', 2)]))

    expect(getRow('Camille')).toHaveTextContent('Nouveau message')
  })
})
