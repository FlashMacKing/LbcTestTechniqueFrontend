import { addSentMessages, groupByDay, toDisplayedMessages } from '../displayedMessage'
import type { Message } from '../message'

const createMessage = (overrides: Partial<Message> = {}): Message => ({
  id: 1,
  conversationId: 1,
  authorId: 1,
  timestamp: 1625648667,
  body: 'Bonjour',
  ...overrides,
})

describe('toDisplayedMessages', () => {
  it('keeps only the fields to display', () => {
    expect(toDisplayedMessages([createMessage()], 1, 'fr')).toEqual([
      {
        id: 1,
        isMine: true,
        body: 'Bonjour',
        dateTime: '2021-07-07T09:04:27.000Z',
        dayLabel: '7 juillet 2021',
        timeLabel: '11:04',
      },
    ])
  })

  it('attributes to the other side every message the user did not write', () => {
    const messages = [
      createMessage({ id: 1, authorId: 1 }),
      createMessage({ id: 2, authorId: 2 }),
      createMessage({ id: 3, authorId: 7 }),
    ]

    expect(toDisplayedMessages(messages, 2, 'fr').map(({ isMine }) => isMine)).toEqual([false, true, false])
  })

  it('puts the oldest first, then the lower id, without changing its input', () => {
    const messages = [
      createMessage({ id: 4, timestamp: 300 }),
      createMessage({ id: 3, timestamp: 200 }),
      createMessage({ id: 5, timestamp: 100 }),
      createMessage({ id: 2, timestamp: 200 }),
    ]

    expect(toDisplayedMessages(messages, 1, 'fr').map(({ id }) => id)).toEqual([5, 2, 3, 4])
    expect(messages.map(({ id }) => id)).toEqual([4, 3, 5, 2])
  })
})

describe('groupByDay', () => {
  it('keeps the messages of a same day together, in order', () => {
    const messages = toDisplayedMessages(
      [
        createMessage({ id: 1, timestamp: 1625648667 }),
        createMessage({ id: 2, timestamp: 1625648700 }),
        createMessage({ id: 3, timestamp: 1625748667 }),
      ],
      1,
      'fr',
    )

    expect(groupByDay(messages)).toEqual([
      { dayLabel: '7 juillet 2021', messages: messages.slice(0, 2) },
      { dayLabel: '8 juillet 2021', messages: messages.slice(2) },
    ])
    expect(groupByDay([])).toEqual([])
  })
})

describe('addSentMessages', () => {
  // 23:50 then 00:10 in Paris
  const evening = { id: 1, isMine: false, body: 'Bonsoir', dateTime: '2021-07-07T21:50:00.000Z', dayLabel: 'aujourd’hui', timeLabel: '23:50' }
  const night = { id: 2, isMine: true, body: 'Bonne nuit', dateTime: '2021-07-07T22:10:00.000Z', dayLabel: 'aujourd’hui', timeLabel: '00:10' }

  it('changes nothing when no message was sent, or when the page data already has it', () => {
    expect(addSentMessages([evening], [], 'fr')).toEqual([evening])
    expect(addSentMessages([evening, night], [night], 'fr')).toEqual([evening, night])
  })

  it('separates the days when a message is sent after midnight', () => {
    expect(groupByDay(addSentMessages([evening], [night], 'fr'))).toEqual([
      { dayLabel: 'hier', messages: [{ ...evening, dayLabel: 'hier' }] },
      { dayLabel: 'aujourd’hui', messages: [night] },
    ])
  })

  it('writes the labels of a sent message in the language of the page', () => {
    const { dayLabel: _day, timeLabel: _time, ...sent } = night
    const last = addSentMessages([{ ...evening, dayLabel: 'today' }], [sent], 'en')

    expect(last.map(({ dayLabel, timeLabel }) => [dayLabel, timeLabel])).toEqual([
      ['yesterday', '23:50'],
      ['today', '00:10'],
    ])
  })
})
