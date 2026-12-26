const LOCALE = 'fr-FR'
const TIME_ZONE = 'Europe/Paris'

const dateFormatter = new Intl.DateTimeFormat(LOCALE, { dateStyle: 'long', timeZone: TIME_ZONE })
const weekdayFormatter = new Intl.DateTimeFormat(LOCALE, {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  timeZone: TIME_ZONE,
})
const timeFormatter = new Intl.DateTimeFormat(LOCALE, { timeStyle: 'short', timeZone: TIME_ZONE })
// This locale writes 2021-07-07
const isoDayFormatter = new Intl.DateTimeFormat('en-CA', { dateStyle: 'short', timeZone: TIME_ZONE })

const ONE_DAY_IN_MS = 24 * 60 * 60 * 1000

const toDate = (timestamp: number): Date => new Date(timestamp * 1000)

export const toIsoDate = (timestamp: number): string => toDate(timestamp).toISOString()

export const toTimestamp = (isoDate: string): number => Date.parse(isoDate) / 1000

export const getNow = (): number => Math.floor(Date.now() / 1000)

export const formatTime = (timestamp: number): string => timeFormatter.format(toDate(timestamp))

// "aujourd’hui", "hier", "lundi 21 décembre" this year, or "7 juillet 2021"
export const formatDay = (timestamp: number, now = getNow()): string => {
  const day = isoDayFormatter.format(toDate(timestamp))
  const today = isoDayFormatter.format(toDate(now))
  // Between two midnights in UTC: every day has 24 hours, even when the clocks change in Paris
  const daysAgo = (Date.parse(today) - Date.parse(day)) / ONE_DAY_IN_MS

  if (daysAgo === 0) {
    return 'aujourd’hui'
  }

  if (daysAgo === 1) {
    return 'hier'
  }

  const isThisYear = day.slice(0, 4) === today.slice(0, 4)

  return (isThisYear ? weekdayFormatter : dateFormatter).format(toDate(timestamp))
}

// The time only matters for recent dates
export const formatRecentDate = (timestamp: number, now = getNow()): string => {
  const day = formatDay(timestamp, now)

  return day === 'aujourd’hui' || day === 'hier' ? `${day} à ${formatTime(timestamp)}` : day
}
