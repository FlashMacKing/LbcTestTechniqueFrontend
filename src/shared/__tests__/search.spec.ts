import { matchesSearch } from '../search'

describe('matchesSearch', () => {
  it.each([
    ['Élodie', 'elo', true],
    ['Elodie', ' ÉLO ', true],
    ['Elodie', 'die', true],
    ['Elodie', '', true],
    ['Elodie', 'pat', false],
  ])('"%s" for "%s": %s', (name, query, expected) => {
    expect(matchesSearch(name, query)).toBe(expected)
  })
})
