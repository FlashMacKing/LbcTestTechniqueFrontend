import { formatRecentDate, toIsoDate } from '@/shared/date'
import type { Locale } from '@/shared/i18n/locales'
import type { Conversation } from './conversation'

export interface ConversationSummary {
  id: number
  participantName: string
  dateTime: string
  dateLabel: string
  // The last message comes from the other person
  isLastMessageReceived?: true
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
    ...(conversation.lastMessageAuthorId !== undefined &&
      conversation.lastMessageAuthorId !== userId && { isLastMessageReceived: true }),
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
        ? {
            ...conversation,
            dateTime: sentDates[conversation.id],
            dateLabel: formatRecentDate(sentAt / 1000, locale),
            isLastMessageReceived: undefined,
          }
        : conversation
    })
    .sort((a, b) => Date.parse(b.dateTime) - Date.parse(a.dateTime) || b.id - a.id)

// The conversations whose last message was received after the last one seen. The dates are by conversation id
export const findNewMessages = (
  conversations: ConversationSummary[],
  seenDates: Record<number, string>,
): ConversationSummary[] =>
  conversations.filter(
    ({ id, dateTime, isLastMessageReceived }) =>
      isLastMessageReceived && !(Date.parse(dateTime) <= Date.parse(seenDates[id])),
  )
