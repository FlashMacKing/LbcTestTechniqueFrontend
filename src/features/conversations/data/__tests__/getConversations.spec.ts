/** @jest-environment node */
import { getConversations } from '../getConversations'

const originalFetch = global.fetch
const fetchMock = jest.fn()

const validRow = {
  id: 1,
  recipientId: 2,
  recipientNickname: 'Jeremie',
  senderId: 1,
  senderNickname: 'Thibaut',
  lastMessageTimestamp: 1625637849,
}

beforeEach(() => {
  global.fetch = fetchMock
})

afterEach(() => {
  global.fetch = originalFetch
  fetchMock.mockReset()
})

describe('getConversations', () => {
  it('requests the conversations of the user', async () => {
    fetchMock.mockResolvedValue(Response.json([validRow]))

    await expect(getConversations(1)).resolves.toEqual({ conversations: [validRow], rejectedCount: 0 })
    expect(fetchMock).toHaveBeenCalledWith(expect.stringMatching(/\/conversations\/1$/), expect.anything())
  })

  it('accepts a user without conversations', async () => {
    fetchMock.mockResolvedValue(Response.json([]))

    await expect(getConversations(1)).resolves.toEqual({ conversations: [], rejectedCount: 0 })
  })

  it('drops the unknown fields', async () => {
    fetchMock.mockResolvedValue(Response.json([{ ...validRow, token: 'secret' }]))

    await expect(getConversations(1)).resolves.toEqual({ conversations: [validRow], rejectedCount: 0 })
  })

  it.each([
    ['a row that is not an object', null],
    ['an id sent as text', { ...validRow, id: '2' }],
    ['a negative id', { ...validRow, id: -2 }],
    ['a missing nickname', { ...validRow, senderNickname: undefined }],
    ['a blank nickname', { ...validRow, recipientNickname: '  ' }],
    ['a missing timestamp', { ...validRow, lastMessageTimestamp: undefined }],
    ['a decimal timestamp', { ...validRow, lastMessageTimestamp: 1625637849.5 }],
    ['a timestamp beyond the supported dates', { ...validRow, lastMessageTimestamp: 8.64e12 + 1 }],
    ['a conversation between other users', { ...validRow, senderId: 3 }],
  ])('drops and counts %s', async (_case, malformedRow) => {
    fetchMock.mockResolvedValue(Response.json([malformedRow, validRow]))

    await expect(getConversations(1)).resolves.toEqual({ conversations: [validRow], rejectedCount: 1 })
  })

  it.each([
    ['is not an array', { conversations: [validRow] }],
    ['has only malformed rows', [{ id: 1 }, null]],
  ])('fails when the response %s', async (_case, body) => {
    fetchMock.mockResolvedValue(Response.json(body))

    await expect(getConversations(1)).rejects.toMatchObject({ kind: 'invalid-response' })
  })
})
