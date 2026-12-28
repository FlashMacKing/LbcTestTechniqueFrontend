/** @jest-environment node */
import middleware from '../conversations'

const createConversation = (id: number, senderId: number, recipientId: number, lastMessageTimestamp?: number) => ({
  id,
  senderId,
  recipientId,
  lastMessageTimestamp,
})

const createDb = () => ({
  conversations: [createConversation(1, 1, 2, 100), createConversation(2, 3, 1, 200), createConversation(3, 2, 3, 300)],
  messages: [
    { id: 1, conversationId: 1, timestamp: 150, authorId: 2 },
    { id: 2, conversationId: 1, timestamp: 120, authorId: 1 },
    { id: 3, conversationId: 2, timestamp: 50, authorId: 3 },
    { id: 4, conversationId: 2 },
    { id: 5, conversationId: 3, timestamp: 999 },
  ],
})

const call = (state: object, request: object = {}) => {
  const res = { status: jest.fn(), json: jest.fn() }
  res.status.mockReturnValue(res)
  const next = jest.fn()
  const req = {
    method: 'GET',
    url: '/conversations?senderId=1',
    query: { senderId: '1' },
    app: { db: { getState: () => state } },
    ...request,
  }

  middleware(req, res, next)

  return { rows: res.json.mock.calls[0]?.[0], next }
}

describe('conversations middleware', () => {
  it('returns the conversations the user sent or received, with the date and the author of their last message', () => {
    expect(call(createDb()).rows).toEqual([
      { ...createConversation(1, 1, 2, 150), lastMessageAuthorId: 2 },
      { ...createConversation(2, 3, 1, 200), lastMessageAuthorId: 3 },
    ])
  })

  it('returns a conversation created after the start', () => {
    const db = createDb()
    call(db)
    const created = createConversation(4, 1, 5, 400)

    expect(call({ ...db, conversations: [...db.conversations, created] }).rows).toContainEqual(created)
  })

  it('does not change the stored conversations', () => {
    const db = createDb()

    call(db)

    expect(db).toEqual(createDb())
  })

  it.each([
    ['a write', { method: 'POST' }],
    ['another address', { url: '/messages?conversationId=1' }],
  ])('leaves %s to JSON Server', (_case, request) => {
    const { rows, next } = call(createDb(), request)

    expect(rows).toBeUndefined()
    expect(next).toHaveBeenCalledTimes(1)
  })
})
