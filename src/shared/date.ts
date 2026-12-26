const LOCALE = 'fr-FR'
const TIME_ZONE = 'Europe/Paris'

const dateFormatter = new Intl.DateTimeFormat(LOCALE, { dateStyle: 'long', timeZone: TIME_ZONE })
const dateTimeFormatter = new Intl.DateTimeFormat(LOCALE, {
  dateStyle: 'long',
  timeStyle: 'short',
  timeZone: TIME_ZONE,
})

const toDate = (timestamp: number): Date => new Date(timestamp * 1000)

export const toIsoDate = (timestamp: number): string => toDate(timestamp).toISOString()

export const formatDate = (timestamp: number): string => dateFormatter.format(toDate(timestamp))

export const formatDateTime = (timestamp: number): string => dateTimeFormatter.format(toDate(timestamp))
