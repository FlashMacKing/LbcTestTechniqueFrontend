import type { DisplayedMessage } from '../domain/displayedMessage'
import { MessageBubble } from './MessageBubble'

interface MessageListProps {
  messages: DisplayedMessage[]
  participantName: string
}

export function MessageList({ messages, participantName }: MessageListProps) {
  return (
    // flex-col-reverse opens the region on the latest message, relative keeps the sr-only names inside it,
    // and the double gutter keeps the messages aligned with the header when a scrollbar shows
    <section
      aria-label="Messages"
      tabIndex={0}
      className="relative flex min-h-48 flex-1 flex-col-reverse overflow-y-auto [scrollbar-gutter:stable_both-edges] focus-visible:-outline-offset-2"
    >
      {/* Safari drops the list semantics of an unstyled list without this role */}
      <ol role="list" className="mx-auto flex w-full max-w-2xl flex-col gap-4 px-4 py-6">
        {messages.map(({ id, isMine, body, dateTime, dateLabel }) => (
          <MessageBubble
            key={id}
            author={isMine ? 'Vous' : participantName}
            isMine={isMine}
            body={body}
            dateTime={dateTime}
            dateLabel={dateLabel}
          />
        ))}
      </ol>
    </section>
  )
}
