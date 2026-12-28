/** @jest-environment node */
import type { GetServerSidePropsContext } from 'next'
import { getServerSideProps } from '../pages/welcome'

const originalFetch = global.fetch
const fetchMock = jest.fn()

const rows = [
  { id: 1, nickname: 'Thibaut', token: 'secret' },
  { id: 4, nickname: 'Elodie', token: 'secret' },
]
const users = [
  { id: 1, nickname: 'Thibaut' },
  { id: 4, nickname: 'Elodie' },
]

const loadPage = async (cookies = {}, query = {}) => {
  const res = { statusCode: 200, setHeader: jest.fn() }
  const result = await getServerSideProps({ req: { headers: {}, cookies }, res, query } as unknown as GetServerSidePropsContext)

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
  it('returns the people to choose from, without their token', async () => {
    fetchMock.mockResolvedValue(Response.json(rows))

    const { res, result } = await loadPage()

    expect(result).toEqual({ props: { status: 'success', users, currentUserId: null, hasFailed: false } })
    expect(res.setHeader).toHaveBeenCalledWith('Cache-Control', 'private, no-store')
  })

  it('knows who is already chosen, and that the last choice failed', async () => {
    fetchMock.mockResolvedValue(Response.json([...rows, null]))

    const { result } = await loadPage({ user: '4:Elodie' }, { error: '1' })

    expect(result).toEqual({ props: { status: 'success', users, currentUserId: 4, hasFailed: true } })
    expect(console.warn).toHaveBeenCalledWith(expect.any(String), 1)
  })

  it('answers 503 when the users cannot be read', async () => {
    fetchMock.mockResolvedValue(new Response('', { status: 500 }))

    const { res, result } = await loadPage()

    expect(result).toEqual({ props: { status: 'error' } })
    expect(res.statusCode).toBe(503)
  })
})
