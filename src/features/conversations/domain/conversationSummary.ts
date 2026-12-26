import { formatDate, toIsoDate } from '@/shared/date'
import type { Conversation } from './conversation'

export interface ConversationSummary {
  id: number
  participantName: string
  dateTime: string
  dateLabel: string
}

export const getOtherParticipantName = (conversation: Conversation, userId: number): string =>
  conversation.senderId === userId ? conversation.recipientNickname : conversation.senderNickname

export const sortByLastMessage = (conversations: Conversation[]): Conversation[] =>
  [...conversations].sort((a, b) => b.lastMessageTimestamp - a.lastMessageTimestamp || b.id - a.id)

export const toConversationSummaries = (conversations: Conversation[], userId: number): ConversationSummary[] =>
  sortByLastMessage(conversations).map((conversation) => ({
    id: conversation.id,
    participantName: getOtherParticipantName(conversation, userId),
    dateTime: toIsoDate(conversation.lastMessageTimestamp),
    dateLabel: formatDate(conversation.lastMessageTimestamp),
  }))
