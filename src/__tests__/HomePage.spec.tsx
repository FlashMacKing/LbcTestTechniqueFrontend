import { render, screen, within } from '@testing-library/react'
import HomePage from '../pages'

const conversations = [
  { id: 3, participantName: 'Elodie', dateTime: '2021-07-07T09:04:27.000Z', dateLabel: '7 juillet 2021' },
  { id: 2, participantName: 'Patrick', dateTime: '2021-05-06T07:04:27.000Z', dateLabel: '6 mai 2021' },
]

const hiddenNotice = 'Certaines conversations n’ont pas pu être affichées.'

describe('HomePage', () => {
  it('lists the conversations in the order received', () => {
    render(<HomePage status="success" conversations={conversations} hasHiddenConversations={false} />)

    expect(screen.getByRole('heading', { level: 1, name: 'Mes conversations' })).toBeInTheDocument()
    const items = within(screen.getByRole('list')).getAllByRole('listitem')
    expect(items).toHaveLength(2)
    expect(within(items[0]).getByText('Elodie')).toBeInTheDocument()
    expect(within(items[0]).getByText('7 juillet 2021')).toHaveAttribute('dateTime', '2021-07-07T09:04:27.000Z')
    expect(within(items[1]).getByText('Patrick')).toBeInTheDocument()
    expect(screen.queryByText(hiddenNotice)).not.toBeInTheDocument()
  })

  it('opens each conversation with a single link', () => {
    render(<HomePage status="success" conversations={conversations} hasHiddenConversations={false} />)

    expect(screen.getAllByRole('link')).toHaveLength(2)
    expect(screen.getByRole('link', { name: /^Elodie\s*7 juillet 2021$/ })).toHaveAttribute('href', '/conversations/3')
    expect(screen.getByRole('link', { name: /^Patrick\s*6 mai 2021$/ })).toHaveAttribute('href', '/conversations/2')
  })

  it('says when some conversations are hidden', () => {
    render(<HomePage status="success" conversations={conversations} hasHiddenConversations />)

    expect(screen.getByText(hiddenNotice)).toBeInTheDocument()
  })

  it('explains that there is no conversation yet', () => {
    render(<HomePage status="success" conversations={[]} hasHiddenConversations={false} />)

    expect(screen.getByRole('heading', { level: 2, name: 'Aucune conversation' })).toBeInTheDocument()
    expect(screen.queryByRole('list')).not.toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('announces an error and offers to reload the page', () => {
    render(<HomePage status="error" />)

    const alert = within(screen.getByRole('alert'))
    expect(alert.getByRole('heading', { level: 2, name: 'Vos conversations sont indisponibles' })).toBeInTheDocument()
    const retry = alert.getByRole<HTMLButtonElement>('button', { name: 'Réessayer' })
    expect(retry).toHaveAttribute('type', 'submit')
    expect(retry.form).toHaveAttribute('action', '/')
  })
})
