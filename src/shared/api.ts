import { isPositiveInteger } from './validation'

const DEFAULT_API_URL = 'http://localhost:3005'
const TIMEOUT_MS = 3000
const RETRY_DELAY_MS = 200

type ApiErrorKind = 'missing-settings' | 'network' | 'unreachable' | 'timeout' | 'http' | 'invalid-response'

export class ApiError extends Error {
  constructor(readonly kind: ApiErrorKind, readonly status?: number, readonly isUncertainWrite = false) {
    super(`API request failed: ${kind}`)
    this.name = 'ApiError'
  }
}

interface ApiTarget {
  baseUrl: string
  headers: Record<string, string>
}

// The online version reads and writes in Supabase. Without these settings, the app uses the API of the exercise
export const usesSupabase = (): boolean => Boolean(process.env.SUPABASE_URL || process.env.SUPABASE_SECRET_KEY)

const getApiTarget = (): ApiTarget => {
  const { API_URL, SUPABASE_URL, SUPABASE_SECRET_KEY, VERCEL } = process.env

  if (SUPABASE_URL && SUPABASE_SECRET_KEY) {
    // Supabase also shows its address with /rest/v1 at the end: accept both
    const projectUrl = SUPABASE_URL.replace(/\/$/, '').replace(/\/rest\/v1$/, '')

    return { baseUrl: `${projectUrl}/rest/v1`, headers: { apikey: SUPABASE_SECRET_KEY } }
  }

  // Clearer in the logs than a mock API that does not answer
  if (usesSupabase() || (VERCEL && !API_URL)) {
    throw new ApiError('missing-settings')
  }

  return { baseUrl: (API_URL || DEFAULT_API_URL).replace(/\/$/, ''), headers: {} }
}

// Unreachable means that the request never left: a write is certainly not saved
const getNetworkFailureKind = (error: unknown): ApiErrorKind => {
  const cause = error instanceof Error ? error.cause : undefined
  const code = typeof cause === 'object' && cause !== null && 'code' in cause ? cause.code : undefined

  return code === 'ECONNREFUSED' || code === 'ENOTFOUND' ? 'unreachable' : 'network'
}

const request = async (path: string, signal: AbortSignal, init?: RequestInit): Promise<unknown> => {
  const { baseUrl, headers } = getApiTarget()
  let response: Response
  let body: string

  try {
    response = await fetch(`${baseUrl}${path}`, { ...init, headers: { ...headers, ...init?.headers }, signal })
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
  kind === 'missing-settings' || kind === 'unreachable' || (kind === 'http' && (status < 500 || status === 503))

// Without them, Supabase answers with nothing: here, one object with the new row
const SUPABASE_WRITE_HEADERS = { Prefer: 'return=representation', Accept: 'application/vnd.pgrst.object+json' }

// Never retried: the first attempt may have been saved, and a second one would create a duplicate
export const apiCreate = async (path: string, body: object): Promise<number> => {
  try {
    const created = await request(path, AbortSignal.timeout(TIMEOUT_MS), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(usesSupabase() && SUPABASE_WRITE_HEADERS) },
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
