import { useEffect, useRef, useState } from 'react'
import { useTranslations } from '@/shared/i18n/LocaleContext'
import { Button } from '@/shared/ui/Button'
import { SpeakerIcon, StopIcon } from '@/shared/ui/icons'
import type { DisplayedMessage } from '../domain/displayedMessage'

interface ListenButtonProps {
  messages: DisplayedMessage[]
  participantName: string
}

// Android writes fr_FR. A voice of the device keeps private messages on it: some others send the text to a server
const findLocalFrenchVoice = (): SpeechSynthesisVoice | null =>
  window.speechSynthesis.getVoices().find(({ lang, localService }) => localService && /^fr([-_]|$)/i.test(lang)) ?? null

// The messages are in French, whatever the language of the app: so are the voice and this word
const SPOKEN_YOU = 'Vous'

// Reads the conversation aloud
export function ListenButton({ messages, participantName }: ListenButtonProps) {
  const { listen: t } = useTranslations()
  // The browser only tells the end of the reading through its last sentence
  const lastSentenceRef = useRef<SpeechSynthesisUtterance>(null)
  const [voice, setVoice] = useState<SpeechSynthesisVoice | null>(null)
  const [isReading, setIsReading] = useState(false)

  useEffect(() => {
    const { speechSynthesis } = window

    if (!speechSynthesis) {
      return
    }

    const updateVoice = () => setVoice(findLocalFrenchVoice())

    // React does not clean up when the user closes the page or goes to another site
    const stopReading = () => {
      speechSynthesis.cancel()
      setIsReading(false)
    }

    // Chrome loads the voices after the page
    updateVoice()
    speechSynthesis.addEventListener?.('voiceschanged', updateVoice)
    window.addEventListener('pagehide', stopReading)

    return () => {
      window.removeEventListener('pagehide', stopReading)
      speechSynthesis.removeEventListener?.('voiceschanged', updateVoice)
      speechSynthesis.cancel()
    }
  }, [])

  if (!voice) {
    return null
  }

  const stop = () => {
    lastSentenceRef.current = null
    window.speechSynthesis.cancel()
    setIsReading(false)
  }

  const start = () => {
    window.speechSynthesis.cancel()

    // One sentence per message: Chrome cuts the long ones
    const sentences = messages.map(({ isMine, body }) => {
      const sentence = new SpeechSynthesisUtterance(`${isMine ? SPOKEN_YOU : participantName}\u00a0: ${body}`)
      sentence.lang = voice.lang
      sentence.voice = voice

      return sentence
    })
    const lastSentence = sentences[sentences.length - 1]
    const handleEnd = () => {
      // Not the end of a reading stopped earlier
      if (lastSentenceRef.current === lastSentence) {
        setIsReading(false)
      }
    }

    lastSentence.onend = handleEnd
    lastSentence.onerror = handleEnd
    lastSentenceRef.current = lastSentence
    sentences.forEach((sentence) => window.speechSynthesis.speak(sentence))
    setIsReading(true)
  }

  return (
    <Button variant="compact" onClick={isReading ? stop : start}>
      {isReading ? <StopIcon /> : <SpeakerIcon />}
      <span className="max-md:sr-only">{isReading ? t.stop : t.start}</span>
      <span className="sr-only">{isReading ? t.stopDetail : t.startDetail}</span>
    </Button>
  )
}
