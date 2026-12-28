import type { WriteFailure } from './writeFailure'

// Longer than the server needs at most: 3 s to read, 3 s to write, and 3 s to read again after a refused duplicate
const TIMEOUT_MS = 13_000

type PostResult = { ok: true; data: unknown } | { ok: false; failure: WriteFailure }

const getFailure = (status: number): WriteFailure => {
  if (status === 401) {
    return 'other-user'
  }

  if (status === 404) {
    return 'not-found'
  }

  if (status === 503) {
    return 'unavailable'
  }

  return status >= 400 && status < 500 ? 'invalid' : 'uncertain'
}

// Runs in the browser and only calls the app's own API routes. Never retried, to avoid duplicates
export const postToApp = async (path: string, body: object): Promise<PostResult> => {
  if (navigator.onLine === false) {
    return { ok: false, failure: 'unavailable' }
  }

  try {
    const response = await fetch(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })

    return response.ok
      ? { ok: true, data: await response.json() }
      : { ok: false, failure: getFailure(response.status) }
  } catch {
    // The request may have reached the server before the failure
    return { ok: false, failure: 'uncertain' }
  }
}
