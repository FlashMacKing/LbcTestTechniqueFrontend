/** @jest-environment node */
import { createConversation } from '../createConversation'

const originalFetch = global.fetch
const fetchMock = jest.fn()

const conversation = {
  recipientId: 5,
  recipientNickname: 'Camille',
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

describe('createConversation', () => {
  it('sends the complete conversation and returns its id', async () => {
    fetchMock.mockResolvedValue(Response.json({ id: 9 }, { status: 201 }))

    await expect(createConversation(conversation)).resolves.toBe(9)
    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toMatch(/\/conversations\/1$/)
    expect(JSON.parse(init.body)).toEqual(conversation)
  })
})
