import { findConversationWith } from '../findConversationWith'

const createConversation = (id: number, senderId: number, recipientId: number) => ({
  id,
  senderId,
  senderNickname: `User ${senderId}`,
  recipientId,
  recipientNickname: `User ${recipientId}`,
  lastMessageTimestamp: 1625637849,
})

const conversations = [createConversation(1, 1, 2), createConversation(2, 4, 1), createConversation(3, 2, 3)]

describe('findConversationWith', () => {
  it.each([
    ['one I started', 2, 1],
    ['one the other person started', 4, 2],
    ['none when the person only writes to others', 3, undefined],
    ['none with myself', 1, undefined],
  ])('finds %s', (_case, otherId, expectedId) => {
    expect(findConversationWith(conversations, 1, otherId)?.id).toBe(expectedId)
  })
})
