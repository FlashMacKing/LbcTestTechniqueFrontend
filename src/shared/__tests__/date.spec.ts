type DateModule = typeof import('../date')

const toTimestamp = (isoDate: string): number => Date.parse(isoDate) / 1000

// Loads the module as if the server ran far from Paris, so a missing time zone fails wherever the tests run
const loadDateModule = (serverTimeZone: string): DateModule => {
  const { DateTimeFormat } = Intl
  const spy = jest
    .spyOn(Intl, 'DateTimeFormat')
    .mockImplementation((locales, options) => new DateTimeFormat(locales, { timeZone: serverTimeZone, ...options }))
  let dateModule: DateModule | undefined

  jest.isolateModules(() => {
    dateModule = require('../date')
  })
  spy.mockRestore()

  if (!dateModule) {
    throw new Error('The date module was not loaded')
  }

  return dateModule
}

describe.each(['America/Los_Angeles', 'Pacific/Auckland'])('on a server in %s', (serverTimeZone) => {
  const { formatDay, formatRecentDate, formatTime, toIsoDate } = loadDateModule(serverTimeZone)
  // 11:00 in Paris
  const now = toTimestamp('2021-12-24T10:00:00Z')

  it.each([
    ['2021-12-24T09:04:27Z', 'aujourd’hui', 'aujourd’hui à 10:04'],
    ['2021-12-23T23:00:00Z', 'aujourd’hui', 'aujourd’hui à 00:00'],
    ['2021-12-23T22:59:59Z', 'hier', 'hier à 23:59'],
    ['2021-12-22T22:59:59Z', 'mercredi 22 décembre', 'mercredi 22 décembre'],
    ['2020-12-31T23:30:00Z', 'vendredi 1 janvier', 'vendredi 1 janvier'],
    ['2020-12-31T22:30:00Z', '31 décembre 2020', '31 décembre 2020'],
  ])('describes %s in Paris time as "%s", or "%s" in the list', (isoDate, day, recentDate) => {
    expect(formatDay(toTimestamp(isoDate), 'fr', now)).toBe(day)
    expect(formatRecentDate(toTimestamp(isoDate), 'fr', now)).toBe(recentDate)
  })

  it.each([
    ['2021-12-24T09:04:27Z', 'today', 'today at 10:04'],
    ['2021-12-23T22:59:59Z', 'yesterday', 'yesterday at 23:59'],
    ['2021-12-22T22:59:59Z', expect.stringMatching(/^Wednesday,? 22 December$/), expect.stringMatching(/^Wednesday/)],
    ['2020-12-31T22:30:00Z', '31 December 2020', '31 December 2020'],
  ])('describes %s in English too, still in Paris time', (isoDate, day, recentDate) => {
    expect(formatDay(toTimestamp(isoDate), 'en', now)).toEqual(day)
    expect(formatRecentDate(toTimestamp(isoDate), 'en', now)).toEqual(recentDate)
  })

  it('finds the day before when the clocks have changed', () => {
    // 31 October 2021 lasted 25 hours in Paris
    expect(formatDay(toTimestamp('2021-10-30T22:30:00Z'), 'fr', toTimestamp('2021-10-31T23:30:00Z'))).toBe('hier')
  })

  it('formats the time in Paris time', () => {
    expect(formatTime(toTimestamp('2021-07-07T22:30:00Z'), 'fr')).toBe('00:30')
    expect(formatTime(toTimestamp('2021-07-07T22:30:00Z'), 'en')).toBe('00:30')
  })

  it('gives the machine-readable date in UTC', () => {
    expect(toIsoDate(1625648667)).toBe('2021-07-07T09:04:27.000Z')
  })
})
