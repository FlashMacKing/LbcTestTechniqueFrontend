import { useEffect, useRef } from 'react'
import { useTranslations } from '@/shared/i18n/LocaleContext'
import { groupByDay, type DisplayedMessage } from '../domain/displayedMessage'
import { MessageBubble } from './MessageBubble'

interface MessageListProps {
  messages: DisplayedMessage[]
  participantName: string
}

export function MessageList({ messages, participantName }: MessageListProps) {
  const t = useTranslations()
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
    // flex-col-reverse opens the region on the latest message
    <section
      ref={regionRef}
      aria-label={t.messages.listLabel}
      tabIndex={0}
      className="relative flex min-h-48 flex-1 flex-col-reverse overflow-y-auto focus-visible:-outline-offset-3"
    >
      <div className="flex flex-col gap-[calc(18px*var(--gap-scale))] p-4 md:px-6 md:py-5">
        {groupByDay(messages).map((day) => (
          <div key={day.messages[0].id} className="flex flex-col gap-[calc(18px*var(--gap-scale))]">
            <h2 className="text-center text-sm font-bold text-muted first-letter:uppercase">{day.dayLabel}</h2>
            {/* Safari drops the list semantics of an unstyled list without this role */}
            <ol role="list" className="flex flex-col gap-[calc(18px*var(--gap-scale))]">
              {day.messages.map((message) => (
                <MessageBubble
                  key={message.id}
                  author={message.isMine ? t.messages.you : participantName}
                  isMine={message.isMine}
                  isLast={message === lastMessage}
                  body={message.body}
                  dateTime={message.dateTime}
                  timeLabel={message.timeLabel}
                />
              ))}
            </ol>
          </div>
        ))}
      </div>
    </section>
  )
}
