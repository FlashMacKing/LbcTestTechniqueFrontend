import { postToApp } from '@/shared/browserApi'
import { isPositiveInteger } from '@/shared/validation'
import type { WriteFailure } from '@/shared/writeFailure'
import type { SentMessage } from '../domain/displayedMessage'

type SendMessageResult = { ok: true; message: SentMessage } | { ok: false; failure: WriteFailure }

const parseSentMessage = (data: unknown): SentMessage | null => {
  if (typeof data !== 'object' || data === null || !('message' in data)) {
    return null
  }

  if (typeof data.message !== 'object' || data.message === null) {
    return null
  }

  const fields: Partial<Record<keyof SentMessage, unknown>> = data.message
  const { id, isMine, body, dateTime } = fields

  if (
    !isPositiveInteger(id) ||
    typeof isMine !== 'boolean' ||
    typeof body !== 'string' ||
    typeof dateTime !== 'string' ||
    Number.isNaN(Date.parse(dateTime))
  ) {
    return null
  }

  return { id, isMine, body, dateTime }
}

// Runs in the browser. userId is the person the page was opened for: the server refuses if it is now someone else
export const sendMessage = async (userId: number, conversationId: number, body: string): Promise<SendMessageResult> => {
  const result = await postToApp(`/api/conversations/${conversationId}/messages`, { userId, body })

  if (!result.ok) {
    return result
  }

  const message = parseSentMessage(result.data)

  return message ? { ok: true, message } : { ok: false, failure: 'uncertain' }
}
