import { formatDateTime, toIsoDate } from '@/shared/date'
import type { Message } from './message'

export interface DisplayedMessage {
  id: number
  isMine: boolean
  body: string
  dateTime: string
  dateLabel: string
}

export const toDisplayedMessages = (messages: Message[], userId: number): DisplayedMessage[] =>
  [...messages]
    .sort((a, b) => a.timestamp - b.timestamp || a.id - b.id)
    .map(({ id, authorId, body, timestamp }) => ({
      id,
      isMine: authorId === userId,
      body,
      dateTime: toIsoDate(timestamp),
      dateLabel: formatDateTime(timestamp),
    }))
