/** @jest-environment node */
import type { GetServerSidePropsContext } from 'next'
import { getServerSideProps } from '../pages/conversations/new'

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
const users = [
  { id: 1, nickname: 'Thibaut', token: 'secret' },
  { id: 2, nickname: 'Jeremie', token: 'secret' },
  { id: 5, nickname: 'Camille', token: 'secret' },
]
const context = {
  conversations: [
    { id: 1, participantName: 'Jeremie', dateTime: '2021-07-07T06:04:09.000Z', dateLabel: '7 juillet 2021' },
  ],
  hasHiddenConversations: false,
}

const json = (body: unknown): Answer => async () => Response.json(body)
const httpError: Answer = async () => new Response('', { status: 500 })

const mockApi = (answers: Partial<Record<'conversations' | 'users', Answer>> = {}) => {
  const api = { conversations: json(conversations), users: json(users), ...answers }

  fetchMock.mockImplementation((url: string) => (url.endsWith('/users') ? api.users() : api.conversations()))
}

const user = { id: 1, nickname: 'Thibaut' }
const liveUpdatesPath = '/api/live-updates?userId=1&locale=fr'

const loadPage = async (headers = {}, cookies: object = { user: '1:Thibaut' }) => {
  const res = { statusCode: 200, setHeader: jest.fn() }
  const result = await getServerSideProps({ req: { headers, cookies }, res } as unknown as GetServerSidePropsContext)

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
  it('returns the list and the other users without their token, and forbids caching', async () => {
    mockApi()

    const { res, result } = await loadPage()

    expect(result).toEqual({
      props: {
        status: 'success',
        user,
        liveUpdatesPath,
        ...context,
        users: [
          { id: 2, nickname: 'Jeremie', hasConversation: true },
          { id: 5, nickname: 'Camille', hasConversation: false },
        ],
      },
    })
    expect(res.statusCode).toBe(200)
    expect(res.setHeader).toHaveBeenCalledWith('Cache-Control', 'private, no-store')
  })

  it('sends a visitor who has not said who they are to the welcome page', async () => {
    const { result } = await loadPage({}, {})

    expect(result).toEqual({ redirect: { destination: '/welcome', permanent: false } })
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('loads both at the same time', async () => {
    let releaseConversations: (response: Response) => void = () => {}
    mockApi({
      conversations: () =>
        new Promise((resolve) => {
          releaseConversations = resolve
        }),
    })

    const page = loadPage()

    expect(fetchMock).toHaveBeenCalledTimes(2)
    releaseConversations(Response.json(conversations))
    await page
  })

  it('logs only the number of malformed rows', async () => {
    mockApi({ conversations: json([...conversations, null]), users: json([...users, { id: 6, token: 'secret' }]) })

    const { result } = await loadPage()

    expect(result).toMatchObject({ props: { status: 'success', hasHiddenConversations: true } })
    expect(jest.mocked(console.warn).mock.calls).toEqual([
      [expect.stringContaining('conversations'), 1],
      [expect.stringContaining('users'), 1],
    ])
  })

  it.each([
    ['conversations', { status: 'error', user }],
    ['users', { status: 'users-error', user, liveUpdatesPath, ...context }],
  ])('says what is missing when the %s cannot be loaded', async (endpoint, props) => {
    mockApi({ [endpoint]: httpError })

    const fullLoad = await loadPage()
    const navigation = await loadPage({ 'x-nextjs-data': '1' })

    expect(fullLoad.result).toEqual({ props })
    expect(fullLoad.res.statusCode).toBe(503)
    expect(navigation.result).toEqual({ props })
    expect(navigation.res.statusCode).toBe(200)
  })
})
