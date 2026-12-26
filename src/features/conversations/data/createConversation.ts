import { apiCreate } from '@/shared/api'
import type { Conversation } from '../domain/conversation'

export const createConversation = (conversation: Omit<Conversation, 'id'>): Promise<number> =>
  apiCreate(`/conversations/${conversation.senderId}`, conversation)
