import { render, screen } from '@testing-library/react'
import { MessageList } from '../MessageList'

const createMessage = (id: number, isMine: boolean) => ({
  id,
  isMine,
  body: `Message ${id}`,
  dateTime: '2021-07-07T06:04:09.000Z',
  dateLabel: '7 juillet 2021 à 08:04',
})

// 0 is the bottom of the list, older messages have a negative position
const scrollAfterAdding = (isMine: boolean) => {
  const messages = [createMessage(1, true), createMessage(2, false)]
  const { rerender } = render(<MessageList messages={messages} participantName="Jeremie" />)
  const region = screen.getByRole('region', { name: 'Messages' })
  region.scrollTop = -300

  rerender(<MessageList messages={[...messages, createMessage(3, isMine)]} participantName="Jeremie" />)

  return region.scrollTop
}

describe('MessageList', () => {
  it('goes back to the bottom when I send a message', () => {
    expect(scrollAfterAdding(true)).toBe(0)
  })

  it('does not move while I read older messages', () => {
    expect(scrollAfterAdding(false)).toBe(-300)
  })
})
