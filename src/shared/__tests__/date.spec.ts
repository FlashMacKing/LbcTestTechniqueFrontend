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
  const { formatDate, formatDateTime, toIsoDate } = loadDateModule(serverTimeZone)

  it.each([
    ['2021-07-07T09:04:27Z', '7 juillet 2021'],
    ['2021-07-07T22:30:00Z', '8 juillet 2021'],
    ['2021-12-31T22:59:59Z', '31 décembre 2021'],
    ['2021-12-31T23:30:00Z', '1 janvier 2022'],
  ])('formats the date %s in Paris time as "%s"', (isoDate, label) => {
    expect(formatDate(toTimestamp(isoDate))).toBe(label)
  })

  it.each([
    ['2021-07-07T09:04:27Z', '7 juillet 2021 à 11:04'],
    ['2021-07-07T22:30:00Z', '8 juillet 2021 à 00:30'],
    ['2021-12-31T22:59:59Z', '31 décembre 2021 à 23:59'],
  ])('formats the date and time %s in Paris time as "%s"', (isoDate, label) => {
    expect(formatDateTime(toTimestamp(isoDate))).toBe(label)
  })

  it('gives the machine-readable date in UTC', () => {
    expect(toIsoDate(1625648667)).toBe('2021-07-07T09:04:27.000Z')
  })
})
