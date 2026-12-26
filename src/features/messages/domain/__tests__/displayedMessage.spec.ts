import { toDisplayedMessages } from '../displayedMessage'
import type { Message } from '../message'

const createMessage = (overrides: Partial<Message> = {}): Message => ({
  id: 1,
  conversationId: 1,
  authorId: 1,
  timestamp: 1625648667,
  body: 'Bonjour',
  ...overrides,
})

describe('toDisplayedMessages', () => {
  it('keeps only the fields to display', () => {
    expect(toDisplayedMessages([createMessage()], 1)).toEqual([
      {
        id: 1,
        isMine: true,
        body: 'Bonjour',
        dateTime: '2021-07-07T09:04:27.000Z',
        dateLabel: '7 juillet 2021 à 11:04',
      },
    ])
  })

  it('attributes to the other side every message the user did not write', () => {
    const messages = [
      createMessage({ id: 1, authorId: 1 }),
      createMessage({ id: 2, authorId: 2 }),
      createMessage({ id: 3, authorId: 7 }),
    ]

    expect(toDisplayedMessages(messages, 2).map(({ isMine }) => isMine)).toEqual([false, true, false])
  })

  it('puts the oldest first, then the lower id, without changing its input', () => {
    const messages = [
      createMessage({ id: 4, timestamp: 300 }),
      createMessage({ id: 3, timestamp: 200 }),
      createMessage({ id: 5, timestamp: 100 }),
      createMessage({ id: 2, timestamp: 200 }),
    ]

    expect(toDisplayedMessages(messages, 1).map(({ id }) => id)).toEqual([5, 2, 3, 4])
    expect(messages.map(({ id }) => id)).toEqual([4, 3, 5, 2])
  })
})
