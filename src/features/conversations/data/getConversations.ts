import { apiGetList } from '@/shared/api'
import { isFilledString, isPositiveInteger, isTimestamp } from '@/shared/validation'
import type { Conversation } from '../domain/conversation'

interface ConversationsResult {
  conversations: Conversation[]
  rejectedCount: number
}

const parseConversation = (row: unknown, userId: number): Conversation | null => {
  if (typeof row !== 'object' || row === null) {
    return null
  }

  const fields: Partial<Record<keyof Conversation, unknown>> = row
  const { id, recipientId, recipientNickname, senderId, senderNickname, lastMessageTimestamp } = fields

  if (
    !isPositiveInteger(id) ||
    !isPositiveInteger(recipientId) ||
    !isPositiveInteger(senderId) ||
    !isFilledString(recipientNickname) ||
    !isFilledString(senderNickname) ||
    !isTimestamp(lastMessageTimestamp) ||
    (recipientId !== userId && senderId !== userId)
  ) {
    return null
  }

  return { id, recipientId, recipientNickname, senderId, senderNickname, lastMessageTimestamp }
}

export const getConversations = async (userId: number): Promise<ConversationsResult> => {
  const { rows, rejectedCount } = await apiGetList(`/conversations/${userId}`, (row) => parseConversation(row, userId))

  return { conversations: rows, rejectedCount }
}
