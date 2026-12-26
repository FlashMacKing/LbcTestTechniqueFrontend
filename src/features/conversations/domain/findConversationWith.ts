import type { Conversation } from './conversation'

export const findConversationWith = (
  conversations: Conversation[],
  userId: number,
  otherId: number,
): Conversation | undefined =>
  conversations.find(
    ({ senderId, recipientId }) =>
      (senderId === userId && recipientId === otherId) || (senderId === otherId && recipientId === userId),
  )
