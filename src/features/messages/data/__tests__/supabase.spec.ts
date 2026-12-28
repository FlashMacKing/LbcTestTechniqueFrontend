/** @jest-environment node */
import { createMessage } from '../createMessage'
import { getMessages } from '../getMessages'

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

const row = { id: 4, conversationId: 7, authorId: 2, body: 'Bonjour', date: '2021-07-07T09:04:27+00:00' }
const message = { id: 4, conversationId: 7, authorId: 2, body: 'Bonjour', timestamp: 1625648667 }

describe('messages in Supabase', () => {
  it('returns the same messages as the API of the exercise', async () => {
    fetchMock.mockResolvedValue(Response.json([row]))

    await expect(getMessages(7)).resolves.toEqual({ messages: [message], rejectedCount: 0 })
  })

  it('asks for the messages of one conversation, the most recent first', async () => {
    fetchMock.mockResolvedValue(Response.json([]))

    await getMessages(7)

    expect(getRequest()).toMatchObject({
      pathname: '/rest/v1/messages',
      query: { conversation_id: 'eq.7', order: 'created_at.desc,id.desc' },
    })
  })

  it.each([
    ['a row that is not an object', null],
    ['a missing date', { ...row, date: undefined }],
    ['a date that is not valid', { ...row, date: 'yesterday' }],
    ['a message from another conversation', { ...row, conversationId: 8 }],
  ])('drops and counts %s', async (_case, malformedRow) => {
    fetchMock.mockResolvedValue(Response.json([malformedRow, row]))

    await expect(getMessages(7)).resolves.toEqual({ messages: [message], rejectedCount: 1 })
  })

  it('saves a message and returns it with its new id', async () => {
    fetchMock.mockResolvedValue(Response.json({ id: 1000 }, { status: 201 }))
    const { id: _id, ...newMessage } = message

    await expect(createMessage(newMessage)).resolves.toEqual({ ...message, id: 1000 })
    const { pathname, query, init } = getRequest()
    expect(pathname).toBe('/rest/v1/messages')
    expect(query).toEqual({ select: 'id' })
    expect(JSON.parse(init.body)).toEqual({
      conversation_id: 7,
      author_id: 2,
      body: 'Bonjour',
      created_at: '2021-07-07T09:04:27.000Z',
    })
  })
})
