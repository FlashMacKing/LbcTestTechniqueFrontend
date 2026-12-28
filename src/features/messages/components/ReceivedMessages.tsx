import type { DisplayedMessage } from '../domain/displayedMessage'
import { useReceivedMessages } from './useReceivedMessages'

interface ReceivedMessagesProps {
  messages: DisplayedMessage[]
  participantName: string
}

// Reads the new messages aloud to those who use a screen reader. Outside MessageList, which is not there yet when the
// first message of a conversation arrives
export function ReceivedMessages({ messages, participantName }: ReceivedMessagesProps) {
  const receivedMessages = useReceivedMessages(messages)

  return (
    <div role="status" className="sr-only">
      {receivedMessages.map(({ id, body }) => (
        <p key={id}>
          {participantName}, <span lang="fr">{body}</span>
        </p>
      ))}
    </div>
  )
}
