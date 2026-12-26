import { isPositiveInteger } from './validation'

const DEFAULT_API_URL = 'http://localhost:3005'
const TIMEOUT_MS = 3000
const RETRY_DELAY_MS = 200

type ApiErrorKind = 'network' | 'unreachable' | 'timeout' | 'http' | 'invalid-response'

export class ApiError extends Error {
  constructor(readonly kind: ApiErrorKind, readonly status?: number, readonly isUncertainWrite = false) {
    super(`API request failed: ${kind}`)
    this.name = 'ApiError'
  }
}

// Unreachable means that the request never left: a write is certainly not saved
const getNetworkFailureKind = (error: unknown): ApiErrorKind => {
  const cause = error instanceof Error ? error.cause : undefined
  const code = typeof cause === 'object' && cause !== null && 'code' in cause ? cause.code : undefined

  return code === 'ECONNREFUSED' || code === 'ENOTFOUND' ? 'unreachable' : 'network'
}

const request = async (path: string, signal: AbortSignal, init?: RequestInit): Promise<unknown> => {
  const baseUrl = (process.env.API_URL || DEFAULT_API_URL).replace(/\/$/, '')
  let response: Response
  let body: string

  try {
    response = await fetch(`${baseUrl}${path}`, { ...init, signal })
    body = await response.text()
  } catch (error) {
    throw new ApiError(signal.aborted ? 'timeout' : getNetworkFailureKind(error))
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

const isWorthRetrying = ({ kind, status = 0 }: ApiError): boolean =>
  kind === 'network' || kind === 'unreachable' || (kind === 'http' && status >= 500)

const waitBeforeRetry = (signal: AbortSignal): Promise<void> =>
  new Promise((resolve) => {
    setTimeout(resolve, RETRY_DELAY_MS)
    signal.addEventListener('abort', () => resolve(), { once: true })
  })

export const apiGet = async (path: string): Promise<unknown> => {
  // Shared by both attempts, so that a retry never makes the user wait longer
  const signal = AbortSignal.timeout(TIMEOUT_MS)

  try {
    return await request(path, signal)
  } catch (error) {
    if (!(error instanceof ApiError) || !isWorthRetrying(error)) {
      throw error
    }

    await waitBeforeRetry(signal)

    return request(path, signal)
  }
}

export const apiGetList = async <Row>(
  path: string,
  parseRow: (row: unknown) => Row | null,
): Promise<{ rows: Row[]; rejectedCount: number }> => {
  const received = await apiGet(path)

  if (!Array.isArray(received)) {
    throw new ApiError('invalid-response')
  }

  const rows = received.map((row: unknown) => parseRow(row)).filter((row) => row !== null)

  if (received.length > 0 && rows.length === 0) {
    throw new ApiError('invalid-response')
  }

  return { rows, rejectedCount: received.length - rows.length }
}

const isCertainlyNotSaved = ({ kind, status = 0 }: ApiError): boolean =>
  kind === 'unreachable' || (kind === 'http' && (status < 500 || status === 503))

// Never retried: the first attempt may have been saved, and a second one would create a duplicate
export const apiCreate = async (path: string, body: object): Promise<number> => {
  try {
    const created = await request(path, AbortSignal.timeout(TIMEOUT_MS), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })

    if (typeof created !== 'object' || created === null || !('id' in created) || !isPositiveInteger(created.id)) {
      throw new ApiError('invalid-response')
    }

    return created.id
  } catch (error) {
    if (!(error instanceof ApiError)) {
      throw error
    }

    throw new ApiError(error.kind, error.status, !isCertainlyNotSaved(error))
  }
}

// Logs neither the address nor the content, and lets programming errors through
export const reportApiError = (label: string, error: unknown): ApiError => {
  if (!(error instanceof ApiError)) {
    throw error
  }

  console.error(label, { kind: error.kind, status: error.status })

  return error
}
