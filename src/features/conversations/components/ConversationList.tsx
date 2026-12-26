import { Avatar } from '@/shared/ui/Avatar'
import { Card } from '@/shared/ui/Card'
import type { ConversationSummary } from '../domain/conversationSummary'

interface ConversationListProps {
  conversations: ConversationSummary[]
}

export function ConversationList({ conversations }: ConversationListProps) {
  return (
    // Safari drops the list semantics of an unstyled list without this role
    <ul role="list" className="flex flex-col gap-4">
      {conversations.map(({ id, participantName, dateTime, dateLabel }) => (
        <li key={id}>
          <Card href={`/conversations/${id}`}>
            <div className="flex items-center gap-4 sm:gap-8">
              <Avatar name={participantName} />
              <div className="min-w-0">
                <p className="font-semibold wrap-anywhere">{participantName}</p>
                <time dateTime={dateTime} className="text-sm text-muted">
                  {dateLabel}
                </time>
              </div>
            </div>
          </Card>
        </li>
      ))}
    </ul>
  )
}
