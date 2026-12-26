import Link from 'next/link'
import { createContext, useCallback, useContext, useState, type ReactNode } from 'react'
import { updateLastMessageDates, type ConversationSummary } from '../domain/conversationSummary'
import { ConversationList } from './ConversationList'
import { ConversationShortcut } from './ConversationShortcut'

type ShowLastMessage = (conversationId: number, dateTime: string) => void

const ShowLastMessageContext = createContext<ShowLastMessage>(() => {})

// Lets the open conversation update its row in the list, without loading the page again
export const useShowLastMessage = (): ShowLastMessage => useContext(ShowLastMessageContext)

interface ConversationsLayoutProps {
  conversations: ConversationSummary[]
  hasHiddenConversations: boolean
  activeConversationId?: number
  // On mobile, shows the right column instead of the list
  isDetailOpen: boolean
  children: ReactNode
}

export function ConversationsLayout({
  conversations,
  hasHiddenConversations,
  activeConversationId,
  isDetailOpen,
  children,
}: ConversationsLayoutProps) {
  const [sentDates, setSentDates] = useState<Record<number, string>>({})
  const showLastMessage = useCallback<ShowLastMessage>(
    (conversationId, dateTime) => setSentDates((current) => ({ ...current, [conversationId]: dateTime })),
    [],
  )
  // The open detail holds the h1
  const Heading = isDetailOpen ? 'h2' : 'h1'

  return (
    // An outline, unlike a border, does not shift the rows away from the logo
    <main className="relative mx-auto grid min-h-0 w-full max-w-7xl flex-1 grid-cols-1 grid-rows-[minmax(0,1fr)] outline-line md:grid-cols-[20rem_minmax(0,1fr)] lg:grid-cols-[24rem_minmax(0,1fr)] xl:outline">
      <section
        aria-labelledby="conversations-title"
        // On mobile, invisible instead of hidden: display none would lose the scroll position of the list
        className={`flex min-h-0 flex-col border-line bg-white md:border-r ${
          isDetailOpen ? 'max-md:invisible max-md:absolute max-md:inset-0' : ''
        }`}
      >
        <div className="relative flex min-h-17 items-center justify-between gap-4 border-b border-line px-4 py-2">
          <Heading id="conversations-title" className="text-xl font-bold">
            Mes conversations
          </Heading>
          <Link
            href="/conversations/new"
            className="flex size-11 shrink-0 items-center justify-center rounded-full bg-brand-strong text-white transition-[background-color] hover:bg-brand-stronger"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              className="size-6"
            >
              <path d="M12 5v14M5 12h14" />
            </svg>
            <span className="sr-only">Nouvelle conversation</span>
          </Link>
          {isDetailOpen && activeConversationId === undefined && <ConversationShortcut />}
        </div>
        {/* Firefox gives a scrollable area its own tab stop: its outline must stay inside */}
        <div className="relative min-h-48 flex-1 overflow-y-auto focus-visible:-outline-offset-2">
          {conversations.length > 0 ? (
            <ConversationList
              conversations={updateLastMessageDates(conversations, sentDates)}
              activeConversationId={activeConversationId}
            />
          ) : (
            <p className="p-4 text-muted">Aucune conversation</p>
          )}
          {hasHiddenConversations && (
            <p className="border-t border-line p-4 text-sm text-muted">
              Certaines conversations n’ont pas pu être affichées.
            </p>
          )}
        </div>
      </section>
      {/* The key gives each conversation its own scroll position, text and sent messages */}
      <div key={activeConversationId} className={`min-h-0 min-w-0 flex-col ${isDetailOpen ? 'flex' : 'hidden md:flex'}`}>
        <ShowLastMessageContext.Provider value={showLastMessage}>{children}</ShowLastMessageContext.Provider>
      </div>
    </main>
  )
}
