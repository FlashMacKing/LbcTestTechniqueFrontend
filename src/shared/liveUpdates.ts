import type { Locale } from './i18n/locales'

interface LiveUpdatesQuery {
  userId: number
  locale: Locale
  // The open conversation, if any
  conversationId?: number
}

export const getLiveUpdatesPath = ({ userId, locale, conversationId }: LiveUpdatesQuery): string => {
  const query = new URLSearchParams({ userId: String(userId), locale })

  if (conversationId !== undefined) {
    query.set('conversationId', String(conversationId))
  }

  return `/api/live-updates?${query}`
}
