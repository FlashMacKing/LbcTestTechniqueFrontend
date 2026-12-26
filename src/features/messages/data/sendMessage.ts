import { postToApp } from '@/shared/browserApi'
import { isPositiveInteger } from '@/shared/validation'
import type { WriteFailure } from '@/shared/writeFailure'
import type { DisplayedMessage } from '../domain/displayedMessage'

type SendMessageResult = { ok: true; message: DisplayedMessage } | { ok: false; failure: WriteFailure }

const parseSentMessage = (data: unknown): DisplayedMessage | null => {
  if (typeof data !== 'object' || data === null || !('message' in data)) {
    return null
  }

  if (typeof data.message !== 'object' || data.message === null) {
    return null
  }

  const fields: Partial<Record<keyof DisplayedMessage, unknown>> = data.message
  const { id, isMine, body, dateTime, dayLabel, timeLabel } = fields

  if (
    !isPositiveInteger(id) ||
    typeof isMine !== 'boolean' ||
    typeof body !== 'string' ||
    typeof dateTime !== 'string' ||
    typeof dayLabel !== 'string' ||
    typeof timeLabel !== 'string'
  ) {
    return null
  }

  return { id, isMine, body, dateTime, dayLabel, timeLabel }
}

// Runs in the browser
export const sendMessage = async (conversationId: number, body: string): Promise<SendMessageResult> => {
  const result = await postToApp(`/api/conversations/${conversationId}/messages`, { body })

  if (!result.ok) {
    return result
  }

  const message = parseSentMessage(result.data)

  return message ? { ok: true, message } : { ok: false, failure: 'uncertain' }
}
