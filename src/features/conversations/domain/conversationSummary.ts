import type { Conversation } from './conversation'

export interface ConversationSummary {
  id: number
  participantName: string
  dateTime: string
  dateLabel: string
}

const dateFormatter = new Intl.DateTimeFormat('fr-FR', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'Europe/Paris',
})

const toDate = (timestamp: number): Date => new Date(timestamp * 1000)

export const formatMessageDate = (timestamp: number): string => dateFormatter.format(toDate(timestamp))

export const getOtherParticipantName = (conversation: Conversation, userId: number): string =>
  conversation.senderId === userId ? conversation.recipientNickname : conversation.senderNickname

export const sortByLastMessage = (conversations: Conversation[]): Conversation[] =>
  [...conversations].sort((a, b) => b.lastMessageTimestamp - a.lastMessageTimestamp || b.id - a.id)

export const toConversationSummaries = (conversations: Conversation[], userId: number): ConversationSummary[] =>
  sortByLastMessage(conversations).map((conversation) => ({
    id: conversation.id,
    participantName: getOtherParticipantName(conversation, userId),
    dateTime: toDate(conversation.lastMessageTimestamp).toISOString(),
    dateLabel: formatMessageDate(conversation.lastMessageTimestamp),
  }))
