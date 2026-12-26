import type { Conversation } from '../conversation'
import {
  formatMessageDate,
  getOtherParticipantName,
  sortByLastMessage,
  toConversationSummaries,
} from '../conversationSummary'

const toTimestamp = (isoDate: string): number => Date.parse(isoDate) / 1000

const createConversation = (overrides: Partial<Conversation> = {}): Conversation => ({
  id: 1,
  recipientId: 2,
  recipientNickname: 'Jeremie',
  senderId: 1,
  senderNickname: 'Thibaut',
  lastMessageTimestamp: 1625637849,
  ...overrides,
})

describe('getOtherParticipantName', () => {
  it('returns the recipient when the user is the sender', () => {
    expect(getOtherParticipantName(createConversation(), 1)).toBe('Jeremie')
  })

  it('returns the sender when the user is the recipient', () => {
    expect(getOtherParticipantName(createConversation(), 2)).toBe('Thibaut')
  })
})

describe('sortByLastMessage', () => {
  it('puts the most recent first, then the higher id', () => {
    const conversations = [
      createConversation({ id: 1, lastMessageTimestamp: 200 }),
      createConversation({ id: 2, lastMessageTimestamp: 100 }),
      createConversation({ id: 3, lastMessageTimestamp: 200 }),
      createConversation({ id: 4, lastMessageTimestamp: 300 }),
    ]

    expect(sortByLastMessage(conversations).map(({ id }) => id)).toEqual([4, 3, 1, 2])
  })

  it('does not change its input', () => {
    const conversations = [
      createConversation({ id: 1, lastMessageTimestamp: 100 }),
      createConversation({ id: 2, lastMessageTimestamp: 200 }),
    ]

    sortByLastMessage(conversations)

    expect(conversations.map(({ id }) => id)).toEqual([1, 2])
  })
})

describe('formatMessageDate', () => {
  it.each([
    ['2021-07-07T09:04:27Z', '7 juillet 2021'],
    ['2021-07-07T22:30:00Z', '8 juillet 2021'],
    ['2021-12-31T22:59:59Z', '31 décembre 2021'],
    ['2021-12-31T23:30:00Z', '1 janvier 2022'],
  ])('formats %s in Paris time as "%s"', (isoDate, label) => {
    expect(formatMessageDate(toTimestamp(isoDate))).toBe(label)
  })
})

describe('toConversationSummaries', () => {
  it('keeps only the fields to display', () => {
    const conversation = createConversation({ lastMessageTimestamp: toTimestamp('2021-07-07T06:04:09Z') })

    expect(toConversationSummaries([conversation], 1)).toEqual([
      {
        id: 1,
        participantName: 'Jeremie',
        dateTime: '2021-07-07T06:04:09.000Z',
        dateLabel: '7 juillet 2021',
      },
    ])
  })
})
