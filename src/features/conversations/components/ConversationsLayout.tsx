import Link from 'next/link'
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { useLocale, useTranslations } from '@/shared/i18n/LocaleContext'
import { matchesSearch } from '@/shared/search'
import { mainIconButtonClass } from '@/shared/ui/Button'
import { PlusIcon } from '@/shared/ui/icons'
import { SearchField } from '@/shared/ui/SearchField'
import { findNewMessages, updateLastMessageDates, type ConversationSummary } from '../domain/conversationSummary'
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
  const locale = useLocale()
  const t = useTranslations()
  const [sentDates, setSentDates] = useState<Record<number, string>>({})
  const showLastMessage = useCallback<ShowLastMessage>(
    (conversationId, dateTime) => setSentDates((current) => ({ ...current, [conversationId]: dateTime })),
    [],
  )
  const [query, setQuery] = useState('')
  const isSearching = query.trim() !== ''
  const currentConversations = updateLastMessageDates(conversations, sentDates, locale)
  const foundConversations = currentConversations.filter(({ participantName }) => matchesSearch(participantName, query))
  // The API does not know what was read: "new" means since the list was first displayed
  const [seenDates, setSeenDates] = useState<Record<number, string>>(() =>
    Object.fromEntries(conversations.map(({ id, dateTime }) => [id, dateTime])),
  )
  const activeDate = currentConversations.find(({ id }) => id === activeConversationId)?.dateTime
  const newMessages = findNewMessages(currentConversations, seenDates).filter(({ id }) => id !== activeConversationId)

  useEffect(() => {
    if (activeConversationId !== undefined && activeDate !== undefined) {
      setSeenDates((current) => ({ ...current, [activeConversationId]: activeDate }))
    }
  }, [activeConversationId, activeDate])

  // The open detail holds the h1
  const Heading = isDetailOpen ? 'h2' : 'h1'

  return (
    // From md, a minimum height: on a phone held sideways, the page scrolls instead of the cards overflowing
    <main className="relative mx-auto grid min-h-0 w-full md:min-h-[calc(16rem+300px)] max-w-[1440px] flex-1 grid-cols-1 grid-rows-[minmax(0,1fr)] md:grid-cols-[290px_minmax(0,1fr)] md:gap-4 md:px-6 md:pt-4 md:pb-5 lg:grid-cols-[350px_minmax(0,1fr)]">
      <nav
        aria-label={t.conversations.listLabel}
        // On mobile, invisible instead of hidden: display none would lose the scroll position of the list
        className={`flex min-h-0 flex-col border-line bg-white md:rounded-2xl md:border ${
          isDetailOpen ? 'max-md:invisible max-md:absolute max-md:inset-0' : 'max-md:relative'
        }`}
      >
        <div className="flex flex-col gap-3.5 px-4 pt-5 pb-3.5 md:px-5">
          <div className="flex min-h-12 items-center justify-between gap-3 md:relative">
            <Heading className="text-2xl font-extrabold">{t.conversations.pageTitle}</Heading>
            {/* On a phone, at the bottom of the screen, close to the thumb */}
            <Link
              href="/conversations/new"
              title={t.common.newConversation}
              className={`${mainIconButtonClass} max-md:absolute max-md:right-4.5 max-md:bottom-5.5 max-md:z-10 max-md:size-16 max-md:shadow-lg`}
            >
              <PlusIcon />
              <span className="sr-only">{t.common.newConversation}</span>
            </Link>
            {isDetailOpen && activeConversationId === undefined && <ConversationShortcut />}
          </div>
          {conversations.length > 0 && <SearchField label={t.conversations.search} onSearch={setQuery} />}
        </div>
        {/* Firefox gives a scrollable area its own tab stop: its outline must stay inside.
            On a phone, the space at the bottom keeps the last row above the round button */}
        <div className="relative min-h-48 flex-1 overflow-y-auto px-3 pt-1 pb-3.5 focus-visible:-outline-offset-3 max-md:scroll-pb-24 max-md:pb-24 md:px-2.5">
          {foundConversations.length > 0 && (
            <ConversationList
              conversations={foundConversations}
              activeConversationId={activeConversationId}
              newMessageIds={newMessages.map(({ id }) => id)}
            />
          )}
          {conversations.length === 0 && <p className="px-2.5 text-muted">{t.conversations.emptyTitle}</p>}
          <div role="status">
            {isSearching && foundConversations.length === 0 && (
              <p className="px-2.5">{t.conversations.noneFound}</p>
            )}
            {isSearching && foundConversations.length > 0 && (
              <p className="sr-only">{t.conversations.found(foundConversations.length)}</p>
            )}
          </div>
          {hasHiddenConversations && (
            <p className="mt-2 border-t border-line px-2.5 pt-3.5 text-sm text-muted">
              {t.conversations.someHidden}
            </p>
          )}
        </div>
      </nav>
      {/* Outside the list, which is hidden on a phone while a conversation is open.
          The date in the key: a second message from the same person is announced too */}
      <div role="status" className="sr-only">
        {newMessages.map(({ id, dateTime, participantName }) => (
          <p key={`${id} ${dateTime}`}>{t.conversations.newMessageFrom(participantName)}</p>
        ))}
      </div>
      {/* The key gives each conversation its own scroll position, text and sent messages */}
      <div
        key={activeConversationId}
        className={`min-h-0 min-w-0 flex-col border-line bg-white md:rounded-2xl md:border ${
          isDetailOpen ? 'flex' : 'hidden md:flex'
        }`}
      >
        <ShowLastMessageContext.Provider value={showLastMessage}>{children}</ShowLastMessageContext.Provider>
      </div>
    </main>
  )
}
