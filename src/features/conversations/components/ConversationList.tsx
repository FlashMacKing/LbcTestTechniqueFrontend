import Link from 'next/link'
import { getPersonRowClass, personListClass, PersonRow } from '@/shared/ui/PersonRow'
import type { ConversationSummary } from '../domain/conversationSummary'
import { ConversationShortcut } from './ConversationShortcut'

interface ConversationListProps {
  conversations: ConversationSummary[]
  activeConversationId?: number
}

export function ConversationList({ conversations, activeConversationId }: ConversationListProps) {
  return (
    // Safari drops the list semantics of an unstyled list without this role
    <ul role="list" className={personListClass}>
      {conversations.map(({ id, participantName, dateTime, dateLabel }) => {
        const isActive = id === activeConversationId

        return (
          <li key={id} className="relative">
            <Link
              href={`/conversations/${id}`}
              aria-current={isActive ? 'page' : undefined}
              className={getPersonRowClass(isActive)}
            >
              <PersonRow
                name={participantName}
                detail={<time dateTime={dateTime}>{dateLabel}</time>}
                isActive={isActive}
              />
            </Link>
            {isActive && <ConversationShortcut />}
          </li>
        )
      })}
    </ul>
  )
}
