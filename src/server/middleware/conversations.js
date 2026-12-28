// The API never updates the date, so take the most recent message into account. Its author is added
const addLastMessage = (conversation, messages) => {
  const lastMessage = messages
    .filter(({ conversationId, timestamp }) => conversationId === conversation.id && timestamp > 0)
    .sort((a, b) => b.timestamp - a.timestamp || b.id - a.id)[0]

  return lastMessage
    ? {
        ...conversation,
        lastMessageTimestamp: Math.max(lastMessage.timestamp, conversation.lastMessageTimestamp),
        lastMessageAuthorId: lastMessage.authorId,
      }
    : conversation
}

// Need this middleware to catch some requests
// and return both conversations where userId is sender or recipient
module.exports = (req, res, next) => {
  if (/conversations/.test(req.url) && req.method === 'GET') {
    const userId = req.query?.senderId
    // Read the live data at each request: a copy of db.json would miss what was created since the start
    const { conversations = [], messages = [] } = req.app.db.getState()
    const result = conversations
      .filter(conv => conv.senderId == userId || conv.recipientId == userId)
      .map(conv => addLastMessage(conv, messages))

    res.status(200).json(result)
    return
  }

  next()
}
