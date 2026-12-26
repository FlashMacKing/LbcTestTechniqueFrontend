import { formatDay, formatTime, toIsoDate, toTimestamp } from '@/shared/date'
import type { Locale } from '@/shared/i18n/locales'
import type { Message } from './message'

// The API routes do not know the language of the page: they return the message without its labels
export interface SentMessage {
  id: number
  isMine: boolean
  body: string
  dateTime: string
}

export interface DisplayedMessage extends SentMessage {
  dayLabel: string
  timeLabel: string
}

export interface MessageDay {
  dayLabel: string
  messages: DisplayedMessage[]
}

export const toSentMessage = ({ id, authorId, body, timestamp }: Message, userId: number): SentMessage => ({
  id,
  isMine: authorId === userId,
  body,
  dateTime: toIsoDate(timestamp),
})

export const toDisplayedMessages = (messages: Message[], userId: number, locale: Locale): DisplayedMessage[] =>
  [...messages]
    .sort((a, b) => a.timestamp - b.timestamp || a.id - b.id)
    .map((message) => ({
      ...toSentMessage(message, userId),
      dayLabel: formatDay(message.timestamp, locale),
      timeLabel: formatTime(message.timestamp, locale),
    }))

// Loading the page data again also returns the messages sent since: each one is kept once
export const addSentMessages = (
  messages: DisplayedMessage[],
  sentMessages: SentMessage[],
  locale: Locale,
): DisplayedMessage[] => {
  const newMessages = sentMessages.filter((sent) => messages.every(({ id }) => id !== sent.id))
  const lastMessage = newMessages.at(-1)

  if (!lastMessage) {
    return messages
  }

  // After midnight, what was "aujourd’hui" when the page was loaded is now "hier"
  const now = toTimestamp(lastMessage.dateTime)

  return [...messages, ...newMessages].map((message) => ({
    ...message,
    dayLabel: formatDay(toTimestamp(message.dateTime), locale, now),
    timeLabel: formatTime(toTimestamp(message.dateTime), locale),
  }))
}

// Expects the messages in the order of toDisplayedMessages
export const groupByDay = (messages: DisplayedMessage[]): MessageDay[] =>
  messages.reduce<MessageDay[]>((days, message) => {
    const lastDay = days.at(-1)

    if (lastDay?.dayLabel === message.dayLabel) {
      lastDay.messages.push(message)
    } else {
      days.push({ dayLabel: message.dayLabel, messages: [message] })
    }

    return days
  }, [])
