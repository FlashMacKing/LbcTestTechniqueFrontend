import { apiCreate } from '@/shared/api'
import type { Message } from '../domain/message'

// The API ignores the conversation id of the address: it must also be in the body
export const createMessage = async (message: Omit<Message, 'id'>): Promise<Message> => {
  const id = await apiCreate(`/messages/${message.conversationId}`, message)

  return { ...message, id }
}
