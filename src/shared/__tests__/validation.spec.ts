import { isFilledString, isPositiveInteger, isTimestamp } from '../validation'

describe('isPositiveInteger', () => {
  it.each([
    [1, true],
    [0, false],
    [-1, false],
    [1.5, false],
    [NaN, false],
    [Infinity, false],
    ['1', false],
    [undefined, false],
  ])('for %p, returns %p', (value, expected) => {
    expect(isPositiveInteger(value)).toBe(expected)
  })
})

describe('isFilledString', () => {
  it.each([
    ['Jeremie', true],
    ['', false],
    ['  \n', false],
    [1, false],
    [null, false],
  ])('for %p, returns %p', (value, expected) => {
    expect(isFilledString(value)).toBe(expected)
  })
})

describe('isTimestamp', () => {
  it.each([
    [1625637849, true],
    [8.64e12, true],
    [8.64e12 + 1, false],
    [0, false],
    [1625637849.5, false],
    ['1625637849', false],
  ])('for %p, returns %p', (value, expected) => {
    expect(isTimestamp(value)).toBe(expected)
  })
})
