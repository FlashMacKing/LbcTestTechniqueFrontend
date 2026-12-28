import { render, screen } from '@testing-library/react'
import { ReceivedMessages } from '../ReceivedMessages'

const createMessage = (id: number, isMine: boolean) => ({
  id,
  isMine,
  body: `Message ${id}`,
  dateTime: '2021-07-07T06:04:09.000Z',
  dayLabel: '7 juillet 2021',
  timeLabel: '08:04',
})

const show = (...messages: ReturnType<typeof createMessage>[]) => (
  <ReceivedMessages messages={messages} participantName="Jeremie" />
)

describe('ReceivedMessages', () => {
  it('announces what the other person writes while the conversation is open, and nothing else', () => {
    const [old, received, mine] = [createMessage(1, false), createMessage(2, false), createMessage(3, true)]
    const { rerender } = render(show(old))
    expect(screen.getByRole('status')).toBeEmptyDOMElement()

    rerender(show(old, received))
    expect(screen.getByRole('status')).toHaveTextContent(/^Jeremie, Message 2$/)

    rerender(show(old, received, mine))
    expect(screen.getByRole('status')).toBeEmptyDOMElement()
  })

  it('announces the first message of a conversation', () => {
    const { rerender } = render(show())
    rerender(show(createMessage(1, false)))

    expect(screen.getByRole('status')).toHaveTextContent('Jeremie, Message 1')
  })
})
