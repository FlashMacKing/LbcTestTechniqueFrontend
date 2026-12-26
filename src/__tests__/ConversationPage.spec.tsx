import { render, screen, within } from '@testing-library/react'
import type { ComponentProps, ReactNode } from 'react'
import ConversationPage from '../pages/conversations/[id]'

// next/head needs the Next.js runtime; React puts the title in the document by itself
jest.mock('next/head', () => ({ __esModule: true, default: ({ children }: { children: ReactNode }) => children }))

type SuccessProps = Extract<ComponentProps<typeof ConversationPage>, { status: 'success' }>

const mine = {
  id: 1,
  isMine: true,
  body: 'Bonjour Jeremie',
  dateTime: '2021-07-07T06:04:09.000Z',
  dateLabel: '7 juillet 2021 à 08:04',
}
const theirs = {
  id: 3,
  isMine: false,
  body: 'Bonjour à vous',
  dateTime: '2021-07-07T09:04:27.000Z',
  dateLabel: '7 juillet 2021 à 11:04',
}

const hiddenNotice = 'Certains messages n’ont pas pu être affichés.'

const renderConversation = (overrides: Partial<SuccessProps> = {}) =>
  render(
    <ConversationPage
      status="success"
      participantName="Jeremie"
      messages={[mine, theirs]}
      hasHiddenMessages={false}
      {...overrides}
    />,
  )

const expectBackLink = () =>
  expect(screen.getByRole('link', { name: 'Retour à mes conversations' })).toHaveAttribute('href', '/')

describe('ConversationPage', () => {
  it('shows who wrote each message, its text and its date, in the order received', () => {
    renderConversation()

    expect(screen.getByRole('heading', { level: 1, name: 'Jeremie' })).toBeInTheDocument()
    expectBackLink()
    const items = within(screen.getByRole('region', { name: 'Messages' })).getAllByRole('listitem')
    expect(items).toHaveLength(2)
    expect(within(items[0]).getByText('Vous')).toBeInTheDocument()
    expect(within(items[0]).getByText('Bonjour Jeremie')).toBeInTheDocument()
    expect(within(items[0]).getByText('7 juillet 2021 à 08:04')).toHaveAttribute('dateTime', mine.dateTime)
    expect(within(items[1]).getByText('Jeremie')).toBeInTheDocument()
    expect(within(items[1]).getByText('Bonjour à vous')).toBeInTheDocument()
    expect(within(items[1]).getByText('7 juillet 2021 à 11:04')).toHaveAttribute('dateTime', theirs.dateTime)
    expect(screen.queryByText(hiddenNotice)).not.toBeInTheDocument()
  })

  it('names the page after the person, or generically when nothing could be loaded', () => {
    const { unmount } = renderConversation()
    expect(document.title).toBe('Conversation avec Jeremie - leboncoin')
    unmount()

    render(<ConversationPage status="error" />)
    expect(document.title).toBe('Conversation - leboncoin')
  })

  it('gives the date of the last message', () => {
    renderConversation()

    expect(screen.getByText(/^Dernier message le/)).toHaveTextContent('Dernier message le 7 juillet 2021 à 11:04')
  })

  it('lets the keyboard reach the messages to scroll them', () => {
    renderConversation()

    expect(screen.getByRole('region', { name: 'Messages' })).toHaveAttribute('tabIndex', '0')
  })

  it('shows markup as text and keeps the line breaks', () => {
    const body = '<img src=x onerror=alert(1)>\nDeuxième ligne'
    const { container } = renderConversation({ messages: [{ ...theirs, body }] })

    expect(container.querySelector('img')).toBeNull()
    expect(within(screen.getByRole('listitem')).getByText(/onerror/).textContent).toBe(body)
  })

  it('says when some messages are hidden', () => {
    renderConversation({ hasHiddenMessages: true })

    expect(screen.getByText(hiddenNotice)).toBeInTheDocument()
  })

  it('explains that there is no message yet', () => {
    renderConversation({ messages: [] })

    expect(screen.getByRole('heading', { level: 1, name: 'Jeremie' })).toBeInTheDocument()
    expectBackLink()
    expect(screen.getByRole('heading', { level: 2, name: 'Aucun message' })).toBeInTheDocument()
    expect(screen.getByText('Vos échanges avec Jeremie apparaîtront ici.')).toBeInTheDocument()
    expect(screen.queryByRole('list')).not.toBeInTheDocument()
    expect(screen.queryByText(/Dernier message/)).not.toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('announces an error and offers to reload the conversation', () => {
    render(<ConversationPage status="error" />)

    expect(screen.getByRole('heading', { level: 1, name: 'Conversation' })).toBeInTheDocument()
    expectBackLink()
    const alert = within(screen.getByRole('alert'))
    expect(alert.getByRole('heading', { level: 2, name: 'Cette conversation est indisponible' })).toBeInTheDocument()
    const retry = alert.getByRole<HTMLButtonElement>('button', { name: 'Réessayer' })
    expect(retry).toHaveAttribute('type', 'submit')
    // Without an action, the form reloads the current address
    expect(retry.form).not.toHaveAttribute('action')
    expect(retry.form).toHaveAttribute('method', 'get')
  })
})
