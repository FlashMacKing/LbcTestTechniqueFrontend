import { translations } from '../translations'

// Every text, by its path. The ones that need a value are called with one
const getTexts = (value: unknown, path = ''): [string, string][] => {
  if (typeof value === 'string') {
    return [[path, value]]
  }

  if (typeof value === 'function') {
    return [1, 2].map((count) => [`${path}(${count})`, value(count, 'time')])
  }

  return Object.entries(value as object).flatMap(([key, child]) => getTexts(child, `${path}.${key}`))
}

const french = getTexts(translations.fr)
const english = getTexts(translations.en)

// The type check already refuses a missing text
describe('translations', () => {
  it('leave no text empty, except where French has none', () => {
    const getEmptyTexts = (texts: [string, string][]) => texts.filter(([, text]) => text.trim() === '').map(([path]) => path)

    expect(getEmptyTexts(english)).toEqual(getEmptyTexts(french))
    expect(getEmptyTexts(french).every((path) => path.endsWith('.detail'))).toBe(true)
  })

  it('leave no French in English', () => {
    expect(english.filter(([, text]) => /[à-ÿ\u00a0]/i.test(text))).toEqual([])
  })

  it('keep French punctuation with the word before', () => {
    expect(french.filter(([, text]) => / [:?!;]/.test(text))).toEqual([])
  })

  it('use the singular for one', () => {
    expect(translations.fr.userPicker.found(1)).toBe('1 personne trouvée')
    expect(translations.fr.userPicker.found(2)).toBe('2 personnes trouvées')
    expect(translations.en.userPicker.found(1)).toBe('1 person found')
    expect(translations.en.userPicker.found(2)).toBe('2 people found')
  })
})
