import { fireEvent, render, screen, within } from '@testing-library/react'
import type { ComponentProps } from 'react'
import { LocaleProvider } from '@/shared/i18n/LocaleContext'
import HomePage from '../pages'

const conversations = [
  { id: 3, participantName: 'Elodie', dateTime: '2021-07-07T09:04:27.000Z', dateLabel: '7 juillet 2021' },
  { id: 2, participantName: 'Patrick', dateTime: '2021-05-06T07:04:27.000Z', dateLabel: '6 mai 2021' },
]

const hiddenNotice = 'Certaines conversations n’ont pas pu être affichées.'

const placeholder = 'Sélectionnez une conversation'

const renderPage = (props: ComponentProps<typeof HomePage>) =>
  render(HomePage.getLayout(<HomePage {...props} />, props))

const getList = () => within(screen.getByRole('navigation', { name: 'Conversations' }))

describe('HomePage', () => {
  it('stays in English when the user tries again', () => {
    render(
      <LocaleProvider value="en">
        <HomePage status="error" />
      </LocaleProvider>,
    )

    expect(screen.getByRole('button', { name: 'Try again' }).closest('form')).toHaveAttribute('action', '/en')
  })

  it('lists the conversations in the order received', () => {
    renderPage({ status: 'success', conversations, hasHiddenConversations: false })

    expect(screen.getByRole('heading', { level: 1, name: 'Messages' })).toBeInTheDocument()
    const items = getList().getAllByRole('listitem')
    expect(items).toHaveLength(2)
    expect(within(items[0]).getByText('Elodie')).toBeInTheDocument()
    expect(within(items[0]).getByText('7 juillet 2021')).toHaveAttribute('dateTime', '2021-07-07T09:04:27.000Z')
    expect(within(items[1]).getByText('Patrick')).toBeInTheDocument()
    expect(screen.queryByText(hiddenNotice)).not.toBeInTheDocument()
  })

  it('opens each conversation with a single link', () => {
    renderPage({ status: 'success', conversations, hasHiddenConversations: false })

    expect(within(screen.getByRole('list')).getAllByRole('link')).toHaveLength(2)
    expect(screen.getByRole('link', { name: /^Elodie\s*7 juillet 2021$/ })).toHaveAttribute('href', '/conversations/3')
    expect(screen.getByRole('link', { name: /^Patrick\s*6 mai 2021$/ })).toHaveAttribute('href', '/conversations/2')
  })

  it('invites the user to choose a conversation, with none marked as open', () => {
    renderPage({ status: 'success', conversations, hasHiddenConversations: false })

    expect(screen.getByRole('heading', { level: 2, name: placeholder })).toBeInTheDocument()
    screen.getAllByRole('link').forEach((link) => expect(link).not.toHaveAttribute('aria-current'))
  })

  it.each([
    ['above the list', conversations],
    ['from the empty state', []],
  ])('offers to start a conversation %s', (_case, rows) => {
    renderPage({ status: 'success', conversations: rows, hasHiddenConversations: false })

    expect(screen.getByRole('link', { name: 'Nouvelle conversation' })).toHaveAttribute('href', '/conversations/new')
  })

  it('finds a person by name, and says how many were found', () => {
    renderPage({ status: 'success', conversations, hasHiddenConversations: false })
    const search = (value: string) =>
      fireEvent.change(screen.getByRole('searchbox', { name: 'Chercher une personne' }), { target: { value } })

    // The other one announces the new messages
    const [searchStatus] = screen.getAllByRole('status')

    search('élo')
    expect(getList().getAllByRole('listitem')).toHaveLength(1)
    expect(getList().getByText('Elodie')).toBeInTheDocument()
    expect(searchStatus).toHaveTextContent('1 conversation trouvée')

    search('zoé')
    expect(getList().queryByRole('listitem')).not.toBeInTheDocument()
    expect(searchStatus).toHaveTextContent('Personne ne porte ce nom dans vos conversations.')

    search('')
    expect(getList().getAllByRole('listitem')).toHaveLength(2)
    expect(searchStatus).toBeEmptyDOMElement()
  })

  it('says when some conversations are hidden', () => {
    renderPage({ status: 'success', conversations, hasHiddenConversations: true })

    expect(getList().getByText(hiddenNotice)).toBeInTheDocument()
  })

  it('explains that there is no conversation yet', () => {
    renderPage({ status: 'success', conversations: [], hasHiddenConversations: false })

    expect(screen.getByRole('heading', { level: 1, name: 'Messages' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: 'Aucune conversation' })).toBeInTheDocument()
    expect(screen.queryByRole('list')).not.toBeInTheDocument()
    expect(screen.queryByText(placeholder)).not.toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('announces an error and offers to reload the page', () => {
    renderPage({ status: 'error' })

    expect(screen.getByRole('heading', { level: 1, name: 'Messages' })).toBeInTheDocument()
    expect(screen.queryByText(placeholder)).not.toBeInTheDocument()
    const alert = within(screen.getByRole('alert'))
    expect(alert.getByRole('heading', { level: 2, name: 'Vos conversations sont indisponibles' })).toBeInTheDocument()
    const retry = alert.getByRole<HTMLButtonElement>('button', { name: 'Réessayer' })
    expect(retry).toHaveAttribute('type', 'submit')
    expect(retry.form).toHaveAttribute('action', '/')
  })
})
