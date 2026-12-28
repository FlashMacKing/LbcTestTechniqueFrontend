import { apiGetList, usesSupabase } from '@/shared/api'
import { parseIsoDate } from '@/shared/date'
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

const SUPABASE_FIELDS = 'id,conversationId:conversation_id,authorId:author_id,body,date:created_at'

const fromSupabase = (row: unknown): unknown =>
  typeof row === 'object' && row !== null && 'date' in row ? { ...row, timestamp: parseIsoDate(row.date) } : null

// The most recent first: Supabase returns a limited number of rows, 1000 by default
const getRows = (conversationId: number) =>
  usesSupabase()
    ? apiGetList(
        `/messages?select=${SUPABASE_FIELDS}&conversation_id=eq.${conversationId}&order=created_at.desc,id.desc`,
        (row) => parseMessage(fromSupabase(row), conversationId),
      )
    : apiGetList(`/messages/${conversationId}`, (row) => parseMessage(row, conversationId))

export const getMessages = async (conversationId: number): Promise<MessagesResult> => {
  const { rows, rejectedCount } = await getRows(conversationId)

  return { messages: rows, rejectedCount }
}
