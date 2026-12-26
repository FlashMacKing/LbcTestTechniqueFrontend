import { postToApp } from '@/shared/browserApi'
import { isPositiveInteger } from '@/shared/validation'
import type { WriteFailure } from '@/shared/writeFailure'

type OpenConversationResult = { ok: true; conversationId: number } | { ok: false; failure: WriteFailure }

// Runs in the browser. Opens the existing conversation with this person, or creates it
export const openConversation = async (recipientId: number): Promise<OpenConversationResult> => {
  const result = await postToApp('/api/conversations', { recipientId })

  if (!result.ok) {
    return result
  }

  const { data } = result

  if (typeof data !== 'object' || data === null || !('conversationId' in data) || !isPositiveInteger(data.conversationId)) {
    return { ok: false, failure: 'uncertain' }
  }

  return { ok: true, conversationId: data.conversationId }
}
