export interface Conversation {
  id: number
  recipientId: number
  recipientNickname: string
  senderId: number
  senderNickname: string,
  lastMessageTimestamp: number,
  // Missing when nobody has written yet, or when the API does not say it
  lastMessageAuthorId?: number
}