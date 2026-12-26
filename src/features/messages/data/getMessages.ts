import { apiGetList } from '@/shared/api'
import { isPositiveInteger, isTimestamp } from '@/shared/validation'
import type { Message } from '../domain/message'

interface MessagesResult {
  messages: Message[]
  rejectedCount: number
}

const parseMessage = (row: unknown, requestedConversationId: number): Message | null => {
  if (typeof row !== 'object' || row === null) {
    return null
  }

  const fields: Partial<Record<keyof Message, unknown>> = row
  const { id, conversationId, authorId, timestamp, body } = fields

  if (
    !isPositiveInteger(id) ||
    !isPositiveInteger(authorId) ||
    !isTimestamp(timestamp) ||
    typeof body !== 'string' ||
    conversationId !== requestedConversationId
  ) {
    return null
  }

  return { id, conversationId: requestedConversationId, authorId, timestamp, body }
}

export const getMessages = async (conversationId: number): Promise<MessagesResult> => {
  const { rows, rejectedCount } = await apiGetList(`/messages/${conversationId}`, (row) =>
    parseMessage(row, conversationId),
  )

  return { messages: rows, rejectedCount }
}
