import { useEffect, useRef } from 'react'
import type { DisplayedMessage } from '../domain/displayedMessage'
import { MessageBubble } from './MessageBubble'

interface MessageListProps {
  messages: DisplayedMessage[]
  participantName: string
}

export function MessageList({ messages, participantName }: MessageListProps) {
  const regionRef = useRef<HTMLElement>(null)
  const lastMessage = messages.at(-1)
  const myLastMessageId = lastMessage?.isMine ? lastMessage.id : null

  useEffect(() => {
    if (regionRef.current && myLastMessageId !== null) {
      // 0 is the bottom, because of flex-col-reverse
      regionRef.current.scrollTop = 0
    }
  }, [myLastMessageId])

  return (
    // flex-col-reverse opens the region on the latest message; relative keeps the sr-only names inside it
    <section
      ref={regionRef}
      aria-label="Messages"
      tabIndex={0}
      className="relative flex min-h-48 flex-1 flex-col-reverse overflow-y-auto focus-visible:-outline-offset-2"
    >
      {/* Safari drops the list semantics of an unstyled list without this role */}
      <ol role="list" className="flex flex-col gap-4 px-4 py-6 md:px-6">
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
