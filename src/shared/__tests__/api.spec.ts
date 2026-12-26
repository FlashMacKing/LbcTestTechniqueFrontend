/** @jest-environment node */
import { ApiError, apiCreate, apiGet, apiGetList, reportApiError } from '../api'

const httpError = (status: number) => async () => new Response('secret answer', { status })
const networkFailure = (code?: string) => Object.assign(new TypeError('fetch failed'), { cause: { code } })

const originalFetch = global.fetch
const originalApiUrl = process.env.API_URL
const fetchMock = jest.fn()

// Rejects when the request is aborted, like the real fetch
const neverAnswer = (_url: string, { signal }: RequestInit) =>
  new Promise((_resolve, reject) => {
    signal?.addEventListener('abort', () => reject(signal.reason))
  })

beforeEach(() => {
  global.fetch = fetchMock
  delete process.env.API_URL
})

afterEach(() => {
  global.fetch = originalFetch
  fetchMock.mockReset()
  jest.restoreAllMocks()

  if (originalApiUrl === undefined) {
    delete process.env.API_URL
  } else {
    process.env.API_URL = originalApiUrl
  }
})

describe('apiGet', () => {
  it('returns the parsed body', async () => {
    fetchMock.mockResolvedValue(Response.json([{ id: 1 }]))

    await expect(apiGet('/users')).resolves.toEqual([{ id: 1 }])
  })

  it.each([
    [undefined, 'http://localhost:3005/users'],
    ['https://api.example.com/v1', 'https://api.example.com/v1/users'],
    ['https://api.example.com/v1/', 'https://api.example.com/v1/users'],
  ])('with API_URL %s, calls %s', async (apiUrl, expectedUrl) => {
    if (apiUrl) {
      process.env.API_URL = apiUrl
    }
    fetchMock.mockResolvedValue(Response.json([]))

    await apiGet('/users')

    expect(fetchMock).toHaveBeenCalledWith(expectedUrl, expect.anything())
  })

  it('reports an HTTP error with its status', async () => {
    fetchMock.mockImplementation(httpError(500))

    await expect(apiGet('/users')).rejects.toMatchObject({ kind: 'http', status: 500 })
  })

  it('reports a network failure', async () => {
    fetchMock.mockRejectedValue(new TypeError('fetch failed'))

    const request = apiGet('/users')

    await expect(request).rejects.toBeInstanceOf(ApiError)
    await expect(request).rejects.toMatchObject({ kind: 'network' })
  })

  it('reports a body that is not JSON', async () => {
    fetchMock.mockResolvedValue(new Response('<html></html>'))

    await expect(apiGet('/users')).rejects.toMatchObject({ kind: 'invalid-response' })
  })

  it.each<[string, () => Promise<unknown>]>([
    ['a network failure', () => Promise.reject(networkFailure())],
    ['a refused connection', () => Promise.reject(networkFailure('ECONNREFUSED'))],
    ['a server error', httpError(502)],
  ])('tries again once after %s', async (_case, failure) => {
    fetchMock.mockImplementationOnce(failure).mockResolvedValueOnce(Response.json(['ok']))

    await expect(apiGet('/users')).resolves.toEqual(['ok'])
    expect(fetchMock).toHaveBeenCalledTimes(2)
    // One signal for both attempts: the time limit covers the whole read
    expect(fetchMock.mock.calls[1][1].signal).toBe(fetchMock.mock.calls[0][1].signal)
  })

  it('gives up after the second failure', async () => {
    fetchMock.mockImplementation(httpError(503))

    await expect(apiGet('/users')).rejects.toMatchObject({ kind: 'http', status: 503 })
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('does not repeat a request the API refused', async () => {
    fetchMock.mockImplementation(httpError(404))

    await expect(apiGet('/users')).rejects.toMatchObject({ kind: 'http', status: 404 })
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  describe('when the API is too slow', () => {
    beforeEach(() => {
      const timeout = AbortSignal.timeout.bind(AbortSignal)
      jest.spyOn(AbortSignal, 'timeout').mockImplementation(() => timeout(10))
    })

    it('reports a timeout when it never answers', async () => {
      fetchMock.mockImplementation(neverAnswer)

      await expect(apiGet('/users')).rejects.toMatchObject({ kind: 'timeout' })
      expect(fetchMock).toHaveBeenCalledTimes(1)
    })

    it('does not wait for the retry once the time is up', async () => {
      fetchMock.mockImplementation((_url: string, init: RequestInit) =>
        Promise.reject(init.signal?.aborted ? init.signal.reason : networkFailure()),
      )
      const start = Date.now()

      await expect(apiGet('/users')).rejects.toMatchObject({ kind: 'timeout' })
      expect(Date.now() - start).toBeLessThan(150)
    })

    it('reports a timeout when the body never ends', async () => {
      fetchMock.mockImplementation(async (_url: string, { signal }: RequestInit) => {
        const body = new ReadableStream({
          start(controller) {
            signal?.addEventListener('abort', () => controller.error(signal.reason))
          },
        })

        return new Response(body)
      })

      await expect(apiGet('/users')).rejects.toMatchObject({ kind: 'timeout' })
    })
  })
})

describe('apiGetList', () => {
  const parseRow = (row: unknown): string | null => (typeof row === 'string' ? row.toUpperCase() : null)

  it.each([
    ['every row when all are valid', ['a', 'b'], { rows: ['A', 'B'], rejectedCount: 0 }],
    ['the valid rows and the number of malformed ones', [1, 'a', null], { rows: ['A'], rejectedCount: 2 }],
    ['nothing for an empty list', [], { rows: [], rejectedCount: 0 }],
  ])('returns %s', async (_case, body, expected) => {
    fetchMock.mockResolvedValue(Response.json(body))

    await expect(apiGetList('/users', parseRow)).resolves.toEqual(expected)
  })

  it.each([
    ['is not an array', { rows: ['a'] }],
    ['has only malformed rows', [1, null]],
  ])('fails when the response %s', async (_case, body) => {
    fetchMock.mockResolvedValue(Response.json(body))

    const request = apiGetList('/users', parseRow)

    await expect(request).rejects.toBeInstanceOf(ApiError)
    await expect(request).rejects.toMatchObject({ kind: 'invalid-response' })
  })
})

describe('apiCreate', () => {
  it('sends the body as JSON and returns the id', async () => {
    fetchMock.mockResolvedValue(Response.json({ id: 12, body: 'Bonjour' }, { status: 201 }))

    await expect(apiCreate('/messages/1', { body: 'Bonjour' })).resolves.toBe(12)
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(fetchMock).toHaveBeenCalledWith(
      'http://localhost:3005/messages/1',
      expect.objectContaining({
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{"body":"Bonjour"}',
      }),
    )
  })

  it.each<[string, () => Promise<unknown>, Partial<ApiError>]>([
    ['refused connection', () => Promise.reject(networkFailure('ECONNREFUSED')), { kind: 'unreachable' }],
    ['unknown host', () => Promise.reject(networkFailure('ENOTFOUND')), { kind: 'unreachable' }],
    ['refused request', httpError(400), { kind: 'http', status: 400 }],
    ['unavailable server', httpError(503), { kind: 'http', status: 503 }],
  ])('is certain that nothing is saved after a %s, and never repeats it', async (_case, failure, expected) => {
    fetchMock.mockImplementation(failure)

    await expect(apiCreate('/messages/1', {})).rejects.toMatchObject({ ...expected, isUncertainWrite: false })
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it.each<[string, () => Promise<unknown>, Partial<ApiError>]>([
    ['cut connection', () => Promise.reject(networkFailure('ECONNRESET')), { kind: 'network' }],
    ['server error', httpError(500), { kind: 'http', status: 500 }],
    ['gateway timeout', httpError(504), { kind: 'http', status: 504 }],
    ['body that is not JSON', async () => new Response('<html></html>'), { kind: 'invalid-response' }],
    ['answer without an id', async () => Response.json({}), { kind: 'invalid-response' }],
    ['malformed id', async () => Response.json({ id: '12' }), { kind: 'invalid-response' }],
  ])('says that the write may be saved after a %s, and never repeats it', async (_case, failure, expected) => {
    fetchMock.mockImplementation(failure)

    await expect(apiCreate('/messages/1', {})).rejects.toMatchObject({ ...expected, isUncertainWrite: true })
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('says that the write may be saved after a timeout, and never repeats it', async () => {
    const timeout = AbortSignal.timeout.bind(AbortSignal)
    jest.spyOn(AbortSignal, 'timeout').mockImplementation(() => timeout(10))
    fetchMock.mockImplementation(neverAnswer)

    await expect(apiCreate('/messages/1', {})).rejects.toMatchObject({ kind: 'timeout', isUncertainWrite: true })
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })
})

describe('reportApiError', () => {
  it('logs only the kind and the status', () => {
    const log = jest.spyOn(console, 'error').mockImplementation(() => {})
    const error = new ApiError('http', 500, true)

    expect(reportApiError('Message not sent:', error)).toBe(error)
    expect(log.mock.calls).toEqual([['Message not sent:', { kind: 'http', status: 500 }]])
  })

  it('does not hide a programming error', () => {
    const bug = new TypeError('bug')

    expect(() => reportApiError('Message not sent:', bug)).toThrow(bug)
  })
})
