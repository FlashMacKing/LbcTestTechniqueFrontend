import type { NextApiRequest, NextApiResponse } from 'next'
import { getUsers } from '@/features/users/data/getUsers'
import { toLoggedUserCookie } from '@/features/users/data/loggedUser'
import { reportApiError } from '@/shared/api'
import { isSameOrigin } from '@/shared/apiRoute'
import { getHomePath, getWelcomePath, toLocale, toLocaleCookie } from '@/shared/i18n/locales'
import { preventCaching } from '@/shared/pageResponse'

export const config = { api: { bodyParser: { sizeLimit: '1kb' } } }

// Receives the form of the welcome page, and not a request of a script: it works without JavaScript, and the full
// page load that follows leaves nothing of the previous person on the screen
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  preventCaching(res)

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    res.status(405).json({ error: 'Method not allowed' })
    return
  }

  if (!isSameOrigin(req)) {
    res.status(403).json({ error: 'Cross-origin request refused' })
    return
  }

  const { userId, locale }: { userId?: unknown; locale?: unknown } = Object(req.body)
  const chosenLocale = toLocale(typeof locale === 'string' ? locale : undefined)

  try {
    const { users } = await getUsers()
    const user = users.find(({ id }) => String(id) === userId)

    if (user) {
      // The language too: opening the home page would otherwise follow the language of the browser
      res.setHeader('Set-Cookie', [toLoggedUserCookie(user), toLocaleCookie(chosenLocale)])
      res.redirect(303, getHomePath(chosenLocale))
      return
    }
  } catch (error) {
    reportApiError('User not chosen:', error)
  }

  res.redirect(303, `${getWelcomePath(chosenLocale)}?error=1`)
}
