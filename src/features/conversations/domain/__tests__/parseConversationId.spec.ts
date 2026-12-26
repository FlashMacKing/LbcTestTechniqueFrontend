import { parseConversationId } from '../parseConversationId'

describe('parseConversationId', () => {
  it.each([
    ['1', 1],
    ['120', 120],
    [String(Number.MAX_SAFE_INTEGER), Number.MAX_SAFE_INTEGER],
  ])('reads "%s"', (value, id) => {
    expect(parseConversationId(value)).toBe(id)
  })

  it.each([
    '0',
    '-1',
    '+1',
    'abc',
    '1abc',
    '1.5',
    '1e3',
    '01',
    ' 1',
    '1\n',
    '',
    '99999999999999999999',
    ['1'],
    undefined,
  ])('rejects %j', (value) => {
    expect(parseConversationId(value)).toBeNull()
  })
})
