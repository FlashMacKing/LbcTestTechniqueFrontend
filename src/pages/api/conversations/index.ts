import type { NextApiRequest, NextApiResponse } from 'next'
import { createConversation } from '@/features/conversations/data/createConversation'
import { getConversations } from '@/features/conversations/data/getConversations'
import { findConversationWith } from '@/features/conversations/domain/findConversationWith'
import { getUsers } from '@/features/users/data/getUsers'
import { readExpectedUser } from '@/features/users/data/loggedUser'
import { ApiError } from '@/shared/api'
import { acceptJsonPost, sendWriteError } from '@/shared/apiRoute'
import { announceChange } from '@/shared/changeSignal'
import { isPositiveInteger } from '@/shared/validation'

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

  const { recipientId } = received
  const userId = user.id

  if (!isPositiveInteger(recipientId) || recipientId === userId) {
    res.status(400).json({ error: 'Invalid recipient' })
    return
  }

  try {
    const [{ conversations }, { users }] = await Promise.all([getConversations(userId), getUsers()])
    const existing = findConversationWith(conversations, userId, recipientId)

    if (existing) {
      res.status(200).json({ conversationId: existing.id })
      return
    }

    const recipient = users.find(({ id }) => id === recipientId)

    if (!recipient) {
      res.status(404).json({ error: 'User not found' })
      return
    }

    const sender = users.find(({ id }) => id === userId)

    if (!sender) {
      throw new ApiError('invalid-response')
    }

    try {
      const conversationId = await createConversation({
        recipientId,
        recipientNickname: recipient.nickname,
        senderId: userId,
        senderNickname: sender.nickname,
        lastMessageTimestamp: Math.floor(Date.now() / 1000),
      })

      announceChange([userId, recipientId])
      res.status(201).json({ conversationId })
    } catch (error) {
      // Supabase refuses a second conversation between two people: open the one just created by someone else
      const isDuplicate = error instanceof ApiError && error.status === 409
      const latest = isDuplicate ? findConversationWith((await getConversations(userId)).conversations, userId, recipientId) : undefined

      if (!latest) {
        throw error
      }

      res.status(200).json({ conversationId: latest.id })
    }
  } catch (error) {
    sendWriteError(res, 'Conversation not opened:', error)
  }
}
