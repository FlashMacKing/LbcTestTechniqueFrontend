import type { ReactNode } from 'react'
import { useTranslations } from '@/shared/i18n/LocaleContext'
import { Avatar } from '@/shared/ui/Avatar'
import { BackLink } from './BackLink'

interface ConversationHeaderProps {
  title: string
  // The title is the name of a person
  hasAvatar?: boolean
  lastMessage?: { dateTime: string; dayLabel: string; timeLabel: string }
  action?: ReactNode
}

export function ConversationHeader({ title, hasAvatar = false, lastMessage, action }: ConversationHeaderProps) {
  const t = useTranslations()

  return (
    <div className="flex min-h-19 shrink-0 items-center gap-2.5 border-b border-line bg-white px-3 py-2.5 md:gap-3.5 md:rounded-t-2xl md:px-6">
      <BackLink />
      {/* The name needs the room on the smallest screens */}
      {hasAvatar && (
        <div className="max-[22.5rem]:hidden">
          <Avatar name={title} />
        </div>
      )}
      <div className="min-w-0 flex-1">
        <h1
          id="conversation-title"
          tabIndex={-1}
          className="line-clamp-4 w-fit text-xl font-extrabold wrap-anywhere focus-visible:outline-offset-0"
        >
          {title}
        </h1>
        {lastMessage && (
          <p className="text-sm text-muted">
            <span className="max-md:sr-only">{t.conversation.lastMessage}</span>
            <time dateTime={lastMessage.dateTime} className="max-md:block max-md:first-letter:uppercase">
              {t.dates.dayAndTime(lastMessage.dayLabel, lastMessage.timeLabel)}
            </time>
          </p>
        )}
      </div>
      {action}
    </div>
  )
}
