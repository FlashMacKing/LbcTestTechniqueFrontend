import type { IncomingMessage, ServerResponse } from 'http'

export const preventCaching = (res: ServerResponse): void => {
  res.setHeader('Cache-Control', 'private, no-store')
  // Otherwise the Next.js client router keeps the answer of a cancelled navigation and shows it, outdated, later
  res.setHeader('x-middleware-cache', 'no-cache')
}

export const setUnavailable = (req: IncomingMessage, res: ServerResponse): void => {
  // A 503 during a client-side navigation makes Next.js reload that address, even if the user has moved on
  if (!req.headers['x-nextjs-data']) {
    res.statusCode = 503
  }
}
