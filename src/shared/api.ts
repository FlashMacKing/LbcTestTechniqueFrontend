const DEFAULT_API_URL = 'http://localhost:3005'
const TIMEOUT_MS = 3000

type ApiErrorKind = 'network' | 'timeout' | 'http' | 'invalid-response'

export class ApiError extends Error {
  constructor(readonly kind: ApiErrorKind, readonly status?: number) {
    super(`API request failed: ${kind}`)
    this.name = 'ApiError'
  }
}

export const apiGet = async (path: string): Promise<unknown> => {
  const baseUrl = (process.env.API_URL || DEFAULT_API_URL).replace(/\/$/, '')
  const signal = AbortSignal.timeout(TIMEOUT_MS)
  let response: Response
  let body: string

  try {
    response = await fetch(`${baseUrl}${path}`, { signal })
    body = await response.text()
  } catch {
    throw new ApiError(signal.aborted ? 'timeout' : 'network')
  }

  if (!response.ok) {
    throw new ApiError('http', response.status)
  }

  try {
    return JSON.parse(body)
  } catch {
    throw new ApiError('invalid-response')
  }
}
