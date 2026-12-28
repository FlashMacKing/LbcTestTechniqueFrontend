// The same list is in next.config.js, which cannot import TypeScript
export const locales = ['fr', 'en'] as const

export type Locale = (typeof locales)[number]

export const defaultLocale: Locale = 'fr'

const ONE_YEAR_IN_SECONDS = 365 * 24 * 60 * 60

export const toLocale = (value?: string): Locale => locales.find((locale) => locale === value) ?? defaultLocale

// next/link and the router add the language by themselves: only for the addresses they do not write
export const getHomePath = (locale: Locale): string => (locale === defaultLocale ? '/' : `/${locale}`)
export const getWelcomePath = (locale: Locale): string => (locale === defaultLocale ? '/welcome' : `/${locale}/welcome`)

// "/en/conversations/1" gives "/conversations/1", and "/en" gives "/"
export const removeLocale = (path: string): string => {
  const pathWithoutLocale = path.replace(new RegExp(`^/(${locales.join('|')})(?=[/?#]|$)`), '')

  return pathWithoutLocale.startsWith('/') ? pathWithoutLocale : `/${pathWithoutLocale}`
}

// Next.js reads this cookie, before the language of the browser, when someone opens "/"
export const toLocaleCookie = (locale: Locale): string =>
  `NEXT_LOCALE=${locale}; path=/; max-age=${ONE_YEAR_IN_SECONDS}; samesite=lax`
