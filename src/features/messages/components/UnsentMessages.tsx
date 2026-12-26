import Link from 'next/link'
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import { useTranslations } from '@/shared/i18n/LocaleContext'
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
  const { unsentMessage: t } = useTranslations()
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
        <div key={index} role="alert" className="shrink-0 border-b-2 border-danger bg-danger-soft">
          <p className="mx-auto max-w-[1440px] px-4 py-2 font-bold wrap-anywhere md:px-6">
            {failure === 'uncertain'
              ? t.perhapsSent(participantName)
              : t.notSent(participantName)}{' '}
            <Link href={`/conversations/${conversationId}`} className="inline-block py-1 underline">
              {t.find}
            </Link>
          </p>
        </div>
      ))}
      {children}
    </UnsentMessagesContext.Provider>
  )
}
