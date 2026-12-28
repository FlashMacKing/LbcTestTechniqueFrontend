import { act, fireEvent, render, screen, within } from '@testing-library/react'
import type { ComponentProps, ReactNode } from 'react'
import { sendMessage } from '@/features/messages/data/sendMessage'
import ConversationPage from '../pages/conversations/[id]'

// next/head needs the Next.js runtime; React puts the title in the document by itself
jest.mock('next/head', () => ({ __esModule: true, default: ({ children }: { children: ReactNode }) => children }))

jest.mock('../features/messages/data/sendMessage')

type PageProps = ComponentProps<typeof ConversationPage>
type SuccessProps = Extract<PageProps, { status: 'success' }>

const mine = {
  id: 1,
  isMine: true,
  body: 'Bonjour Jeremie',
  dateTime: '2021-07-07T06:04:09.000Z',
  dayLabel: '7 juillet 2021',
  timeLabel: '08:04',
}
const theirs = {
  id: 3,
  isMine: false,
  body: 'Bonjour à vous',
  dateTime: '2021-07-07T09:04:27.000Z',
  dayLabel: '7 juillet 2021',
  timeLabel: '11:04',
}

const context = {
  conversationId: 1,
  participantName: 'Jeremie',
  conversations: [
    { id: 3, participantName: 'Elodie', dateTime: '2021-07-07T09:04:27.000Z', dateLabel: '7 juillet 2021' },
    { id: 1, participantName: 'Jeremie', dateTime: '2021-07-07T06:04:09.000Z', dateLabel: '7 juillet 2021' },
  ],
  hasHiddenConversations: false,
}

const hiddenNotice = 'Certains messages n’ont pas pu être affichés.'
const hiddenConversationsNotice = 'Certaines conversations n’ont pas pu être affichées.'

const createPage = (props: PageProps) => ConversationPage.getLayout(<ConversationPage {...props} />, props)
const renderPage = (props: PageProps) => render(createPage(props))

const user = { id: 1, nickname: 'Thibaut' }
const success: SuccessProps = { status: 'success', user, ...context, messages: [mine, theirs], hasHiddenMessages: false }
const renderConversation = (overrides: Partial<SuccessProps> = {}) => renderPage({ ...success, ...overrides })

const getList = () => within(screen.getByRole('navigation', { name: 'Conversations' }))
const getMessages = () => within(screen.getByRole('region', { name: 'Messages' }))

const getField = () => screen.getByRole('textbox', { name: /^Votre message à/ })

const expectOnlyMainHeading = (name: string) => {
  expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
  expect(screen.getByRole('heading', { level: 1, name })).toBeInTheDocument()
}

const expectBackLink = () =>
  expect(screen.getByRole('link', { name: 'Retour à mes conversations' })).toHaveAttribute('href', '/')

const expectRetry = () => {
  const alert = within(screen.getByRole('alert'))
  expect(alert.getByRole('heading', { level: 2, name: 'Cette conversation est indisponible' })).toBeInTheDocument()
  const retry = alert.getByRole<HTMLButtonElement>('button', { name: 'Réessayer' })
  expect(retry).toHaveAttribute('type', 'submit')
  // Without an action, the form reloads the current address
  expect(retry.form).not.toHaveAttribute('action')
  expect(retry.form).toHaveAttribute('method', 'get')
}

describe('ConversationPage', () => {
  it('shows who wrote each message, its text and its date, in the order received', () => {
    renderConversation()

    expectOnlyMainHeading('Jeremie')
    expectBackLink()
    const items = getMessages().getAllByRole('listitem')
    expect(items).toHaveLength(2)
    expect(within(items[0]).getByText('Vous')).toBeInTheDocument()
    expect(within(items[0]).getByText('Bonjour Jeremie')).toBeInTheDocument()
    expect(within(items[0]).getByText('08:04')).toHaveAttribute('dateTime', mine.dateTime)
    expect(within(items[1]).getByText('Jeremie')).toBeInTheDocument()
    expect(within(items[1]).getByText('Bonjour à vous')).toBeInTheDocument()
    expect(within(items[1]).getByText('11:04')).toHaveAttribute('dateTime', theirs.dateTime)
    expect(screen.queryByText(hiddenNotice)).not.toBeInTheDocument()
  })

  it('names the page after the person, or generically when nothing could be loaded', () => {
    const { unmount } = renderConversation()
    expect(document.title).toBe('Conversation avec Jeremie - leboncoin')
    unmount()

    const messagesError = renderPage({ status: 'messages-error', ...context })
    expect(document.title).toBe('Conversation avec Jeremie - leboncoin')
    messagesError.unmount()

    renderPage({ status: 'error' })
    expect(document.title).toBe('Conversation - leboncoin')
  })

  it('gives the date of the last message', () => {
    renderConversation()

    expect(screen.getByText(/^Dernier message/).parentElement).toHaveTextContent('Dernier message : 7 juillet 2021 à 11:04')
  })

  it('lets the keyboard reach the messages to scroll them', () => {
    renderConversation()

    expect(screen.getByRole('region', { name: 'Messages' })).toHaveAttribute('tabIndex', '0')
  })

  it('shows markup as text and keeps the line breaks', () => {
    const body = '<img src=x onerror=alert(1)>\nDeuxième ligne'
    const { container } = renderConversation({ messages: [{ ...theirs, body }] })

    expect(container.querySelector('img')).toBeNull()
    expect(getMessages().getByText(/onerror/).textContent).toBe(body)
  })

  it('marks only the open conversation in the list', () => {
    renderConversation()

    const current = getList()
      .getAllByRole('listitem')
      .map((item) => within(item).getAllByRole('link')[0].getAttribute('aria-current'))
    expect(current).toEqual([null, 'page'])
  })

  it('offers a shortcut from the open conversation to its title', () => {
    renderConversation()

    const shortcut = getList().getByRole<HTMLAnchorElement>('link', { name: 'Aller à la conversation' })
    const title = document.querySelector<HTMLElement>(shortcut.hash)
    title?.focus()
    expect(screen.getByRole('heading', { level: 1, name: 'Jeremie' })).toHaveFocus()
  })

  it('says when some conversations are hidden', () => {
    renderConversation({ hasHiddenConversations: true })

    expect(getList().getByText(hiddenConversationsNotice)).toBeInTheDocument()
  })

  it('says when some messages are hidden', () => {
    renderConversation({ hasHiddenMessages: true })

    expect(screen.getByText(hiddenNotice)).toBeInTheDocument()
  })

  it('explains that there is no message yet', () => {
    renderConversation({ messages: [] })

    expectOnlyMainHeading('Jeremie')
    expectBackLink()
    expect(screen.getByRole('heading', { level: 2, name: 'Aucun message' })).toBeInTheDocument()
    expect(screen.getByText('Écrivez votre premier message à Jeremie.')).toBeInTheDocument()
    expect(screen.queryByRole('region', { name: 'Messages' })).not.toBeInTheDocument()
    expect(screen.queryByText(/Dernier message/)).not.toBeInTheDocument()
    expect(getField()).toBeInTheDocument()
  })

  it('keeps the list when only the messages are unavailable', () => {
    renderPage({ status: 'messages-error', ...context })

    expectOnlyMainHeading('Jeremie')
    expect(getList().getAllByRole('listitem')).toHaveLength(2)
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
    expectRetry()
  })

  it('announces that nothing could be loaded', () => {
    renderPage({ status: 'error' })

    expectOnlyMainHeading('Conversation')
    expectBackLink()
    expect(screen.queryByRole('list')).not.toBeInTheDocument()
    expectRetry()
  })

  describe('sending a message', () => {
    const sent = {
      id: 12,
      isMine: true,
      body: 'Toujours disponible ?',
      dateTime: '2021-07-08T09:04:27.000Z',
      dayLabel: '8 juillet 2021',
      timeLabel: '11:04',
    }
    const send = async () => {
      fireEvent.change(getField(), { target: { value: sent.body } })
      await act(async () => void fireEvent.click(screen.getByRole('button', { name: 'Envoyer' })))
    }
    const expectBodies = (...bodies: string[]) => {
      const items = getMessages().getAllByRole('listitem')
      expect(items).toHaveLength(bodies.length)
      bodies.forEach((body, index) => expect(within(items[index]).getByText(body)).toBeInTheDocument())
    }
    const getRowTexts = () =>
      getList()
        .getAllByRole('listitem')
        .map((item) => within(item).getAllByRole('link')[0].textContent)

    beforeEach(() => {
      jest.mocked(sendMessage).mockReset().mockResolvedValue({ ok: true, message: sent })
    })

    it('adds it once at the end and updates the date of the last message', async () => {
      const { rerender } = renderConversation()

      await send()

      expect(sendMessage).toHaveBeenCalledWith(1, 1, sent.body)
      expectBodies(mine.body, theirs.body, sent.body)
      expect(screen.getByText(/^Dernier message/).parentElement).toHaveTextContent('Dernier message : aujourd’hui à 11:04')

      rerender(createPage({ ...success, messages: [mine, theirs, sent] }))
      expectBodies(mine.body, theirs.body, sent.body)
    })

    it('moves the conversation to the top of the list, with the new date', async () => {
      renderConversation()
      expect(getRowTexts()).toEqual([expect.stringContaining('Elodie'), expect.stringContaining('Jeremie')])

      await send()

      expect(getRowTexts()).toEqual([
        expect.stringMatching(/Jeremie8 juillet 2021$/),
        expect.stringMatching(/Elodie7 juillet 2021$/),
      ])
      expect(getField()).toHaveFocus()
    })

    it('replaces the empty state and keeps the focus in the field', async () => {
      renderConversation({ messages: [] })

      await send()

      expectBodies(sent.body)
      expect(screen.queryByText('Aucun message')).not.toBeInTheDocument()
      expect(getField()).toHaveFocus()
      expect(screen.getByText('Message envoyé.')).toBeInTheDocument()
    })

    it('adds nothing and keeps the text after a failure', async () => {
      jest.mocked(sendMessage).mockResolvedValue({ ok: false, failure: 'unavailable' })
      renderConversation()

      await send()

      expectBodies(mine.body, theirs.body)
      expect(getRowTexts()[0]).toContain('Elodie')
      expect(getField()).toHaveValue(sent.body)
      expect(screen.getByRole('alert')).toHaveTextContent(/^Message non envoyé/)
    })

    it('does not carry a text or a sent message to another conversation', async () => {
      const { rerender } = renderConversation()
      await send()
      fireEvent.change(getField(), { target: { value: 'Brouillon' } })

      rerender(createPage({ ...success, conversationId: 3, participantName: 'Elodie', messages: [theirs] }))

      expectBodies(theirs.body)
      expect(getField()).toHaveValue('')
      // The list is the same one: it still knows about the message
      expect(getRowTexts()[0]).toMatch(/Jeremie8 juillet 2021$/)
    })
  })
})
