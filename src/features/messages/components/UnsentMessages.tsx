import Link from 'next/link'
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import type { WriteFailure } from '@/shared/writeFailure'

export interface UnsentMessage {
  conversationId: number
  participantName: string
  body: string
  failure: WriteFailure
}

interface UnsentMessages {
  unsentMessages: UnsentMessage[]
  keepUnsentMessage: (message: UnsentMessage) => void
  forgetUnsentMessage: (message: UnsentMessage) => void
}

const UnsentMessagesContext = createContext<UnsentMessages>({
  unsentMessages: [],
  keepUnsentMessage: () => {},
  forgetUnsentMessage: () => {},
})

export const useUnsentMessages = (): UnsentMessages => useContext(UnsentMessagesContext)

// Above the pages, so that a message that fails after the user has left its conversation is neither lost nor ignored
export function UnsentMessagesProvider({ children }: { children: ReactNode }) {
  const [unsentMessages, setUnsentMessages] = useState<UnsentMessage[]>([])
  const keepUnsentMessage = useCallback(
    (message: UnsentMessage) => setUnsentMessages((current) => [...current, message]),
    [],
  )
  const forgetUnsentMessage = useCallback(
    (message: UnsentMessage) => setUnsentMessages((current) => current.filter((kept) => kept !== message)),
    [],
  )
  const value = useMemo(
    () => ({ unsentMessages, keepUnsentMessage, forgetUnsentMessage }),
    [unsentMessages, keepUnsentMessage, forgetUnsentMessage],
  )

  return (
    <UnsentMessagesContext.Provider value={value}>
      {unsentMessages.map(({ conversationId, participantName, failure }, index) => (
        <div key={index} role="alert" className="shrink-0 border-b border-line bg-brand-soft">
          <p className="mx-auto max-w-7xl px-4 py-2 text-sm font-semibold wrap-anywhere text-brand-stronger">
            {failure === 'uncertain'
              ? `Votre message à ${participantName} a peut-être été envoyé.`
              : `Votre message à ${participantName} n’a pas été envoyé.`}{' '}
            <Link href={`/conversations/${conversationId}`} className="inline-block py-1 underline">
              Retrouver le message
            </Link>
          </p>
        </div>
      ))}
      {children}
    </UnsentMessagesContext.Provider>
  )
}
