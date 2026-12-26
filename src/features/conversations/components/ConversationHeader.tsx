import Link from 'next/link'

interface ConversationHeaderProps {
  title: string
  lastMessage?: { dateTime: string; dateLabel: string }
}

export function ConversationHeader({ title, lastMessage }: ConversationHeaderProps) {
  return (
    <div className="flex min-h-17 shrink-0 items-center gap-2 border-b border-line bg-white px-4 py-2 md:px-6">
      <Link
        href="/"
        className="-ml-3 flex size-11 shrink-0 items-center justify-center rounded-full text-brand-strong transition-[background-color] hover:bg-brand-soft md:hidden"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="size-6"
        >
          <path d="m15 18-6-6 6-6" />
        </svg>
        <span className="sr-only">Retour à mes conversations</span>
      </Link>
      <div className="min-w-0">
        <h1
          id="conversation-title"
          tabIndex={-1}
          className="w-fit text-lg font-bold wrap-anywhere focus-visible:outline-offset-0"
        >
          {title}
        </h1>
        {lastMessage && (
          <p className="hidden text-sm text-muted md:block">
            Dernier message le <time dateTime={lastMessage.dateTime}>{lastMessage.dateLabel}</time>
          </p>
        )}
      </div>
    </div>
  )
}
