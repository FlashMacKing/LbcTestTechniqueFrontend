/** @jest-environment node */
import { getMessages } from '../getMessages'

const originalFetch = global.fetch
const fetchMock = jest.fn()

const validRow = { id: 1, conversationId: 7, authorId: 2, timestamp: 1625637849, body: 'Bonjour' }

beforeEach(() => {
  global.fetch = fetchMock
})

afterEach(() => {
  global.fetch = originalFetch
  fetchMock.mockReset()
})

describe('getMessages', () => {
  it('requests the messages of the conversation', async () => {
    fetchMock.mockResolvedValue(Response.json([validRow]))

    await expect(getMessages(7)).resolves.toEqual({ messages: [validRow], rejectedCount: 0 })
    expect(fetchMock).toHaveBeenCalledWith(expect.stringMatching(/\/messages\/7$/), expect.anything())
  })

  it('accepts a conversation without messages', async () => {
    fetchMock.mockResolvedValue(Response.json([]))

    await expect(getMessages(7)).resolves.toEqual({ messages: [], rejectedCount: 0 })
  })

  it('accepts a blank message, like the API', async () => {
    fetchMock.mockResolvedValue(Response.json([{ ...validRow, body: '' }]))

    await expect(getMessages(7)).resolves.toEqual({ messages: [{ ...validRow, body: '' }], rejectedCount: 0 })
  })

  it('drops the unknown fields', async () => {
    fetchMock.mockResolvedValue(Response.json([{ ...validRow, token: 'secret' }]))

    await expect(getMessages(7)).resolves.toEqual({ messages: [validRow], rejectedCount: 0 })
  })

  it.each([
    ['a row that is not an object', null],
    ['an id sent as text', { ...validRow, id: '2' }],
    ['a missing author', { ...validRow, authorId: undefined }],
    ['a message of another conversation', { ...validRow, conversationId: 8 }],
    ['a date sent as text', { ...validRow, timestamp: '2021-07-07' }],
    ['a timestamp beyond the supported dates', { ...validRow, timestamp: 8.64e12 + 1 }],
    ['a body that is not text', { ...validRow, body: { html: '<b>Bonjour</b>' } }],
  ])('drops and counts %s', async (_case, malformedRow) => {
    fetchMock.mockResolvedValue(Response.json([malformedRow, validRow]))

    await expect(getMessages(7)).resolves.toEqual({ messages: [validRow], rejectedCount: 1 })
  })
})
