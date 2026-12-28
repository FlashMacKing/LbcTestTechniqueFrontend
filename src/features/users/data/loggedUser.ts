import { isFilledString, isPositiveInteger } from '@/shared/validation'
import type { UserSummary } from '../domain/user'

const COOKIE_NAME = 'user'
const ONE_MONTH_IN_SECONDS = 30 * 24 * 60 * 60

type Cookies = Partial<Record<string, string>>

// The person chosen on the welcome page. There is no password in the exercise: this says who the visitor wants to be,
// it does not prove it. The name comes with the id, so that no page needs one more request to display it
export const readLoggedUser = (cookies: Cookies): UserSummary | null => {
  const [id, ...nickname] = cookies[COOKIE_NAME]?.split(':') ?? []
  const user = { id: Number(id), nickname: nickname.join(':') }

  return isPositiveInteger(user.id) && isFilledString(user.nickname) ? user : null
}

// For what an open page sends: someone else may have been chosen since, in another tab
export const readExpectedUser = (cookies: Cookies, expectedId: unknown): UserSummary | null => {
  const user = readLoggedUser(cookies)

  return user?.id === expectedId ? user : null
}

// Not readable by the scripts of the page
export const toLoggedUserCookie = ({ id, nickname }: UserSummary): string =>
  `${COOKIE_NAME}=${encodeURIComponent(`${id}:${nickname}`)}; path=/; max-age=${ONE_MONTH_IN_SECONDS}; httponly; samesite=lax`
