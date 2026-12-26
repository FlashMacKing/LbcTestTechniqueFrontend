import { act, createEvent, fireEvent, render, screen, within } from '@testing-library/react'
import type { WriteFailure } from '@/shared/writeFailure'
import { MessageForm } from '../MessageForm'

const onSend = jest.fn<Promise<WriteFailure | null>, [string]>()

const field = () => screen.getByRole<HTMLTextAreaElement>('textbox', { name: 'Votre message à Jeremie' })
const button = () => screen.getByRole('button', { name: /^(Envoyer|Envoi…|Réessayer l’envoi)$/ })
const help = 'Entrée pour envoyer, Maj + Entrée pour aller à la ligne.'
const expectErrorOnField = () =>
  expect(field()).toHaveAccessibleDescription(`${screen.getByRole('alert').textContent?.replace(/ +/g, ' ').trim()} ${help}`)
const type = (value: string) => fireEvent.change(field(), { target: { value } })
const submit = () => act(async () => void fireEvent.click(button()))

// Leaves the request pending until the test answers it
const pendingSend = () => {
  let answer: (failure: WriteFailure | null) => void = () => {}
  onSend.mockReturnValue(
    new Promise((resolve) => {
      answer = resolve
    }),
  )

  return (failure: WriteFailure | null) => act(async () => answer(failure))
}

beforeEach(() => {
  onSend.mockReset()
  onSend.mockResolvedValue(null)
})

describe('MessageForm', () => {
  it('sends the trimmed text, then empties and focuses the field and announces the success', async () => {
    render(<MessageForm participantName="Jeremie" onSend={onSend} />)
    type('  Bonjour\nJeremie  ')

    await submit()

    expect(onSend.mock.calls).toEqual([['Bonjour\nJeremie']])
    expect(field()).toHaveValue('')
    expect(field()).toHaveFocus()
    expect(screen.getByRole('status')).toHaveTextContent('Message envoyé.')
    expect(screen.getByRole('alert')).toBeEmptyDOMElement()
  })

  it('sends once and keeps the text visible while the answer is awaited', async () => {
    const answer = pendingSend()
    render(<MessageForm participantName="Jeremie" onSend={onSend} />)
    type('Bonjour')
    button().focus()

    // In the same batch: React has not rendered the "sending" state yet at the second click
    act(() => {
      button().click()
      button().click()
    })
    fireEvent.keyDown(field(), { key: 'Enter' })
    fireEvent.click(button())

    expect(onSend).toHaveBeenCalledTimes(1)
    expect(field()).toHaveValue('Bonjour')
    expect(field()).toHaveAttribute('readonly')
    expect(button()).toHaveTextContent('Envoi…')
    expect(button()).toHaveAttribute('aria-disabled', 'true')
    expect(button()).toHaveFocus()

    await answer(null)
    expect(button()).toHaveTextContent('Envoyer')
    expect(field()).not.toHaveAttribute('readonly')
    type('Encore')
    await submit()
    expect(onSend).toHaveBeenCalledTimes(2)
  })

  describe('the Enter key', () => {
    const pressEnter = (init: object) => {
      const event = createEvent.keyDown(field(), { key: 'Enter', ...init })
      fireEvent(field(), event)

      return event.defaultPrevented
    }

    it('sends the message without adding a line', async () => {
      render(<MessageForm participantName="Jeremie" onSend={onSend} />)
      type('Bonjour')
      let isPrevented = false

      await act(async () => {
        isPrevented = pressEnter({})
      })

      expect(onSend).toHaveBeenCalledTimes(1)
      expect(isPrevented).toBe(true)
    })

    it.each([
      ['adds a line with Shift', { shiftKey: true }, false],
      ['confirms a word being composed', { isComposing: true }, false],
      ['confirms a word being composed in Safari', { keyCode: 229 }, false],
      ['does nothing when it stays down', { repeat: true }, true],
    ])('%s', (_case, init, expectedPrevented) => {
      render(<MessageForm participantName="Jeremie" onSend={onSend} />)
      type('Bonjour')

      expect(pressEnter(init)).toBe(expectedPrevented)
      expect(onSend).not.toHaveBeenCalled()
    })
  })

  it.each([
    ['an empty', '  \n', /^Écrivez un message avant de l’envoyer\.$/],
    ['a too long', 'a'.repeat(2001), /^Votre message est trop long\s: 2000 caractères maximum\.$/],
  ])('explains why %s message is not sent', async (_case, text, expected) => {
    render(<MessageForm participantName="Jeremie" onSend={onSend} />)
    type(text)

    await submit()

    expect(onSend).not.toHaveBeenCalled()
    expect(screen.getByRole('alert')).toHaveTextContent(expected)
    expectErrorOnField()
    expect(field()).toBeInvalid()
    expect(field()).toHaveFocus()
    expect(field()).toHaveValue(text)
  })

  it.each<[WriteFailure, RegExp]>([
    ['unavailable', /^Message non envoyé à cause d’un problème technique\. Votre texte est gardé ci-dessous/],
    ['uncertain', /^Votre message a peut-être été envoyé\. Vérifiez la conversation avant de le renvoyer\./],
    ['not-found', /^Cette conversation n’est plus disponible\.$/],
    ['invalid', /^Ce message ne peut pas être envoyé\.$/],
  ])('keeps the text and explains the failure "%s"', async (failure, expected) => {
    onSend.mockResolvedValue(failure)
    render(<MessageForm participantName="Jeremie" onSend={onSend} />)
    type(' Mon texte ')

    await submit()

    expect(screen.getByRole('alert')).toHaveTextContent(expected)
    expectErrorOnField()
    expect(field()).toHaveValue(' Mon texte ')
    expect(screen.getByRole('status')).toBeEmptyDOMElement()
  })

  it('never calls an uncertain message unsent, and lets the user check without losing the text', async () => {
    onSend.mockResolvedValue('uncertain')
    render(<MessageForm participantName="Jeremie" onSend={onSend} />)
    type('Bonjour')

    await submit()

    const alert = screen.getByRole('alert')
    expect(alert).not.toHaveTextContent(/non envoyé/i)
    expect(within(alert).getByRole('link', { name: 'Vérifier dans un nouvel onglet' })).toHaveAttribute('target', '_blank')
  })

  it('offers to try again only when the message was certainly not sent', async () => {
    onSend.mockResolvedValueOnce('unavailable').mockResolvedValueOnce('uncertain')
    render(<MessageForm participantName="Jeremie" onSend={onSend} />)
    type('Bonjour')

    await submit()
    expect(button()).toHaveTextContent('Réessayer l’envoi')
    await submit()
    expect(button()).toHaveTextContent('Envoyer')
  })

  describe('the quick replies', () => {
    const replies = () => screen.queryByRole('group', { name: 'Réponses rapides, à relire avant l’envoi' })
    const pick = (text: string) => fireEvent.click(screen.getByText(text))

    it('fill the field for review, without sending', () => {
      render(<MessageForm participantName="Jeremie" onSend={onSend} />)

      pick('Oui, toujours disponible')

      expect(field()).toHaveValue('Oui, toujours disponible.')
      expect(field()).toHaveFocus()
      expect(onSend).not.toHaveBeenCalled()
    })

    it('keep the text already typed, and are not added twice in a row', () => {
      render(<MessageForm participantName="Jeremie" onSend={onSend} />)
      type('Bonjour !\n')

      pick('Oui, toujours disponible')
      pick('Oui, toujours disponible')

      expect(field()).toHaveValue('Bonjour ! Oui, toujours disponible.')
    })

    it('help someone who tried to send an empty message', async () => {
      render(<MessageForm participantName="Jeremie" onSend={onSend} />)
      await submit()
      expect(screen.getByRole('alert')).toHaveTextContent('Écrivez un message')

      pick('Oui, toujours disponible')

      expect(screen.getByRole('alert')).toBeEmptyDOMElement()
      expect(field()).toBeValid()
    })

    it('make room for a failure', async () => {
      onSend.mockResolvedValue('unavailable')
      render(<MessageForm participantName="Jeremie" onSend={onSend} />)
      expect(replies()).toBeInTheDocument()
      type('Bonjour')

      await submit()

      expect(replies()).not.toBeInTheDocument()
    })
  })

  it('removes the error once the message is sent', async () => {
    onSend.mockResolvedValueOnce('unavailable')
    render(<MessageForm participantName="Jeremie" onSend={onSend} />)
    type('Bonjour')
    await submit()

    await submit()

    expect(screen.getByRole('alert')).toBeEmptyDOMElement()
    expect(field()).toHaveAccessibleDescription(help)
    expect(field()).toHaveValue('')
  })
})
