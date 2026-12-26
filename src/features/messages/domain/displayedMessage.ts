import { formatDay, formatTime, toIsoDate, toTimestamp } from '@/shared/date'
import type { Message } from './message'

export interface DisplayedMessage {
  id: number
  isMine: boolean
  body: string
  dateTime: string
  dayLabel: string
  timeLabel: string
}

export interface MessageDay {
  dayLabel: string
  messages: DisplayedMessage[]
}

export const toDisplayedMessages = (messages: Message[], userId: number): DisplayedMessage[] =>
  [...messages]
    .sort((a, b) => a.timestamp - b.timestamp || a.id - b.id)
    .map(({ id, authorId, body, timestamp }) => ({
      id,
      isMine: authorId === userId,
      body,
      dateTime: toIsoDate(timestamp),
      dayLabel: formatDay(timestamp),
      timeLabel: formatTime(timestamp),
    }))

// Loading the page data again also returns the messages sent since: each one is kept once
export const addSentMessages = (messages: DisplayedMessage[], sentMessages: DisplayedMessage[]): DisplayedMessage[] => {
  const newMessages = sentMessages.filter((sent) => messages.every(({ id }) => id !== sent.id))
  const lastMessage = newMessages.at(-1)

  if (!lastMessage) {
    return messages
  }

  // After midnight, what was "aujourd’hui" when the page was loaded is now "hier"
  const now = toTimestamp(lastMessage.dateTime)

  return [...messages, ...newMessages].map((message) => ({
    ...message,
    dayLabel: formatDay(toTimestamp(message.dateTime), now),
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
