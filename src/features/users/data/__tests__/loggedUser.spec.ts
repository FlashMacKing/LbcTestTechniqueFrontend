/** @jest-environment node */
import { readExpectedUser, readLoggedUser, toLoggedUserCookie } from '../loggedUser'

// What Next.js does with the header of the request
const toCookies = (cookie: string) => {
  const [name, value] = cookie.split(';')[0].split('=')

  return { [name]: decodeURIComponent(value) }
}

describe('loggedUser', () => {
  it.each(['Thibaut', 'Éloïse; Max', 'a:b', '李'])('finds "%s" again in the cookie', (nickname) => {
    const user = { id: 4, nickname }

    expect(readLoggedUser(toCookies(toLoggedUserCookie(user)))).toEqual(user)
  })

  it('hides the cookie from the scripts and from the requests of other sites', () => {
    const cookie = toLoggedUserCookie({ id: 4, nickname: 'Elodie' })

    expect(cookie).toContain('; httponly')
    expect(cookie).toContain('; samesite=lax')
  })

  it.each([undefined, '', '4', '4:', ':Elodie', '0:Elodie', '1.5:Elodie', 'x:Elodie'])('refuses the value %j', (user) => {
    expect(readLoggedUser({ user })).toBeNull()
  })

  it('returns the user only if they are the expected one', () => {
    const cookies = { user: '4:Elodie' }

    expect(readExpectedUser(cookies, 4)).toEqual({ id: 4, nickname: 'Elodie' })
    expect(readExpectedUser(cookies, '4')).toBeNull()
    expect(readExpectedUser(cookies, 1)).toBeNull()
    expect(readExpectedUser({}, undefined)).toBeNull()
  })
})
