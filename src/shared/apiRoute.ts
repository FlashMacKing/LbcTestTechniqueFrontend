import type { NextApiRequest, NextApiResponse } from 'next'
import { reportApiError } from './api'
import { preventCaching } from './pageResponse'

// Another site can make the browser send a request with the user's session, but it cannot forge these headers
export const isSameOrigin = ({ headers }: NextApiRequest): boolean => {
  const fetchSite = headers['sec-fetch-site']

  if (fetchSite) {
    return fetchSite === 'same-origin'
  }

  const { origin, host } = headers

  return origin !== undefined && URL.canParse(origin) && new URL(origin).host === host
}

const isJson = ({ headers }: NextApiRequest): boolean =>
  headers['content-type']?.split(';')[0].trim().toLowerCase() === 'application/json'

// Returns the body, or null when the request is refused and already answered
export const acceptJsonPost = (req: NextApiRequest, res: NextApiResponse): Record<string, unknown> | null => {
  preventCaching(res)

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    res.status(405).json({ error: 'Method not allowed' })
    return null
  }

  if (!isSameOrigin(req)) {
    res.status(403).json({ error: 'Cross-origin request refused' })
    return null
  }

  if (!isJson(req)) {
    res.status(415).json({ error: 'JSON expected' })
    return null
  }

  const body: unknown = req.body

  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    res.status(400).json({ error: 'JSON object expected' })
    return null
  }

  return { ...body }
}

export const sendWriteError = (res: NextApiResponse, label: string, error: unknown): void => {
  const { isUncertainWrite } = reportApiError(label, error)

  if (isUncertainWrite) {
    res.status(504).json({ error: 'Perhaps saved' })
  } else {
    res.status(503).json({ error: 'Not saved' })
  }
}
