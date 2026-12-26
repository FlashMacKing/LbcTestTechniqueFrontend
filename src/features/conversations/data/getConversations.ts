import { ApiError, apiGet } from '@/shared/api'
import type { Conversation } from '../domain/conversation'

interface ConversationsResult {
  conversations: Conversation[]
  rejectedCount: number
}

// Largest timestamp, in seconds, that a JavaScript Date can represent
const MAX_TIMESTAMP = 8.64e12

const isPositiveInteger = (value: unknown): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value > 0

const isFilledString = (value: unknown): value is string => typeof value === 'string' && value.trim() !== ''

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
    !isPositiveInteger(lastMessageTimestamp) ||
    lastMessageTimestamp > MAX_TIMESTAMP ||
    (recipientId !== userId && senderId !== userId)
  ) {
    return null
  }

  return { id, recipientId, recipientNickname, senderId, senderNickname, lastMessageTimestamp }
}

export const getConversations = async (userId: number): Promise<ConversationsResult> => {
  const rows = await apiGet(`/conversations/${userId}`)

  if (!Array.isArray(rows)) {
    throw new ApiError('invalid-response')
  }

  const conversations = rows
    .map((row: unknown) => parseConversation(row, userId))
    .filter((conversation) => conversation !== null)

  if (rows.length > 0 && conversations.length === 0) {
    throw new ApiError('invalid-response')
  }

  return { conversations, rejectedCount: rows.length - conversations.length }
}
