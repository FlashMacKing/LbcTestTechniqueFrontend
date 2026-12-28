import { apiGetList, usesSupabase } from '@/shared/api'
import { parseIsoDate } from '@/shared/date'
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
  const { id, recipientId, recipientNickname, senderId, senderNickname, lastMessageTimestamp, lastMessageAuthorId } = fields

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

  return {
    id,
    recipientId,
    recipientNickname,
    senderId,
    senderNickname,
    lastMessageTimestamp,
    ...(isPositiveInteger(lastMessageAuthorId) && { lastMessageAuthorId }),
  }
}

const getNickname = (user: unknown): unknown =>
  typeof user === 'object' && user !== null && 'nickname' in user ? user.nickname : null

// The names come from the users table, through the two links of a conversation
const SUPABASE_FIELDS = [
  'id',
  'senderId:sender_id',
  'recipientId:recipient_id',
  'date:last_message_at',
  'sender:users!conversations_sender_id_fkey(nickname)',
  'recipient:users!conversations_recipient_id_fkey(nickname)',
  'messages(author_id)',
].join(',')

const getAuthorId = (messages: unknown): unknown => {
  const message: unknown = Array.isArray(messages) ? messages[0] : null

  return typeof message === 'object' && message !== null && 'author_id' in message ? message.author_id : null
}

const fromSupabase = (row: unknown): unknown => {
  if (typeof row !== 'object' || row === null) {
    return null
  }

  const { sender, recipient, date, messages, ...ids }: Partial<Record<'sender' | 'recipient' | 'date' | 'messages', unknown>> = row

  return {
    ...ids,
    senderNickname: getNickname(sender),
    recipientNickname: getNickname(recipient),
    lastMessageTimestamp: parseIsoDate(date),
    lastMessageAuthorId: getAuthorId(messages),
  }
}

// The most recent first: Supabase returns a limited number of rows, 1000 by default
const getRows = (userId: number) =>
  usesSupabase()
    ? apiGetList(
        `/conversations?select=${SUPABASE_FIELDS}&or=(sender_id.eq.${userId},recipient_id.eq.${userId})` +
          '&order=last_message_at.desc,id.desc' +
          // Only the last message of each conversation
          '&messages.order=created_at.desc,id.desc&messages.limit=1',
        (row) => parseConversation(fromSupabase(row), userId),
      )
    : apiGetList(`/conversations/${userId}`, (row) => parseConversation(row, userId))

export const getConversations = async (userId: number): Promise<ConversationsResult> => {
  const { rows, rejectedCount } = await getRows(userId)

  return { conversations: rows, rejectedCount }
}
