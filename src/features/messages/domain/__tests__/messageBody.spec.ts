import { MAX_MESSAGE_LENGTH, parseMessageBody } from '../messageBody'

describe('parseMessageBody', () => {
  it.each([
    ['removes the spaces around the text', '  Bonjour \n', 'Bonjour'],
    ['keeps the line breaks inside the text', 'Bonjour\n\nÀ demain', 'Bonjour\n\nÀ demain'],
    ['accepts the longest text', 'a'.repeat(MAX_MESSAGE_LENGTH), 'a'.repeat(MAX_MESSAGE_LENGTH)],
    ['does not count the spaces around the text', ` ${'a'.repeat(MAX_MESSAGE_LENGTH)} `, 'a'.repeat(MAX_MESSAGE_LENGTH)],
    ['refuses an empty text', '', null],
    ['refuses a blank text', ' \n\t', null],
    ['refuses a text that is too long', 'a'.repeat(MAX_MESSAGE_LENGTH + 1), null],
    ['refuses a number', 12, null],
    ['refuses a missing value', undefined, null],
    ['refuses a list', ['Bonjour'], null],
  ])('%s', (_case, value, expected) => {
    expect(parseMessageBody(value)).toBe(expected)
  })
})
