import type { NextApiRequest, NextApiResponse } from 'next'
import { getConversations } from '@/features/conversations/data/getConversations'
import { parseConversationId } from '@/features/conversations/domain/parseConversationId'
import { createMessage } from '@/features/messages/data/createMessage'
import { toSentMessage } from '@/features/messages/domain/displayedMessage'
import { parseMessageBody } from '@/features/messages/domain/messageBody'
import { readExpectedUser } from '@/features/users/data/loggedUser'
import { acceptJsonPost, sendWriteError } from '@/shared/apiRoute'
import { announceChange } from '@/shared/changeSignal'

export const config = { api: { bodyParser: { sizeLimit: '16kb' } } }

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const received = acceptJsonPost(req, res)

  if (!received) {
    return
  }

  const user = readExpectedUser(req.cookies, received.userId)

  if (!user) {
    res.status(401).json({ error: 'Another user is chosen' })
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

  try {
    // The API does not check who writes: only accept the user's own conversations
    const { conversations } = await getConversations(user.id)
    const conversation = conversations.find(({ id }) => id === conversationId)

    if (!conversation) {
      res.status(404).json({ error: 'Conversation not found' })
      return
    }

    // The author and the date never come from the browser
    const message = await createMessage({
      conversationId,
      authorId: user.id,
      timestamp: Math.floor(Date.now() / 1000),
      body,
    })

    announceChange([conversation.senderId, conversation.recipientId])
    res.status(201).json({ message: toSentMessage(message, user.id) })
  } catch (error) {
    sendWriteError(res, 'Message not sent:', error)
  }
}
