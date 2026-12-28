import type { IncomingMessage, ServerResponse } from 'http'
import type { Redirect } from 'next'
import { getWelcomePath, toLocale } from './i18n/locales'

export const preventCaching = (res: ServerResponse): void => {
  res.setHeader('Cache-Control', 'private, no-store')
  // Otherwise the Next.js client router keeps the answer of a cancelled navigation and shows it, outdated, later
  res.setHeader('x-middleware-cache', 'no-cache')
}

// For a visitor who has not said who they are yet
export const redirectToWelcome = (locale?: string): { redirect: Redirect } => ({
  redirect: { destination: getWelcomePath(toLocale(locale)), permanent: false },
})

export const setUnavailable = (req: IncomingMessage, res: ServerResponse): void => {
  // A 503 during a client-side navigation makes Next.js reload that address, even if the user has moved on
  if (!req.headers['x-nextjs-data']) {
    res.statusCode = 503
  }
}
