import type { NextApiRequest, NextApiResponse } from 'next'
import { getConversations } from '@/features/conversations/data/getConversations'
import { parseConversationId } from '@/features/conversations/domain/parseConversationId'
import { createMessage } from '@/features/messages/data/createMessage'
import { toDisplayedMessages } from '@/features/messages/domain/displayedMessage'
import { parseMessageBody } from '@/features/messages/domain/messageBody'
import { getLoggedUserId } from '@/features/users/domain/getLoggedUserId'
import { acceptJsonPost, sendWriteError } from '@/shared/apiRoute'

export const config = { api: { bodyParser: { sizeLimit: '16kb' } } }

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const received = acceptJsonPost(req, res)

  if (!received) {
    return
  }

  const conversationId = parseConversationId(req.query.id)

  if (conversationId === null) {
    res.status(404).json({ error: 'Conversation not found' })
    return
  }

  const body = parseMessageBody(received.body)

  if (body === null) {
    res.status(400).json({ error: 'Invalid message' })
    return
  }

  const userId = getLoggedUserId()

  try {
    // The API does not check who writes: only accept the user's own conversations
    const { conversations } = await getConversations(userId)

    if (!conversations.some(({ id }) => id === conversationId)) {
      res.status(404).json({ error: 'Conversation not found' })
      return
    }

    // The author and the date never come from the browser
    const message = await createMessage({
      conversationId,
      authorId: userId,
      timestamp: Math.floor(Date.now() / 1000),
      body,
    })
    const [displayedMessage] = toDisplayedMessages([message], userId)

    res.status(201).json({ message: displayedMessage })
  } catch (error) {
    sendWriteError(res, 'Message not sent:', error)
  }
}
