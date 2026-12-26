import Link from 'next/link'
import { Avatar } from '@/shared/ui/Avatar'
import type { ConversationSummary } from '../domain/conversationSummary'
import { ConversationShortcut } from './ConversationShortcut'

interface ConversationListProps {
  conversations: ConversationSummary[]
  activeConversationId?: number
}

export function ConversationList({ conversations, activeConversationId }: ConversationListProps) {
  return (
    // Safari drops the list semantics of an unstyled list without this role
    <ul role="list" className="divide-y divide-line">
      {conversations.map(({ id, participantName, dateTime, dateLabel }) => {
        const isActive = id === activeConversationId

        return (
          <li key={id} className="relative">
            <Link
              href={`/conversations/${id}`}
              aria-current={isActive ? 'page' : undefined}
              className={`flex items-center gap-4 py-3 pr-4 transition-[background-color] hover:bg-canvas focus-visible:-outline-offset-2 ${
                isActive ? 'border-l-4 border-brand-strong bg-canvas pl-3' : 'pl-4'
              }`}
            >
              <Avatar name={participantName} />
              <div className="min-w-0">
                <p className={`line-clamp-2 wrap-anywhere ${isActive ? 'font-bold' : 'font-medium'}`}>
                  {participantName}
                </p>
                <time dateTime={dateTime} className="text-sm text-muted">
                  {dateLabel}
                </time>
              </div>
            </Link>
            {isActive && <ConversationShortcut />}
          </li>
        )
      })}
    </ul>
  )
}
