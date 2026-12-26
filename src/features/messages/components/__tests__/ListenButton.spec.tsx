import { act, fireEvent, render, screen } from '@testing-library/react'
import { ListenButton } from '../ListenButton'

interface FakeSentence {
  text: string
  voice?: unknown
  onend?: () => void
}

const frenchVoice = { lang: 'fr-FR', localService: true }
const speech = {
  getVoices: jest.fn(),
  speak: jest.fn<void, [FakeSentence]>(),
  cancel: jest.fn(),
  addEventListener: jest.fn(),
  removeEventListener: jest.fn(),
}
const labels = { dateTime: '2021-07-07T06:04:09.000Z', dayLabel: '7 juillet 2021', timeLabel: '08:04' }
const messages = [
  { id: 1, isMine: true, body: 'Bonjour', ...labels },
  { id: 2, isMine: false, body: 'Bonsoir', ...labels },
]
const renderButton = () => render(<ListenButton messages={messages} participantName="Jeremie" />)
const listenButton = () => screen.getByRole('button', { name: 'Écouter la conversation' })
const stopButton = () => screen.getByRole('button', { name: 'Arrêter la lecture' })

beforeEach(() => {
  jest.clearAllMocks()
  speech.getVoices.mockReturnValue([frenchVoice])
  Object.assign(window, {
    speechSynthesis: speech,
    SpeechSynthesisUtterance: function (this: FakeSentence, text: string) {
      this.text = text
    },
  })
})

afterEach(() => {
  Reflect.deleteProperty(window, 'speechSynthesis')
})

describe('ListenButton', () => {
  it('reads who wrote each message, then offers to listen again', () => {
    renderButton()

    fireEvent.click(listenButton())

    const sentences = speech.speak.mock.calls.map(([sentence]) => sentence)
    expect(sentences.map(({ text }) => text)).toEqual(['Vous\u00a0: Bonjour', 'Jeremie\u00a0: Bonsoir'])
    expect(sentences.every(({ voice }) => voice === frenchVoice)).toBe(true)
    act(() => sentences[1].onend?.())
    expect(listenButton()).toBeInTheDocument()
  })

  it('stops, and ignores the late end of the reading it stopped', () => {
    renderButton()
    fireEvent.click(listenButton())
    speech.cancel.mockClear()

    fireEvent.click(stopButton())
    expect(speech.cancel).toHaveBeenCalledTimes(1)
    fireEvent.click(listenButton())
    act(() => speech.speak.mock.calls[1][0].onend?.())

    expect(stopButton()).toBeInTheDocument()
  })

  it('stops when the user leaves the site', () => {
    renderButton()
    fireEvent.click(listenButton())
    speech.cancel.mockClear()

    act(() => void window.dispatchEvent(new Event('pagehide')))

    expect(speech.cancel).toHaveBeenCalledTimes(1)
    expect(listenButton()).toBeInTheDocument()
  })

  it.each([['fr'], ['fr-CA'], ['fr_FR']])('accepts a voice whose language is written %s', (lang) => {
    speech.getVoices.mockReturnValue([{ lang, localService: true }])
    renderButton()

    expect(listenButton()).toBeInTheDocument()
  })

  it('stops when the user leaves the conversation', () => {
    const { unmount } = renderButton()
    fireEvent.click(listenButton())
    speech.cancel.mockClear()

    unmount()

    expect(speech.cancel).toHaveBeenCalledTimes(1)
  })

  it.each([
    ['there is no French voice', [{ lang: 'en-US', localService: true }]],
    ['the French voice would send the messages to a server', [{ lang: 'fr-FR', localService: false }]],
  ])('is not offered when %s', (_case, voices) => {
    speech.getVoices.mockReturnValue(voices)
    renderButton()

    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('appears when the voices arrive after the page', () => {
    speech.getVoices.mockReturnValue([])
    renderButton()
    expect(screen.queryByRole('button')).not.toBeInTheDocument()

    speech.getVoices.mockReturnValue([frenchVoice])
    act(() => speech.addEventListener.mock.calls[0][1]())

    expect(listenButton()).toBeInTheDocument()
  })

  it('is not offered by a browser that cannot read aloud', () => {
    Reflect.deleteProperty(window, 'speechSynthesis')
    renderButton()

    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })
})
