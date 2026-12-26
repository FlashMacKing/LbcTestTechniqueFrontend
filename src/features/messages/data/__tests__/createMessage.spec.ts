/** @jest-environment node */
import { createMessage } from '../createMessage'

const originalFetch = global.fetch
const fetchMock = jest.fn()

const message = { conversationId: 7, authorId: 1, timestamp: 1625637849, body: 'Bonjour' }

beforeEach(() => {
  global.fetch = fetchMock
})

afterEach(() => {
  global.fetch = originalFetch
  fetchMock.mockReset()
})

describe('createMessage', () => {
  it('sends the complete message and returns it with the id the API gave', async () => {
    // The swagger file only promises an id
    fetchMock.mockResolvedValue(Response.json({ id: 12 }, { status: 201 }))

    await expect(createMessage(message)).resolves.toEqual({ ...message, id: 12 })
    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toMatch(/\/messages\/7$/)
    expect(JSON.parse(init.body)).toEqual(message)
  })
})
