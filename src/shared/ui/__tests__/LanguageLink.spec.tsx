import { fireEvent, render, screen } from '@testing-library/react'
import Router from 'next/router'
import type { Locale } from '../../i18n/locales'
import { LocaleProvider } from '../../i18n/LocaleContext'
import { LanguageLink } from '../LanguageLink'

const createLink = (locale: Locale) => (
  <LocaleProvider value={locale}>
    <LanguageLink path="/conversations/1" />
  </LocaleProvider>
)

describe('LanguageLink', () => {
  // jsdom cannot open pages, and says so on the console
  beforeEach(() => jest.spyOn(console, 'error').mockImplementation(() => {}))
  afterEach(() => {
    jest.restoreAllMocks()
    document.cookie = 'NEXT_LOCALE=; path=/; max-age=0'
  })

  it.each<[Locale, string, Locale]>([
    ['fr', 'English', 'en'],
    ['en', 'Français', 'fr'],
  ])('offers the other language, in that language (%s)', (locale, name, other) => {
    render(createLink(locale))

    const link = screen.getByRole('link', { name })
    expect(link).toHaveAttribute('lang', other)
    expect(link).toHaveAttribute('hreflang', other)
    expect(link).toHaveAttribute('href', '/conversations/1')
  })

  it.each([
    ['another language', 'fr', false, [['/conversations/3', undefined, { locale: 'en', scroll: false }]]],
    ['the same language', 'en', true, []],
  ])('keeps the current language when going back to a page seen in %s', (_case, locale, isLeftToNext, replaced) => {
    jest.spyOn(Router, 'ready').mockImplementation((callback) => callback())
    const beforePopState = jest.fn()
    const replace = jest.fn()
    jest.replaceProperty(Router, 'router', { locale: 'en', beforePopState, replace } as unknown as typeof Router.router)
    render(createLink('en'))

    const [[handlePopState]] = beforePopState.mock.calls
    expect(handlePopState({ as: '/conversations/3', options: { locale } })).toBe(isLeftToNext)
    expect(replace.mock.calls).toEqual(replaced)
  })

  it('remembers the choice, and announces the new language once it is displayed', () => {
    const { rerender } = render(createLink('fr'))
    expect(screen.getByRole('status')).toBeEmptyDOMElement()

    fireEvent.click(screen.getByRole('link'))
    expect(document.cookie).toContain('NEXT_LOCALE=en')
    expect(screen.getByRole('status')).toBeEmptyDOMElement()

    rerender(createLink('en'))
    expect(screen.getByRole('status')).toHaveTextContent('The app is now in English.')
  })
})
