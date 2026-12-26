const COOKIE_NAME = 'comfort'
const ONE_YEAR_IN_SECONDS = 365 * 24 * 60 * 60
const textSizes = ['normal', 'large', 'x-large'] as const

export type TextSize = (typeof textSizes)[number]

export interface Comfort {
  textSize: TextSize
  hasReadableFont: boolean
  hasMoreSpace: boolean
  hasQuickReplies: boolean
}

export const defaultComfort: Comfort = {
  textSize: 'normal',
  hasReadableFont: false,
  hasMoreSpace: false,
  hasQuickReplies: true,
}

// Reads the "Cookie" header on the server, or document.cookie in the browser
export const readComfort = (cookies = ''): Comfort => {
  const cookie = cookies.split('; ').find((pair) => pair.startsWith(`${COOKIE_NAME}=`))
  const values = cookie?.slice(COOKIE_NAME.length + 1).split('.') ?? []

  return {
    textSize: textSizes.find((size) => values.includes(size)) ?? defaultComfort.textSize,
    hasReadableFont: values.includes('readable'),
    hasMoreSpace: values.includes('airy'),
    hasQuickReplies: !values.includes('no-replies'),
  }
}

// A cookie and not localStorage: the server applies the choices, so the page never changes size while it loads
export const toComfortCookie = ({ textSize, hasReadableFont, hasMoreSpace, hasQuickReplies }: Comfort): string => {
  const values = [
    textSize,
    hasReadableFont && 'readable',
    hasMoreSpace && 'airy',
    !hasQuickReplies && 'no-replies',
  ].filter(Boolean)

  return `${COOKIE_NAME}=${values.join('.')}; path=/; max-age=${ONE_YEAR_IN_SECONDS}; samesite=lax`
}

// Attributes of the <html> element, read by globals.css
export const toComfortAttributes = ({ textSize, hasReadableFont, hasMoreSpace, hasQuickReplies }: Comfort) => ({
  'data-text-size': textSize,
  'data-font': hasReadableFont ? 'readable' : 'default',
  'data-spacing': hasMoreSpace ? 'airy' : 'default',
  'data-quick-replies': hasQuickReplies ? 'on' : 'off',
})
