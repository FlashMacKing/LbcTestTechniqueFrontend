import { useState } from 'react'
import type { DisplayedMessage } from '../domain/displayedMessage'

// The latest messages of the other person that arrived while the conversation was open. Empty after an answer
export const useReceivedMessages = (messages: DisplayedMessage[]): DisplayedMessage[] => {
  const [knownIds, setKnownIds] = useState(() => messages.map(({ id }) => id))
  const [receivedMessages, setReceivedMessages] = useState<DisplayedMessage[]>([])
  const newMessages = messages.filter(({ id }) => !knownIds.includes(id))

  if (newMessages.length > 0) {
    setKnownIds([...knownIds, ...newMessages.map(({ id }) => id)])
    setReceivedMessages(newMessages.filter(({ isMine }) => !isMine))
  }

  return receivedMessages
}
