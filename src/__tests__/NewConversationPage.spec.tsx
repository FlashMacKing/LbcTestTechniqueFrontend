import { act, fireEvent, render, screen, within } from '@testing-library/react'
import type { ComponentProps, ReactNode } from 'react'
import { openConversation } from '@/features/conversations/data/openConversation'
import NewConversationPage from '../pages/conversations/new'

const mockPush = jest.fn()

// next/head needs the Next.js runtime; React puts the title in the document by itself
jest.mock('next/head', () => ({ __esModule: true, default: ({ children }: { children: ReactNode }) => children }))
jest.mock('next/router', () => ({ useRouter: () => ({ push: mockPush }) }))
jest.mock('../features/conversations/data/openConversation')

const context = {
  conversations: [
    { id: 1, participantName: 'Jeremie', dateTime: '2021-07-07T06:04:09.000Z', dateLabel: '7 juillet 2021' },
  ],
  hasHiddenConversations: false,
}
const users = [{ id: 5, nickname: 'Camille' }]

const renderPage = (props: ComponentProps<typeof NewConversationPage>) =>
  render(NewConversationPage.getLayout(<NewConversationPage {...props} />, props))
const getList = () => within(screen.getByRole('region', { name: 'Mes conversations' }))
const selectCamille = () => act(async () => void fireEvent.click(screen.getByRole('button', { name: 'Camille' })))

const expectOnlyMainHeading = () => {
  expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
  expect(screen.getByRole('heading', { level: 1, name: 'Nouvelle conversation' })).toBeInTheDocument()
}

const expectRetry = (title: string) => {
  const alert = within(screen.getByRole('alert'))
  expect(alert.getByRole('heading', { level: 2, name: title })).toBeInTheDocument()
  const retry = alert.getByRole<HTMLButtonElement>('button', { name: 'Réessayer' })
  expect(retry).toHaveAttribute('type', 'submit')
  expect(retry.form).not.toHaveAttribute('action')
}

beforeEach(() => {
  mockPush.mockReset()
  jest.mocked(openConversation).mockReset()
})

describe('NewConversationPage', () => {
  it('shows the people next to the list, where no conversation is open', () => {
    renderPage({ status: 'success', ...context, users })

    expect(document.title).toBe('Nouvelle conversation - leboncoin')
    expectOnlyMainHeading()
    expect(screen.getByRole('link', { name: 'Retour à mes conversations' })).toHaveAttribute('href', '/')
    expect(screen.getByText('Choisissez la personne à qui écrire.')).toBeInTheDocument()
    expect(getList().getByRole('link', { name: /^Jeremie/ })).not.toHaveAttribute('aria-current')
  })

  it('offers a shortcut over the list to its title', () => {
    renderPage({ status: 'success', ...context, users })

    const shortcut = getList().getByRole<HTMLAnchorElement>('link', { name: 'Aller à la conversation' })
    document.querySelector<HTMLElement>(shortcut.hash)?.focus()
    expect(screen.getByRole('heading', { level: 1 })).toHaveFocus()
  })

  it('opens the conversation with the chosen person', async () => {
    jest.mocked(openConversation).mockResolvedValue({ ok: true, conversationId: 9 })
    renderPage({ status: 'success', ...context, users })

    await selectCamille()

    expect(openConversation).toHaveBeenCalledWith(5)
    expect(mockPush.mock.calls).toEqual([['/conversations/9']])
  })

  it('does not leave the screen opened before the answer', async () => {
    let answer: (result: { ok: true; conversationId: number }) => void = () => {}
    jest.mocked(openConversation).mockReturnValue(new Promise((resolve) => (answer = resolve)))
    const { unmount } = renderPage({ status: 'success', ...context, users })
    await selectCamille()

    unmount()
    await act(async () => answer({ ok: true, conversationId: 9 }))

    expect(mockPush).not.toHaveBeenCalled()
  })

  it('stays on the page and explains a failure', async () => {
    jest.mocked(openConversation).mockResolvedValue({ ok: false, failure: 'unavailable' })
    renderPage({ status: 'success', ...context, users })

    await selectCamille()

    expect(mockPush).not.toHaveBeenCalled()
    expect(screen.getByRole('alert')).toHaveTextContent('La conversation n’a pas pu être ouverte.')
  })

  it('works without any conversation yet', () => {
    renderPage({ status: 'success', conversations: [], hasHiddenConversations: false, users })

    expect(getList().getByText('Aucune conversation')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Camille' })).toBeInTheDocument()
  })

  it('explains that there is nobody to write to', () => {
    renderPage({ status: 'success', ...context, users: [] })

    expect(screen.getByRole('heading', { level: 2, name: 'Aucun utilisateur disponible' })).toBeInTheDocument()
  })

  it('keeps the list when only the users are unavailable', () => {
    renderPage({ status: 'users-error', ...context })

    expectOnlyMainHeading()
    expect(getList().getAllByRole('listitem')).toHaveLength(1)
    expectRetry('Les utilisateurs sont indisponibles')
  })

  it('announces that nothing could be loaded', () => {
    renderPage({ status: 'error' })

    expectOnlyMainHeading()
    expect(screen.queryByRole('list')).not.toBeInTheDocument()
    expectRetry('Vos conversations sont indisponibles')
  })
})
