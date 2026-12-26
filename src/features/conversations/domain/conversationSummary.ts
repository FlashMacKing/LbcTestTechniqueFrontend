import { formatRecentDate, toIsoDate } from '@/shared/date'
import type { Locale } from '@/shared/i18n/locales'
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

export const toConversationSummaries = (
  conversations: Conversation[],
  userId: number,
  locale: Locale,
): ConversationSummary[] =>
  sortByLastMessage(conversations).map((conversation) => ({
    id: conversation.id,
    participantName: getOtherParticipantName(conversation, userId),
    dateTime: toIsoDate(conversation.lastMessageTimestamp),
    dateLabel: formatRecentDate(conversation.lastMessageTimestamp, locale),
  }))

// Applies the dates of the messages sent since the list was loaded, by conversation id
export const updateLastMessageDates = (
  conversations: ConversationSummary[],
  sentDates: Record<number, string>,
  locale: Locale,
): ConversationSummary[] =>
  conversations
    .map((conversation) => {
      const sentAt = Date.parse(sentDates[conversation.id])

      return sentAt > Date.parse(conversation.dateTime)
        ? { ...conversation, dateTime: sentDates[conversation.id], dateLabel: formatRecentDate(sentAt / 1000, locale) }
        : conversation
    })
    .sort((a, b) => Date.parse(b.dateTime) - Date.parse(a.dateTime) || b.id - a.id)
