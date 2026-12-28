import { apiCreate, usesSupabase } from '@/shared/api'
import { toIsoDate } from '@/shared/date'
import type { Conversation } from '../domain/conversation'

export const createConversation = (conversation: Omit<Conversation, 'id'>): Promise<number> =>
  usesSupabase()
    ? apiCreate('/conversations?select=id', {
        sender_id: conversation.senderId,
        recipient_id: conversation.recipientId,
        last_message_at: toIsoDate(conversation.lastMessageTimestamp),
      })
    : apiCreate(`/conversations/${conversation.senderId}`, conversation)
