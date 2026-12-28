import type { Locale } from './i18n/locales'
import { translations } from './i18n/translations'

const TIME_ZONE = 'Europe/Paris'

const createFormatters = (language: string) => ({
  date: new Intl.DateTimeFormat(language, { dateStyle: 'long', timeZone: TIME_ZONE }),
  weekday: new Intl.DateTimeFormat(language, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: TIME_ZONE,
  }),
  time: new Intl.DateTimeFormat(language, { timeStyle: 'short', timeZone: TIME_ZONE }),
})

const formatters: Record<Locale, ReturnType<typeof createFormatters>> = {
  fr: createFormatters('fr-FR'),
  // The day before the month and 24 hours, as in France
  en: createFormatters('en-GB'),
}
// This locale writes 2021-07-07
const isoDayFormatter = new Intl.DateTimeFormat('en-CA', { dateStyle: 'short', timeZone: TIME_ZONE })

const ONE_DAY_IN_MS = 24 * 60 * 60 * 1000

const toDate = (timestamp: number): Date => new Date(timestamp * 1000)

export const toIsoDate = (timestamp: number): string => toDate(timestamp).toISOString()

export const toTimestamp = (isoDate: string): number => Date.parse(isoDate) / 1000

// Supabase sends its dates as text, more precise than a second
export const parseIsoDate = (value: unknown): number | null =>
  typeof value === 'string' && !Number.isNaN(Date.parse(value)) ? Math.floor(toTimestamp(value)) : null

export const getNow = (): number => Math.floor(Date.now() / 1000)

export const formatTime = (timestamp: number, locale: Locale): string =>
  formatters[locale].time.format(toDate(timestamp))

const toIsoDay = (timestamp: number): string => isoDayFormatter.format(toDate(timestamp))

// Between two midnights in UTC: every day has 24 hours, even when the clocks change in Paris
const getDaysAgo = (timestamp: number, now: number): number =>
  (Date.parse(toIsoDay(now)) - Date.parse(toIsoDay(timestamp))) / ONE_DAY_IN_MS

// "aujourd’hui", "hier", "lundi 21 décembre" this year, or "7 juillet 2021"
export const formatDay = (timestamp: number, locale: Locale, now = getNow()): string => {
  const daysAgo = getDaysAgo(timestamp, now)

  if (daysAgo === 0) {
    return translations[locale].dates.today
  }

  if (daysAgo === 1) {
    return translations[locale].dates.yesterday
  }

  const isThisYear = toIsoDay(timestamp).slice(0, 4) === toIsoDay(now).slice(0, 4)
  const { weekday, date } = formatters[locale]

  return (isThisYear ? weekday : date).format(toDate(timestamp))
}

// The time only matters for recent dates
export const formatRecentDate = (timestamp: number, locale: Locale, now = getNow()): string => {
  const day = formatDay(timestamp, locale, now)
  const daysAgo = getDaysAgo(timestamp, now)

  return daysAgo === 0 || daysAgo === 1
    ? translations[locale].dates.dayAndTime(day, formatTime(timestamp, locale))
    : day
}
