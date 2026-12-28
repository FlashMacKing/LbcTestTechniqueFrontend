import type { NextApiRequest, NextApiResponse } from 'next'
import { getConversations } from '@/features/conversations/data/getConversations'
import { toConversationSummaries } from '@/features/conversations/domain/conversationSummary'
import { parseConversationId } from '@/features/conversations/domain/parseConversationId'
import { getMessages } from '@/features/messages/data/getMessages'
import { toDisplayedMessages } from '@/features/messages/domain/displayedMessage'
import { readExpectedUser } from '@/features/users/data/loggedUser'
import { reportApiError } from '@/shared/api'
import { watchChanges } from '@/shared/changeSignal'
import { toLocale, type Locale } from '@/shared/i18n/locales'

const CHECK_INTERVAL_MS = 2_000
// The host stops a function that lasts too long. End before it does: the browser connects again after one second
const CONNECTION_DURATION_MS = 50_000
const RECONNECTION_DELAY_MS = 1_000

export const config = { maxDuration: 60 }

// The props of the pages that can change while they are open
const getUpdate = async (userId: number, conversationId: number | null, locale: Locale) => {
  const { conversations, rejectedCount } = await getConversations(userId)
  const list = {
    conversations: toConversationSummaries(conversations, userId, locale),
    hasHiddenConversations: rejectedCount > 0,
  }

  // The API does not check who reads the messages: only send those of the user's own conversations
  if (conversationId === null || !conversations.some(({ id }) => id === conversationId)) {
    return list
  }

  const { messages, rejectedCount: rejectedMessages } = await getMessages(conversationId)

  return {
    ...list,
    messages: toDisplayedMessages(messages, userId, locale),
    hasHiddenMessages: rejectedMessages > 0,
  }
}

// Server-Sent Events: the answer stays open, and an update is written in it at each change
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const { query } = req

  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET')
    res.status(405).json({ error: 'Method not allowed' })
    return
  }

  const user = readExpectedUser(req.cookies, Number(query.userId))

  if (!user) {
    res.setHeader('Cache-Control', 'private, no-store')
    res.status(401).json({ error: 'Another user is chosen' })
    return
  }

  const conversationId = parseConversationId(query.conversationId)
  const locale = toLocale(String(query.locale))
  const changes = watchChanges(user.id)
  const end = Date.now() + CONNECTION_DURATION_MS
  let isOpen = true
  let hasFailed = false
  let lastUpdate = ''

  res.on('close', () => {
    isOpen = false
    changes.stop()
  })
  // no-transform: compression would keep the updates until the end
  res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'private, no-store, no-transform' })
  res.write(`retry: ${RECONNECTION_DELAY_MS}\n\n`)

  while (isOpen && Date.now() < end) {
    try {
      const update = JSON.stringify(await getUpdate(user.id, conversationId, locale))

      // A line that starts with ":" is ignored by the browser. It shows the proxies that the connection is alive
      res.write(update === lastUpdate ? ':\n\n' : `data: ${update}\n\n`)
      lastUpdate = update
      hasFailed = false
    } catch (error) {
      // The page keeps what it displays. One line in the logs, not one every two seconds
      if (!hasFailed) {
        reportApiError('Live updates unavailable:', error)
      }

      hasFailed = true
    }

    await changes.wait(CHECK_INTERVAL_MS)
  }

  changes.stop()
  res.end()
}
