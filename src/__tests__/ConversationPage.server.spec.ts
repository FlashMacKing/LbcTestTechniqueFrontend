/** @jest-environment node */
import type { GetServerSidePropsContext } from 'next'
import { getServerSideProps } from '../pages/conversations/[id]'

type Answer = (signal: AbortSignal) => Promise<unknown>
type Endpoint = 'conversations' | 'messages'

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

const messages = [
  { id: 3, conversationId: 1, timestamp: 1625648667, authorId: 2, body: 'Troisième' },
  { id: 2, conversationId: 1, timestamp: 1625637849, authorId: 1, body: 'Deuxième' },
  { id: 1, conversationId: 1, timestamp: 1625637849, authorId: 1, body: 'Premier' },
]

const first = {
  id: 1,
  isMine: true,
  body: 'Premier',
  dateTime: '2021-07-07T06:04:09.000Z',
  dayLabel: '7 juillet 2021',
  timeLabel: '08:04',
}
const second = { ...first, id: 2, body: 'Deuxième' }
const third = {
  id: 3,
  isMine: false,
  body: 'Troisième',
  dateTime: '2021-07-07T09:04:27.000Z',
  dayLabel: '7 juillet 2021',
  timeLabel: '11:04',
}

const context = {
  conversationId: 1,
  participantName: 'Jeremie',
  conversations: [
    { id: 3, participantName: 'Elodie', dateTime: '2021-07-07T09:04:27.000Z', dateLabel: '7 juillet 2021' },
    { id: 1, participantName: 'Jeremie', dateTime: '2021-07-07T06:04:09.000Z', dateLabel: '7 juillet 2021' },
  ],
  hasHiddenConversations: false,
}

const json = (body: unknown): Answer => async () => Response.json(body)
const httpError: Answer = async () => new Response('Internal Server Error', { status: 500 })

const mockApi = (answers: Partial<Record<Endpoint, Answer>>) => {
  const { conversations: conversationsAnswer, messages: messagesAnswer } = {
    conversations: json(conversations),
    messages: json(messages),
    ...answers,
  }

  fetchMock.mockImplementation((url: string, { signal }: { signal: AbortSignal }) =>
    url.includes('/conversations/') ? conversationsAnswer(signal) : messagesAnswer(signal),
  )
}

const user = { id: 1, nickname: 'Thibaut' }
const listUpdates = '/api/live-updates?userId=1&locale=fr'

const loadPage = async (id: string | string[] | undefined, headers = {}, cookies: object = { user: '1:Thibaut' }) => {
  const res = { statusCode: 200, setHeader: jest.fn() }
  const result = await getServerSideProps({
    params: { id },
    req: { headers, cookies },
    res,
  } as unknown as GetServerSidePropsContext)

  return { res, result }
}

beforeEach(() => {
  global.fetch = fetchMock
  jest.spyOn(console, 'error').mockImplementation(() => {})
  jest.spyOn(console, 'warn').mockImplementation(() => {})
})

afterEach(() => {
  global.fetch = originalFetch
  fetchMock.mockReset()
  jest.restoreAllMocks()
})

describe('getServerSideProps', () => {
  it('returns only the displayed fields, oldest message first, and forbids caching', async () => {
    mockApi({})

    const { res, result } = await loadPage('1')

    expect(result).toEqual({
      props: {
        status: 'success',
        user,
        liveUpdatesPath: `${listUpdates}&conversationId=1`,
        ...context,
        messages: [first, second, third],
        hasHiddenMessages: false,
      },
    })
    expect(res.statusCode).toBe(200)
    expect(res.setHeader).toHaveBeenCalledWith('Cache-Control', 'private, no-store')
    expect(res.setHeader).toHaveBeenCalledWith('x-middleware-cache', 'no-cache')
  })

  it('returns a conversation without messages', async () => {
    mockApi({ messages: json([]) })

    const { result } = await loadPage('3')

    expect(result).toEqual({
      props: {
        status: 'success',
        user,
        liveUpdatesPath: `${listUpdates}&conversationId=3`,
        ...context,
        conversationId: 3,
        participantName: 'Elodie',
        messages: [],
        hasHiddenMessages: false,
      },
    })
  })

  it('sends a visitor who has not said who they are to the welcome page, without calling the API', async () => {
    const { result } = await loadPage('1', {}, {})

    expect(result).toEqual({ redirect: { destination: '/welcome', permanent: false } })
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('reports hidden messages without logging their content', async () => {
    const malformed = { ...messages[0], timestamp: null }
    const misplaced = { ...messages[0], id: 9, conversationId: 3 }
    mockApi({ messages: json([malformed, misplaced, ...messages]) })

    const { result } = await loadPage('1')

    expect(result).toMatchObject({ props: { messages: [first, second, third], hasHiddenMessages: true } })
    expect(jest.mocked(console.warn).mock.calls).toEqual([[expect.stringContaining('messages'), 2]])
  })

  it('reports hidden conversations next to the open one', async () => {
    mockApi({ conversations: json([null, ...conversations]) })

    const { result } = await loadPage('1')

    expect(result).toMatchObject({ props: { status: 'success', ...context, hasHiddenConversations: true } })
  })

  it.each(['0', '-1', 'abc', '1.5', '1e3', '01', '99999999999999999999', ['1'], undefined])(
    'answers 404 to the id %j without calling the API',
    async (id) => {
      const { result } = await loadPage(id)

      expect(result).toEqual({ notFound: true })
      expect(fetchMock).not.toHaveBeenCalled()
    },
  )

  it.each<[string, Answer]>([
    ['has messages', json([{ ...messages[0], conversationId: 2, body: 'Message privé' }])],
    ['has no messages', json([])],
    ['cannot be loaded', httpError],
  ])('answers 404 without a trace when the conversation is not the user’s and %s', async (_case, answer) => {
    mockApi({ messages: answer })

    const { result } = await loadPage('2')

    expect(result).toEqual({ notFound: true })
    expect(console.warn).not.toHaveBeenCalled()
    expect(console.error).not.toHaveBeenCalled()
  })

  it('logs how many malformed conversations may explain a 404', async () => {
    mockApi({ conversations: json([{ ...conversations[0], recipientNickname: '' }, conversations[1]]) })

    const { result } = await loadPage('1')

    expect(result).toEqual({ notFound: true })
    expect(jest.mocked(console.warn).mock.calls).toEqual([[expect.stringContaining('conversations'), 1]])
  })

  it.each<[Endpoint, object]>([
    ['conversations', { status: 'error', user }],
    ['messages', { status: 'messages-error', user, liveUpdatesPath: listUpdates, ...context }],
  ])('does not force a reload when the %s fail during a client-side navigation', async (endpoint, props) => {
    mockApi({ [endpoint]: httpError })

    const { res, result } = await loadPage('1', { 'x-nextjs-data': '1' })

    expect(result).toEqual({ props })
    expect(res.statusCode).toBe(200)
  })

  describe.each<[Endpoint, object]>([
    ['conversations', { status: 'error', user }],
    ['messages', { status: 'messages-error', user, liveUpdatesPath: listUpdates, ...context }],
  ])('when the %s request fails', (endpoint, props) => {
    it.each<[string, Answer, { kind: string; status?: number }]>([
      ['a network failure', () => Promise.reject(new TypeError('fetch failed')), { kind: 'network' }],
      ['an HTTP error', httpError, { kind: 'http', status: 500 }],
      ['a body that is not JSON', async () => new Response('<html></html>'), { kind: 'invalid-response' }],
      ['a body that is not a list', json({ body: 'secret' }), { kind: 'invalid-response' }],
      ['only malformed rows', json([{ body: 'secret' }, null]), { kind: 'invalid-response' }],
    ])('answers 503 and says what is missing after %s', async (_case, answer, logged) => {
      mockApi({ [endpoint]: answer })

      const { res, result } = await loadPage('1')

      expect(result).toEqual({ props })
      expect(res.statusCode).toBe(503)
      expect(jest.mocked(console.error).mock.calls).toEqual([[expect.any(String), logged]])
    })

    it('answers 503 and says what is missing after a timeout', async () => {
      const abortAfter = AbortSignal.timeout.bind(AbortSignal)
      jest.spyOn(AbortSignal, 'timeout').mockImplementation(() => abortAfter(10))
      mockApi({
        [endpoint]: (signal: AbortSignal) =>
          new Promise((_resolve, reject) => {
            signal.addEventListener('abort', () => reject(signal.reason))
          }),
      })

      const { res, result } = await loadPage('1')

      expect(result).toEqual({ props })
      expect(res.statusCode).toBe(503)
      expect(console.error).toHaveBeenCalledWith(expect.any(String), { kind: 'timeout', status: undefined })
    })

    it('does not present a programming error as an unavailable API', async () => {
      const bug = new TypeError('bug')
      mockApi({
        [endpoint]: async () => ({
          text: async () => '[]',
          get ok() {
            throw bug
          },
        }),
      })

      await expect(loadPage('1')).rejects.toBe(bug)
    })
  })
})
