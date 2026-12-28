/** @jest-environment node */
import type { NextApiRequest, NextApiResponse } from 'next'
import { watchChanges } from '@/shared/changeSignal'
import handler, { config } from '../pages/api/conversations/[id]/messages'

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
]

const isWrite = ([, init]: [string, RequestInit]) => init.method === 'POST'
const getWrites = () => fetchMock.mock.calls.filter((call) => isWrite(call as [string, RequestInit]))

const mockApi = ({
  read = async () => Response.json(conversations),
  write = async () => Response.json({ id: 12 }, { status: 201 }),
}: { read?: Answer; write?: Answer } = {}) =>
  fetchMock.mockImplementation((...call: [string, RequestInit]) => (isWrite(call) ? write() : read()))

const post = async (body: object, id: string = '1', request = {}) => {
  const res = { setHeader: jest.fn(), status: jest.fn(), json: jest.fn() }
  res.status.mockReturnValue(res)
  const headers = { 'content-type': 'application/json', 'sec-fetch-site': 'same-origin' }
  await handler(
    { method: 'POST', headers, cookies: { user: '1:Thibaut' }, query: { id }, body: { userId: 1, ...body }, ...request } as unknown as NextApiRequest,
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

describe('POST /api/conversations/[id]/messages', () => {
  it('saves the message once and returns only what the page displays', async () => {
    const { status, answer } = await post({ body: '  Bonjour  ' })

    expect(status).toBe(201)
    expect(answer).toEqual({
      message: {
        id: 12,
        isMine: true,
        body: 'Bonjour',
        dateTime: '2021-07-07T09:04:27.000Z',
      },
    })
    expect(getWrites()).toHaveLength(1)
  })

  it('decides the author, the conversation and the date itself', async () => {
    await post({ body: 'Bonjour', id: 99, authorId: 2, conversationId: 3, timestamp: 1, token: 'x' })

    const [[url, init]] = getWrites()
    expect(url).toMatch(/\/messages\/1$/)
    expect(JSON.parse(init.body)).toEqual({ conversationId: 1, authorId: 1, timestamp: 1625648667, body: 'Bonjour' })
  })

  it.each(['2', '999', '0', 'abc', '1.5'])('answers 404 to the conversation %s, without a write', async (id) => {
    const { status } = await post({ body: 'Bonjour' }, id)

    expect(status).toBe(404)
    expect(getWrites()).toHaveLength(0)
  })

  it.each([[{}], [{ body: ' ' }], [{ body: 12 }], [{ body: 'a'.repeat(2001) }]])(
    'answers 400 to an invalid message, without calling the API',
    async (body) => {
      const { status } = await post(body)

      expect(status).toBe(400)
      expect(fetchMock).not.toHaveBeenCalled()
    },
  )

  it.each([
    [405, { method: 'GET' }],
    [403, { headers: { 'content-type': 'application/json', 'sec-fetch-site': 'cross-site' } }],
    [415, { headers: { 'content-type': 'text/plain', 'sec-fetch-site': 'same-origin' } }],
  ])('answers %i without calling the API', async (expected, request) => {
    const { status } = await post({ body: 'Bonjour' }, '1', request)

    expect(status).toBe(expected)
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('answers 503 without a write when the conversations cannot be checked', async () => {
    mockApi({ read: async () => new Response('', { status: 500 }) })

    const { status } = await post({ body: 'Bonjour' })

    expect(status).toBe(503)
    expect(getWrites()).toHaveLength(0)
  })

  it.each<[number, string, Answer]>([
    [503, 'is refused', async () => new Response('', { status: 503 })],
    [504, 'fails with an unknown result', async () => new Response('', { status: 500 })],
    [504, 'has an unreadable answer', async () => new Response('')],
  ])('answers %i when the write %s, without repeating it or logging the text', async (expected, _case, write) => {
    mockApi({ write })

    const { status } = await post({ body: 'Texte privé' })

    expect(status).toBe(expected)
    expect(getWrites()).toHaveLength(1)
    expect(JSON.stringify(jest.mocked(console.error).mock.calls)).not.toContain('privé')
  })

  it.each([
    ['nobody is chosen', {}, 1],
    ['someone else was chosen in another tab', { user: '2:Jeremie' }, 1],
    ['the page does not say for whom it was opened', { user: '1:Thibaut' }, undefined],
  ])('answers 401 when %s, without calling the API', async (_case, cookies, userId) => {
    const { status } = await post({ body: 'Bonjour', userId }, '1', { cookies })

    expect(status).toBe(401)
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('wakes the live updates of both people', async () => {
    const watchers = [1, 2, 3].map(watchChanges)
    const awake: number[] = []
    watchers.forEach(({ wait }, index) => void wait(60_000).then(() => awake.push(index + 1)))

    await post({ body: 'Bonjour' })

    expect(awake).toEqual([1, 2])
    watchers.forEach(({ stop }) => stop())
  })

  it('limits the size of a request', () => {
    expect(config.api.bodyParser.sizeLimit).toBe('16kb')
  })
})
