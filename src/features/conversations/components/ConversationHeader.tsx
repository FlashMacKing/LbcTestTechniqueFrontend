import Link from 'next/link'

interface ConversationHeaderProps {
  title: string
  lastMessage?: { dateTime: string; dateLabel: string }
}

export function ConversationHeader({ title, lastMessage }: ConversationHeaderProps) {
  return (
    <div className="border-b border-line bg-white">
      <div className="mx-auto flex max-w-2xl items-center gap-2 px-4 py-2">
        <Link
          href="/"
          className="-ml-3 flex size-11 shrink-0 items-center justify-center rounded-full text-brand-strong transition-[background-color] hover:bg-brand-soft"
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
        <h1 className="min-w-0 text-lg font-bold wrap-anywhere">{title}</h1>
        {lastMessage && (
          <p className="ml-auto hidden shrink-0 pl-4 text-sm text-muted md:block">
            Dernier message le <time dateTime={lastMessage.dateTime}>{lastMessage.dateLabel}</time>
          </p>
        )}
      </div>
    </div>
  )
}
