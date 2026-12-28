/** @jest-environment node */
import { createConversation } from '../createConversation'
import { getConversations } from '../getConversations'

const originalFetch = global.fetch
const originalEnv = process.env
const fetchMock = jest.fn()

beforeEach(() => {
  global.fetch = fetchMock
  process.env = { ...originalEnv, SUPABASE_URL: 'https://project.supabase.co', SUPABASE_SECRET_KEY: 'test-key' }
})

afterEach(() => {
  global.fetch = originalFetch
  process.env = originalEnv
  fetchMock.mockReset()
})

const getRequest = () => {
  const [url, init] = fetchMock.mock.calls[0]
  const { pathname, searchParams } = new URL(url)

  return { pathname, query: Object.fromEntries(searchParams), init }
}

const row = {
  id: 1,
  senderId: 1,
  recipientId: 2,
  date: '2021-07-07T09:04:27.654321+00:00',
  sender: { nickname: 'Thibaut' },
  recipient: { nickname: 'Jeremie' },
  messages: [{ author_id: 2 }],
}
const conversation = {
  id: 1,
  senderId: 1,
  senderNickname: 'Thibaut',
  recipientId: 2,
  recipientNickname: 'Jeremie',
  lastMessageTimestamp: 1625648667,
  lastMessageAuthorId: 2,
}

describe('conversations in Supabase', () => {
  it('returns the same conversations as the API of the exercise', async () => {
    fetchMock.mockResolvedValue(Response.json([row]))

    await expect(getConversations(1)).resolves.toEqual({ conversations: [conversation], rejectedCount: 0 })
  })

  it('asks for the conversations the user started or received, the most recent first', async () => {
    fetchMock.mockResolvedValue(Response.json([]))

    await getConversations(4)

    expect(getRequest()).toMatchObject({
      pathname: '/rest/v1/conversations',
      query: {
        or: '(sender_id.eq.4,recipient_id.eq.4)',
        order: 'last_message_at.desc,id.desc',
        'messages.order': 'created_at.desc,id.desc',
        'messages.limit': '1',
      },
    })
  })

  it('accepts a conversation without any message', async () => {
    fetchMock.mockResolvedValue(Response.json([{ ...row, messages: [] }]))
    const { lastMessageAuthorId: _author, ...withoutAuthor } = conversation

    await expect(getConversations(1)).resolves.toEqual({ conversations: [withoutAuthor], rejectedCount: 0 })
  })

  it.each([
    ['a row that is not an object', null],
    ['a missing person', { ...row, recipient: null }],
    ['a person without a name', { ...row, sender: {} }],
    ['a date that is not valid', { ...row, date: 'yesterday' }],
    ['a missing date', { ...row, date: null }],
    ['a conversation between other users', { ...row, senderId: 3 }],
  ])('drops and counts %s', async (_case, malformedRow) => {
    fetchMock.mockResolvedValue(Response.json([malformedRow, row]))

    await expect(getConversations(1)).resolves.toEqual({ conversations: [conversation], rejectedCount: 1 })
  })

  it('creates a conversation with links to the people, not copies of their names', async () => {
    fetchMock.mockResolvedValue(Response.json({ id: 1000 }, { status: 201 }))
    const { id: _id, ...newConversation } = conversation

    await expect(createConversation(newConversation)).resolves.toBe(1000)
    const { pathname, query, init } = getRequest()
    expect(pathname).toBe('/rest/v1/conversations')
    expect(query).toEqual({ select: 'id' })
    expect(JSON.parse(init.body)).toEqual({
      sender_id: 1,
      recipient_id: 2,
      last_message_at: '2021-07-07T09:04:27.000Z',
    })
  })
})
