/** @jest-environment node */
import type { NextApiRequest, NextApiResponse } from 'next'
import handler, { config } from '../pages/api/conversations'

type Answer = () => Promise<unknown>

const originalFetch = global.fetch
const fetchMock = jest.fn()

const conversations = [
  {
    id: 1,
    recipientId: 2,
    recipientNickname: 'Jeremie',
    senderId: 1,
    senderNickname: 'Thibaut',
    lastMessageTimestamp: 1625637849,
  },
  {
    id: 3,
    recipientId: 1,
    recipientNickname: 'Thibaut',
    senderId: 4,
    senderNickname: 'Elodie',
    lastMessageTimestamp: 1625648667,
  },
]
const users = ['Thibaut', 'Jeremie', 'Patrick', 'Elodie', 'Camille'].map((nickname, index) => ({
  id: index + 1,
  nickname,
  token: 'secret',
}))

const json = (body: unknown, status = 200): Answer => async () => Response.json(body, { status })
const isWrite = (init: RequestInit) => init.method === 'POST'
const getWrites = () => fetchMock.mock.calls.filter(([, init]) => isWrite(init))

const mockApi = (answers: Partial<Record<'conversations' | 'users' | 'write', Answer>> = {}) => {
  const api = { conversations: json(conversations), users: json(users), write: json({ id: 9 }, 201), ...answers }

  fetchMock.mockImplementation((url: string, init: RequestInit) => {
    if (isWrite(init)) {
      return api.write()
    }

    return url.endsWith('/users') ? api.users() : api.conversations()
  })
}

const post = async (body: object, request = {}) => {
  const res = { setHeader: jest.fn(), status: jest.fn(), json: jest.fn() }
  res.status.mockReturnValue(res)
  const headers = { 'content-type': 'application/json', 'sec-fetch-site': 'same-origin' }
  await handler(
    { method: 'POST', headers, cookies: { user: '1:Thibaut' }, query: {}, body: { userId: 1, ...body }, ...request } as unknown as NextApiRequest,
    res as unknown as NextApiResponse,
  )

  return { status: res.status.mock.calls[0][0], answer: res.json.mock.calls[0][0] }
}

beforeEach(() => {
  global.fetch = fetchMock
  jest.spyOn(console, 'error').mockImplementation(() => {})
  jest.spyOn(Date, 'now').mockReturnValue(1625648667999)
  mockApi()
})

afterEach(() => {
  global.fetch = originalFetch
  fetchMock.mockReset()
  jest.restoreAllMocks()
})

describe('POST /api/conversations', () => {
  it.each([
    ['I started', 2, 1],
    ['the other person started', 4, 3],
  ])('opens the existing conversation %s, without a write', async (_case, recipientId, conversationId) => {
    await expect(post({ recipientId })).resolves.toEqual({ status: 200, answer: { conversationId } })
    expect(getWrites()).toHaveLength(0)
  })

  it('creates one complete conversation, with names and a sender the browser cannot choose', async () => {
    const result = await post({ recipientId: 5, senderId: 2, senderNickname: 'Pirate', recipientNickname: 'Pirate' })

    expect(result).toEqual({ status: 201, answer: { conversationId: 9 } })
    expect(getWrites()).toHaveLength(1)
    const [[url, init]] = getWrites()
    expect(url).toMatch(/\/conversations\/1$/)
    expect(JSON.parse(init.body)).toEqual({
      recipientId: 5,
      recipientNickname: 'Camille',
      senderId: 1,
      senderNickname: 'Thibaut',
      lastMessageTimestamp: 1625648667,
    })
  })

  it.each([[1], ['5'], [0], [1.5], [null], [undefined]])(
    'answers 400 to the recipient %j, without calling the API',
    async (recipientId) => {
      await expect(post({ recipientId })).resolves.toMatchObject({ status: 400 })
      expect(fetchMock).not.toHaveBeenCalled()
    },
  )

  it('opens the conversation that someone else created at the same moment', async () => {
    const createdMeanwhile = { ...conversations[0], id: 12, recipientId: 5, recipientNickname: 'Camille' }
    const read = jest
      .fn<Promise<unknown>, []>()
      .mockImplementationOnce(json(conversations))
      .mockImplementationOnce(json([...conversations, createdMeanwhile]))
    mockApi({ conversations: read, write: json({}, 409) })

    await expect(post({ recipientId: 5 })).resolves.toEqual({ status: 200, answer: { conversationId: 12 } })
    expect(getWrites()).toHaveLength(1)
  })

  it('answers 503 when a refused conversation cannot be found', async () => {
    mockApi({ write: json({}, 409) })

    await expect(post({ recipientId: 5 })).resolves.toMatchObject({ status: 503 })
  })

  it('answers 404 to an unknown user, without a write', async () => {
    await expect(post({ recipientId: 99 })).resolves.toMatchObject({ status: 404 })
    expect(getWrites()).toHaveLength(0)
  })

  it('answers 403 to another site, without calling the API', async () => {
    const headers = { 'content-type': 'application/json', 'sec-fetch-site': 'cross-site' }

    await expect(post({ recipientId: 5 }, { headers })).resolves.toMatchObject({ status: 403 })
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it.each<[string, Parameters<typeof mockApi>[0]]>([
    ['the conversations cannot be read', { conversations: json({}, 500) }],
    ['the users cannot be read', { users: json({}, 500) }],
    ['my own user is missing', { users: json(users.slice(1)) }],
  ])('answers 503 without a write when %s', async (_case, answers) => {
    mockApi(answers)

    await expect(post({ recipientId: 5 })).resolves.toMatchObject({ status: 503 })
    expect(getWrites()).toHaveLength(0)
  })

  it.each([
    [503, 503],
    [504, 500],
  ])('answers %i when the write gets %i, without repeating it or leaking a token', async (expected, status) => {
    mockApi({ write: json({ token: 'secret' }, status) })

    const { status: received, answer } = await post({ recipientId: 5 })

    expect(received).toBe(expected)
    expect(getWrites()).toHaveLength(1)
    expect(JSON.stringify([answer, jest.mocked(console.error).mock.calls])).not.toContain('secret')
  })

  it.each([
    ['nobody is chosen', {}, 1],
    ['someone else was chosen in another tab', { user: '2:Jeremie' }, 1],
    ['the page does not say for whom it was opened', { user: '1:Thibaut' }, undefined],
  ])('answers 401 when %s, without calling the API', async (_case, cookies, userId) => {
    const { status } = await post({ recipientId: 5, userId }, { cookies })

    expect(status).toBe(401)
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('limits the size of a request', () => {
    expect(config.api.bodyParser.sizeLimit).toBe('16kb')
  })
})
