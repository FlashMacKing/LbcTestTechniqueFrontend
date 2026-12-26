// The API never updates this date, so take the most recent message into account
const getLastMessageTimestamp = (conversation, messages) =>
  messages
    .filter(({ conversationId }) => conversationId === conversation.id)
    .reduce(
      (latest, { timestamp }) => (timestamp > latest ? timestamp : latest),
      conversation.lastMessageTimestamp
    )

// Need this middleware to catch some requests
// and return both conversations where userId is sender or recipient
module.exports = (req, res, next) => {
  if (/conversations/.test(req.url) && req.method === 'GET') {
    const userId = req.query?.senderId
    // Read the live data at each request: a copy of db.json would miss what was created since the start
    const { conversations = [], messages = [] } = req.app.db.getState()
    const result = conversations
      .filter(conv => conv.senderId == userId || conv.recipientId == userId)
      .map(conv => ({ ...conv, lastMessageTimestamp: getLastMessageTimestamp(conv, messages) }))

    res.status(200).json(result)
    return
  }

  next()
}
