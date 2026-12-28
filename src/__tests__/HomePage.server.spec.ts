/** @jest-environment node */
import type { GetServerSidePropsContext } from 'next'
import { getServerSideProps } from '../pages'

const originalFetch = global.fetch
const fetchMock = jest.fn()

const rows = [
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

const elodie = { id: 3, participantName: 'Elodie', dateTime: '2021-07-07T09:04:27.000Z', dateLabel: '7 juillet 2021' }
const jeremie = { id: 1, participantName: 'Jeremie', dateTime: '2021-07-07T06:04:09.000Z', dateLabel: '7 juillet 2021' }

const user = { id: 1, nickname: 'Thibaut' }

const loadPage = async (headers = {}, locale?: string, cookies = { user: '1:Thibaut' }) => {
  const res = { statusCode: 200, setHeader: jest.fn() }
  const result = await getServerSideProps({ req: { headers, cookies }, res, locale } as unknown as GetServerSidePropsContext)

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
  it('returns only the displayed fields, most recent first, and forbids caching', async () => {
    fetchMock.mockResolvedValue(Response.json(rows))

    const { res, result } = await loadPage()

    expect(result).toEqual({
      props: {
        status: 'success',
        user,
        liveUpdatesPath: '/api/live-updates?userId=1&locale=fr',
        conversations: [elodie, jeremie],
        hasHiddenConversations: false,
      },
    })
    expect(res.statusCode).toBe(200)
    expect(res.setHeader).toHaveBeenCalledWith('Cache-Control', 'private, no-store')
    expect(res.setHeader).toHaveBeenCalledWith('x-middleware-cache', 'no-cache')
  })

  it.each([[{}], [{ user: 'someone' }], [{ user: '1:' }], [{ user: '-1:Thibaut' }]])(
    'sends a visitor whose cookies are %j to the welcome page, without reading any conversation',
    async (cookies) => {
      const { result } = await loadPage({}, 'fr', cookies as { user: string })

      expect(result).toEqual({ redirect: { destination: '/welcome', permanent: false } })
      expect(fetchMock).not.toHaveBeenCalled()
    },
  )

  it('keeps the language on the way to the welcome page', async () => {
    const { result } = await loadPage({}, 'en', {} as { user: string })

    expect(result).toEqual({ redirect: { destination: '/en/welcome', permanent: false } })
  })

  it('asks for the conversations of the chosen person', async () => {
    fetchMock.mockResolvedValue(Response.json([rows[1]]))

    const { result } = await loadPage({}, 'fr', { user: '4:Elodie' })

    expect(fetchMock.mock.calls[0][0]).toMatch(/\/conversations\/4$/)
    expect(result).toMatchObject({ props: { user: { id: 4, nickname: 'Elodie' }, conversations: [{ participantName: 'Thibaut' }] } })
  })

  it('writes the dates in the language of the address', async () => {
    fetchMock.mockResolvedValue(Response.json(rows))

    const { result } = await loadPage({}, 'en')

    expect(result).toMatchObject({ props: { conversations: [{ dateLabel: '7 July 2021' }, { dateLabel: '7 July 2021' }] } })
  })

  it('returns an empty list when the user has no conversation', async () => {
    fetchMock.mockResolvedValue(Response.json([]))

    const { res, result } = await loadPage()

    expect(result).toMatchObject({ props: { status: 'success', conversations: [], hasHiddenConversations: false } })
    expect(res.statusCode).toBe(200)
  })

  it('reports hidden conversations without logging their content', async () => {
    fetchMock.mockResolvedValue(Response.json([{ ...rows[0], lastMessageTimestamp: null }, rows[1]]))

    const { result } = await loadPage()

    expect(result).toMatchObject({ props: { status: 'success', conversations: [elodie], hasHiddenConversations: true } })
    expect(console.warn).toHaveBeenCalledWith(expect.any(String), 1)
  })

  it('answers 503 with the error state when the API fails', async () => {
    fetchMock.mockImplementation(async () => new Response('Internal Server Error', { status: 500 }))

    const { res, result } = await loadPage()

    expect(result).toEqual({ props: { status: 'error', user } })
    expect(res.statusCode).toBe(503)
    expect(console.error).toHaveBeenCalledWith(expect.any(String), { kind: 'http', status: 500 })
  })

  it('keeps the error state of a client-side navigation without forcing a reload', async () => {
    fetchMock.mockImplementation(async () => new Response('Internal Server Error', { status: 500 }))

    const { res, result } = await loadPage({ 'x-nextjs-data': '1' })

    expect(result).toEqual({ props: { status: 'error', user } })
    expect(res.statusCode).toBe(200)
  })

  it('does not present a programming error as an unavailable API', async () => {
    const bug = new TypeError('bug')
    fetchMock.mockResolvedValue({
      text: async () => '[]',
      get ok() {
        throw bug
      },
    })

    await expect(loadPage()).rejects.toBe(bug)
  })
})
