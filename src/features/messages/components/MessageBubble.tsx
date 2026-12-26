interface MessageBubbleProps {
  author: string
  isMine: boolean
  body: string
  dateTime: string
  dateLabel: string
}

export function MessageBubble({ author, isMine, body, dateTime, dateLabel }: MessageBubbleProps) {
  return (
    <li className={`flex flex-col gap-1 ${isMine ? 'items-end' : 'items-start'}`}>
      <p className={isMine ? 'sr-only' : 'text-sm text-muted wrap-anywhere'}>{author}</p>
      {/* The transparent border becomes visible in high contrast mode, where backgrounds are removed */}
      <p
        className={`max-w-[85%] rounded-2xl border border-transparent px-4 py-2 whitespace-pre-wrap wrap-anywhere sm:max-w-[min(75%,65ch)] ${
          isMine ? 'bg-brand-strong text-white' : 'bg-line text-ink'
        }`}
      >
        {body}
      </p>
      <time dateTime={dateTime} className="text-sm text-muted">
        {dateLabel}
      </time>
    </li>
  )
}
