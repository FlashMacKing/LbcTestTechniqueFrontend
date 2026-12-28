import { act, fireEvent, render, screen, within } from '@testing-library/react'
import type { AppProps } from 'next/app'
import Router from 'next/router'
import { sendMessage } from '@/features/messages/data/sendMessage'
import HomePage from '../pages'
import App from '../pages/_app'
import ConversationPage from '../pages/conversations/[id]'
import NewConversationPage from '../pages/conversations/new'

jest.mock('next/router', () => {
  const { default: Router } = jest.requireActual('next/router')

  return { __esModule: true, default: Router, useRouter: () => ({ push: jest.fn() }) }
})

jest.mock('../features/messages/data/sendMessage')

const list = {
  conversations: [
    { id: 3, participantName: 'Elodie', dateTime: '2021-07-07T09:04:27.000Z', dateLabel: '7 juillet 2021' },
    { id: 1, participantName: 'Jeremie', dateTime: '2021-07-07T06:04:09.000Z', dateLabel: '7 juillet 2021' },
  ],
  hasHiddenConversations: false,
}

const user = { id: 1, nickname: 'Thibaut' }

const conversation = (conversationId: number, participantName: string) => ({
  Component: ConversationPage,
  pageProps: {
    status: 'success',
    user,
    ...list,
    conversationId,
    participantName,
    messages: [
      { id: 1, isMine: false, body: 'Bonjour', dateTime: '2021-07-07T06:04:09.000Z', dayLabel: '7 juillet 2021', timeLabel: '08:04' },
    ],
    hasHiddenMessages: false,
  },
})

const toAppProps = (props: { Component: unknown; pageProps: unknown }, router = {}) =>
  ({ router: { pathname: '/', asPath: '/', locale: 'fr', ...router }, ...props }) as unknown as AppProps

describe('App', () => {
  it('shows the logo, linked to the home page, above the page', () => {
    const props = toAppProps({ Component: () => <main>Contenu</main>, pageProps: {} })

    render(<App {...props} />)

    const header = within(screen.getByRole('banner'))
    expect(header.getByRole('link', { name: 'leboncoin, accueil' })).toHaveAttribute('href', '/')
    expect(screen.getByRole('main')).toHaveTextContent('Contenu')
  })

  it('shows everything in the language of the address', () => {
    render(<App {...toAppProps(conversation(3, 'Elodie'), { locale: 'en' })} />)

    expect(screen.getByRole('link', { name: 'leboncoin, home' })).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Your message to Elodie' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Send' })).toBeInTheDocument()
    expect(screen.queryByText(/[éèêà’]/)).not.toBeInTheDocument()
  })

  it.each([
    ['/conversations/[id]', '/conversations/3#conversation-title', '/conversations/3'],
    ['/404', '/unknown', '/'],
    ['/_error', '/conversations/3', '/'],
  ])('offers the other language of %s', (pathname, asPath, href) => {
    render(<App {...toAppProps({ Component: () => null, pageProps: {} }, { pathname, asPath })} />)

    expect(screen.getByRole('link', { name: 'English' })).toHaveAttribute('href', href)
  })

  it('leaves the whole screen of a phone to an open conversation', () => {
    const { rerender } = render(<App {...toAppProps(conversation(3, 'Elodie'))} />)
    expect(screen.getByRole('banner')).toHaveClass('max-md:invisible')

    rerender(<App {...toAppProps({ Component: HomePage, pageProps: { status: 'success', user, ...list } })} />)
    expect(screen.getByRole('banner')).not.toHaveClass('max-md:invisible')
  })

  it('says whose conversations are displayed, and offers to change', () => {
    render(<App {...toAppProps(conversation(3, 'Elodie'))} />)

    const link = within(screen.getByRole('banner')).getByRole('link', { name: 'Thibaut (changer de personne)' })
    expect(link).toHaveAttribute('href', '/welcome')
  })

  it('leaves nothing of one person on the screen of another', () => {
    const open = conversation(3, 'Elodie')
    const { rerender } = render(<App {...toAppProps(open)} />)
    const getField = () => screen.getByRole<HTMLTextAreaElement>('textbox', { name: /^Votre message/ })
    fireEvent.change(getField(), { target: { value: 'Brouillon de Thibaut' } })

    // The same person: the text stays
    rerender(<App {...toAppProps({ ...open, pageProps: { ...open.pageProps } })} />)
    expect(getField()).toHaveValue('Brouillon de Thibaut')

    rerender(<App {...toAppProps({ ...open, pageProps: { ...open.pageProps, user: { id: 2, nickname: 'Jeremie' } } })} />)
    expect(getField()).toHaveValue('')
    expect(screen.getByRole('link', { name: 'Jeremie (changer de personne)' })).toBeInTheDocument()
  })

  it('announces a slow navigation on every page', () => {
    jest.useFakeTimers()
    const props = toAppProps({ Component: () => <main>Contenu</main>, pageProps: {} })
    render(<App {...props} />)

    act(() => {
      Router.events.emit('routeChangeStart')
      jest.runAllTimers()
    })

    expect(screen.getByText('Chargement en cours…')).toHaveAttribute('role', 'status')
    jest.useRealTimers()
  })

  it('keeps the list and its focus from one screen to another, but not the messages', () => {
    const getRow = () => screen.getByRole('link', { name: /^Elodie/ })
    const getMessages = () => screen.getByRole('region', { name: 'Messages' })

    const { rerender } = render(
      <App {...toAppProps({ Component: HomePage, pageProps: { status: 'success', user, ...list } })} />,
    )
    const row = getRow()
    row.focus()

    rerender(<App {...toAppProps(conversation(3, 'Elodie'))} />)
    expect(getRow()).toBe(row)
    expect(row).toHaveFocus()
    const elodieMessages = getMessages()

    rerender(<App {...toAppProps(conversation(1, 'Jeremie'))} />)
    expect(getRow()).toBe(row)
    expect(row).toHaveFocus()
    expect(getMessages()).not.toBe(elodieMessages)

    const users = [{ id: 5, nickname: 'Camille', hasConversation: false }]
    rerender(
      <App {...toAppProps({ Component: NewConversationPage, pageProps: { status: 'success', user, ...list, users } })} />,
    )
    expect(getRow()).toBe(row)
    expect(row).toHaveFocus()
    expect(screen.getByRole('button', { name: /^Camille/ })).toBeInTheDocument()
  })

  describe('when a message fails and the user leaves its conversation', () => {
    const getField = () => screen.getByRole<HTMLTextAreaElement>('textbox', { name: /^Votre message/ })
    const elodie = <App {...toAppProps(conversation(3, 'Elodie'))} />
    const jeremie = <App {...toAppProps(conversation(1, 'Jeremie'))} />
    type Result = Awaited<ReturnType<typeof sendMessage>>

    const sendToJeremie = async () => {
      let answer: (result: Result) => void = () => {}
      jest.mocked(sendMessage).mockReturnValue(new Promise((resolve) => (answer = resolve)))
      const { rerender } = render(jeremie)
      fireEvent.change(getField(), { target: { value: 'Toujours disponible ?' } })
      await act(async () => void fireEvent.click(screen.getByRole('button', { name: 'Envoyer' })))

      return { rerender, answer: (result: Result) => act(async () => answer(result)) }
    }

    it('says so on any page, then gives the text back in that conversation only', async () => {
      const { rerender, answer } = await sendToJeremie()
      rerender(<App {...toAppProps({ Component: ConversationPage, pageProps: { status: 'error' } })} />)
      await answer({ ok: false, failure: 'unavailable' })

      const notice = 'Votre message à Jeremie n’a pas été envoyé.'
      expect(screen.getByText(notice, { exact: false })).toBeInTheDocument()

      rerender(elodie)
      expect(screen.getByText(notice, { exact: false })).toBeInTheDocument()
      expect(getField()).toHaveValue('')
      expect(screen.getByRole('link', { name: 'Retrouver le message' })).toHaveAttribute('href', '/conversations/1')

      rerender(jeremie)
      expect(getField()).toHaveValue('Toujours disponible ?')
      expect(screen.getByText(/^Message non envoyé/)).toBeInTheDocument()
      expect(screen.queryByText(notice, { exact: false })).not.toBeInTheDocument()

      rerender(elodie)
      expect(getField()).toHaveValue('')
      expect(screen.getAllByText(notice, { exact: false })).toHaveLength(1)
    })

    it('keeps a text whose failure was already shown, unless the user erased it', async () => {
      const { rerender, answer } = await sendToJeremie()
      await answer({ ok: false, failure: 'unavailable' })
      rerender(elodie)
      expect(screen.getByRole('link', { name: 'Retrouver le message' })).toBeInTheDocument()

      rerender(jeremie)
      expect(getField()).toHaveValue('Toujours disponible ?')
      fireEvent.change(getField(), { target: { value: '' } })
      rerender(elodie)
      expect(screen.queryByRole('link', { name: 'Retrouver le message' })).not.toBeInTheDocument()
    })

    it('adds the text to a draft started since, and does not say "not sent" when it is uncertain', async () => {
      const { rerender, answer } = await sendToJeremie()
      rerender(elodie)
      rerender(jeremie)
      fireEvent.change(getField(), { target: { value: 'Autre question' } })

      await answer({ ok: false, failure: 'uncertain' })

      expect(getField()).toHaveValue('Toujours disponible ?\nAutre question')
      expect(screen.getByText(/a peut-être été envoyé/)).toBeInTheDocument()
    })

    it('stays quiet when it succeeds', async () => {
      const { rerender, answer } = await sendToJeremie()
      rerender(elodie)
      await answer({
        ok: true,
        message: { id: 9, isMine: true, body: 'Toujours disponible ?', dateTime: '2021-07-08T06:00:00.000Z' },
      })

      expect(screen.queryByRole('link', { name: 'Retrouver le message' })).not.toBeInTheDocument()
      expect(getField()).toHaveValue('')
    })
  })
})
