import { updateLastMessageDates } from '../conversationSummary'

const elodie = { id: 3, participantName: 'Elodie', dateTime: '2021-07-07T09:04:27.000Z', dateLabel: '7 juillet 2021' }
const jeremie = { id: 1, participantName: 'Jeremie', dateTime: '2021-05-06T07:04:27.000Z', dateLabel: '6 mai 2021' }

describe('updateLastMessageDates', () => {
  it('changes nothing when no message was sent', () => {
    expect(updateLastMessageDates([elodie, jeremie], {}, 'fr')).toEqual([elodie, jeremie])
  })

  it('dates the conversation of the message sent and moves it to the top', () => {
    // 23:30 in Paris is still the same day, unlike in later time zones
    const dateTime = '2021-07-08T21:30:00.000Z'

    expect(updateLastMessageDates([elodie, jeremie], { 1: dateTime }, 'fr')).toEqual([
      { ...jeremie, dateTime, dateLabel: '8 juillet 2021' },
      elodie,
    ])
  })

  it('knows that the last message is now mine', () => {
    const received = { ...jeremie, isLastMessageReceived: true as const }

    const [updated] = updateLastMessageDates([received], { 1: '2021-07-08T21:30:00.000Z' }, 'fr')
    expect(updated.isLastMessageReceived).toBeUndefined()
  })

  it('keeps the date of the list when it is more recent', () => {
    expect(updateLastMessageDates([elodie, jeremie], { 3: '2021-07-01T00:00:00.000Z' }, 'fr')).toEqual([elodie, jeremie])
  })
})
