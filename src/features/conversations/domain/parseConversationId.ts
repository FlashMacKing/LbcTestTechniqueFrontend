import type { Conversation } from './conversation'

export const parseConversationId = (value: string | string[] | undefined): Conversation['id'] | null => {
  if (typeof value !== 'string' || !/^[1-9]\d*$/.test(value)) {
    return null
  }

  const id = Number(value)

  return Number.isSafeInteger(id) ? id : null
}
