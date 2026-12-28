/** @jest-environment node */
import { postToApp } from '../browserApi'

const originalFetch = global.fetch
const fetchMock = jest.fn()
const navigatorMock = { onLine: true }

beforeEach(() => {
  global.fetch = fetchMock
  navigatorMock.onLine = true
  Object.defineProperty(global, 'navigator', { value: navigatorMock, configurable: true })
})

afterEach(() => {
  global.fetch = originalFetch
  fetchMock.mockReset()
  jest.restoreAllMocks()
})

describe('postToApp', () => {
  it('sends JSON and returns the answer', async () => {
    fetchMock.mockResolvedValue(Response.json({ id: 1 }, { status: 201 }))

    await expect(postToApp('/api/test', { body: 'Bonjour' })).resolves.toEqual({ ok: true, data: { id: 1 } })
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/test',
      expect.objectContaining({
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{"body":"Bonjour"}',
      }),
    )
  })

  it.each([
    [400, 'invalid'],
    [403, 'invalid'],
    [413, 'invalid'],
    [401, 'other-user'],
    [404, 'not-found'],
    [503, 'unavailable'],
    [500, 'uncertain'],
    [502, 'uncertain'],
    [504, 'uncertain'],
  ])('understands the status %i as "%s", without trying again', async (status, failure) => {
    fetchMock.mockImplementation(async () => new Response('{}', { status }))

    await expect(postToApp('/api/test', {})).resolves.toEqual({ ok: false, failure })
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it.each<[string, () => Promise<unknown>]>([
    ['the connection is cut', () => Promise.reject(new TypeError('Failed to fetch'))],
    ['the answer is unreadable', async () => new Response('<html></html>', { status: 201 })],
  ])('is uncertain when %s, without trying again', async (_case, answer) => {
    fetchMock.mockImplementation(answer)

    await expect(postToApp('/api/test', {})).resolves.toEqual({ ok: false, failure: 'uncertain' })
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('is uncertain when there is no answer in time', async () => {
    const timeout = AbortSignal.timeout.bind(AbortSignal)
    jest.spyOn(AbortSignal, 'timeout').mockImplementation(() => timeout(10))
    fetchMock.mockImplementation(
      (_url: string, { signal }: RequestInit) =>
        new Promise((_resolve, reject) => {
          signal?.addEventListener('abort', () => reject(signal.reason))
        }),
    )

    await expect(postToApp('/api/test', {})).resolves.toEqual({ ok: false, failure: 'uncertain' })
  })

  it('sends nothing when the browser is offline', async () => {
    navigatorMock.onLine = false

    await expect(postToApp('/api/test', {})).resolves.toEqual({ ok: false, failure: 'unavailable' })
    expect(fetchMock).not.toHaveBeenCalled()
  })
})
