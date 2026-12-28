import { postToApp } from '@/shared/browserApi'
import { isPositiveInteger } from '@/shared/validation'
import type { WriteFailure } from '@/shared/writeFailure'

type OpenConversationResult = { ok: true; conversationId: number } | { ok: false; failure: WriteFailure }

// Runs in the browser. Opens the existing conversation with this person, or creates it.
// userId is the person the page was opened for: the server refuses if it is now someone else
export const openConversation = async (userId: number, recipientId: number): Promise<OpenConversationResult> => {
  const result = await postToApp('/api/conversations', { userId, recipientId })

  if (!result.ok) {
    return result
  }

  const { data } = result

  if (typeof data !== 'object' || data === null || !('conversationId' in data) || !isPositiveInteger(data.conversationId)) {
    return { ok: false, failure: 'uncertain' }
  }

  return { ok: true, conversationId: data.conversationId }
}
