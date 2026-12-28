import { fireEvent, render, screen, within } from '@testing-library/react'
import { MessageList } from '../MessageList'

const createMessage = (id: number, isMine: boolean) => ({
  id,
  isMine,
  body: `Message ${id}`,
  dateTime: '2021-07-07T06:04:09.000Z',
  dayLabel: '7 juillet 2021',
  timeLabel: '08:04',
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
  it('says that my message was sent, on the last one only', () => {
    const { rerender } = render(
      <MessageList messages={[createMessage(1, true), createMessage(2, true)]} participantName="Jeremie" />,
    )
    expect(within(screen.getAllByRole('listitem')[1]).getByText('Envoyé')).toBeInTheDocument()
    expect(screen.getAllByText('Envoyé')).toHaveLength(1)

    rerender(<MessageList messages={[createMessage(1, true), createMessage(2, false)]} participantName="Jeremie" />)
    expect(screen.queryByText('Envoyé')).not.toBeInTheDocument()
  })

  it('gives each day its title and its messages', () => {
    const messages = [createMessage(1, true), { ...createMessage(2, false), dayLabel: 'hier' }, { ...createMessage(3, false), dayLabel: 'hier' }]
    render(<MessageList messages={messages} participantName="Jeremie" />)

    expect(screen.getAllByRole('heading', { level: 2 }).map(({ textContent }) => textContent)).toEqual(['7 juillet 2021', 'hier'])
    expect(screen.getAllByRole('list').map((list) => within(list).getAllByRole('listitem').length)).toEqual([1, 2])
  })

  it('goes back to the bottom when I send a message', () => {
    expect(scrollAfterAdding(true)).toBe(0)
  })

  it('does not move while I read older messages, but offers to go to the new one', () => {
    expect(scrollAfterAdding(false)).toBe(-300)

    fireEvent.click(screen.getByRole('button', { name: 'Voir le nouveau message' }))
    const region = screen.getByRole('region', { name: 'Messages' })
    expect(region.scrollTop).toBe(0)
    expect(region).toHaveFocus()

    fireEvent.scroll(region)
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('offers nothing when the new message is already visible', () => {
    const { rerender } = render(<MessageList messages={[createMessage(1, true)]} participantName="Jeremie" />)
    rerender(<MessageList messages={[createMessage(1, true), createMessage(2, false)]} participantName="Jeremie" />)

    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })
})
