/** @jest-environment node */
import nextConfig from '../../../../next.config'
import { defaultLocale, getHomePath, locales, removeLocale, toLocale, toLocaleCookie } from '../locales'

describe('locales', () => {
  it('are the same as in the Next.js configuration', () => {
    expect(nextConfig.i18n).toEqual({ locales, defaultLocale })
  })

  it.each([
    ['en', 'en'],
    ['fr', 'fr'],
    ['de', 'fr'],
    [undefined, 'fr'],
  ])('reads %s as %s', (value, expected) => {
    expect(toLocale(value)).toBe(expected)
  })

  it('gives the address of the home page', () => {
    expect(getHomePath('fr')).toBe('/')
    expect(getHomePath('en')).toBe('/en')
  })

  it.each([
    ['/en', '/'],
    ['/en?a=1', '/?a=1'],
    ['/en/conversations/1', '/conversations/1'],
    ['/conversations/1', '/conversations/1'],
    ['/entry', '/entry'],
    ['/', '/'],
  ])('removes the language of %s', (path, expected) => {
    expect(removeLocale(path)).toBe(expected)
  })

  it('writes the cookie that Next.js reads', () => {
    expect(toLocaleCookie('en')).toMatch(/^NEXT_LOCALE=en; path=\/; /)
  })
})
