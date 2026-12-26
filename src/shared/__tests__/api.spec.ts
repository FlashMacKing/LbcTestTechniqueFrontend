/** @jest-environment node */
import { ApiError, apiGet } from '../api'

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
    fetchMock.mockResolvedValue(new Response('Internal Server Error', { status: 500 }))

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

  describe('when the API is too slow', () => {
    beforeEach(() => {
      const timeout = AbortSignal.timeout.bind(AbortSignal)
      jest.spyOn(AbortSignal, 'timeout').mockImplementation(() => timeout(10))
    })

    it('reports a timeout when it never answers', async () => {
      fetchMock.mockImplementation(neverAnswer)

      await expect(apiGet('/users')).rejects.toMatchObject({ kind: 'timeout' })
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
