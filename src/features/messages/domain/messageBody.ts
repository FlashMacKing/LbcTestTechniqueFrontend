export const MAX_MESSAGE_LENGTH = 2000

// Returns the text to send, or null when it is empty, too long or not text
export const parseMessageBody = (value: unknown): string | null => {
  if (typeof value !== 'string') {
    return null
  }

  const body = value.trim()

  return body.length > 0 && body.length <= MAX_MESSAGE_LENGTH ? body : null
}
