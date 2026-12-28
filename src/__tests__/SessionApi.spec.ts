/** @jest-environment node */
import type { NextApiRequest, NextApiResponse } from 'next'
import handler from '../pages/api/session'

const originalFetch = global.fetch
const fetchMock = jest.fn()

const post = async (body: unknown, request = {}) => {
  const res = { setHeader: jest.fn(), status: jest.fn(), json: jest.fn(), redirect: jest.fn() }
  res.status.mockReturnValue(res)
  await handler(
    { method: 'POST', headers: { 'sec-fetch-site': 'same-origin' }, body, ...request } as unknown as NextApiRequest,
    res as unknown as NextApiResponse,
  )

  return {
    res,
    cookie: res.setHeader.mock.calls.find(([name]) => name === 'Set-Cookie')?.[1],
  }
}

beforeEach(() => {
  global.fetch = fetchMock
  jest.spyOn(console, 'error').mockImplementation(() => {})
  fetchMock.mockResolvedValue(
    Response.json([
      { id: 1, nickname: 'Thibaut', token: 'secret' },
      { id: 4, nickname: 'Elodie', token: 'secret' },
    ]),
  )
})

afterEach(() => {
  global.fetch = originalFetch
  fetchMock.mockReset()
  jest.restoreAllMocks()
})

describe('POST /api/session', () => {
  it.each([
    ['fr', '/'],
    ['en', '/en'],
    [undefined, '/'],
    ['//evil.test', '/'],
  ])('remembers the chosen person, then opens the messages (language %s)', async (locale, path) => {
    const { res, cookie } = await post({ userId: '4', locale })

    expect(cookie).toEqual([
      expect.stringMatching(/^user=4%3AElodie;/),
      expect.stringMatching(path === '/en' ? /^NEXT_LOCALE=en;/ : /^NEXT_LOCALE=fr;/),
    ])
    expect(res.redirect).toHaveBeenCalledWith(303, path)
    expect(res.setHeader).toHaveBeenCalledWith('Cache-Control', 'private, no-store')
  })

  it.each([[{ userId: '99' }], [{ userId: ['4'] }], [{}], [undefined], ['']])(
    'goes back to the welcome page when the answer is %j',
    async (body) => {
      const { res, cookie } = await post(body)

      expect(cookie).toBeUndefined()
      expect(res.redirect).toHaveBeenCalledWith(303, '/welcome?error=1')
    },
  )

  it('goes back to the welcome page, in the same language, when the users cannot be read', async () => {
    fetchMock.mockResolvedValue(new Response('', { status: 500 }))

    const { res, cookie } = await post({ userId: '4', locale: 'en' })

    expect(cookie).toBeUndefined()
    expect(res.redirect).toHaveBeenCalledWith(303, '/en/welcome?error=1')
  })

  it.each([
    [405, { method: 'GET' }],
    [403, { headers: { 'sec-fetch-site': 'cross-site' } }],
  ])('answers %i without choosing anyone', async (status, request) => {
    const { res, cookie } = await post({ userId: '4' }, request)

    expect(res.status).toHaveBeenCalledWith(status)
    expect(cookie).toBeUndefined()
    expect(fetchMock).not.toHaveBeenCalled()
  })
})
