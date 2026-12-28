import { apiCreate, usesSupabase } from '@/shared/api'
import { toIsoDate } from '@/shared/date'
import type { Message } from '../domain/message'

const saveMessage = (message: Omit<Message, 'id'>): Promise<number> =>
  usesSupabase()
    ? apiCreate('/messages?select=id', {
        conversation_id: message.conversationId,
        author_id: message.authorId,
        body: message.body,
        created_at: toIsoDate(message.timestamp),
      })
    : // The API ignores the conversation id of the address: it must also be in the body
      apiCreate(`/messages/${message.conversationId}`, message)

export const createMessage = async (message: Omit<Message, 'id'>): Promise<Message> => {
  const id = await saveMessage(message)

  return { ...message, id }
}
