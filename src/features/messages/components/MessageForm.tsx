import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import { Button } from '@/shared/ui/Button'
import { WarningIcon } from '@/shared/ui/icons'
import { useIsMounted } from '@/shared/useIsMounted'
import type { WriteFailure } from '@/shared/writeFailure'
import { MAX_MESSAGE_LENGTH, parseMessageBody } from '../domain/messageBody'
import { QuickReplies } from './QuickReplies'
import type { UnsentMessage } from './UnsentMessages'

interface MessageFormProps {
  participantName: string
  onSend: (body: string) => Promise<WriteFailure | null>
  // Called with the text of a failed message when the user leaves without sending it again
  onLeaveUnsent?: (body: string, failure: WriteFailure) => void
  // A message left unsent earlier, to put back in the field
  unsentMessage?: UnsentMessage
  onRestore?: (message: UnsentMessage) => void
}

type FormError = WriteFailure | 'empty' | 'too-long'

type FormState = { status: 'idle' | 'sending' | 'sent' } | { status: 'error'; error: FormError }

const errorMessages: Record<FormError, { title: string; detail?: string }> = {
  empty: { title: 'Écrivez un message avant de l’envoyer.' },
  'too-long': { title: `Votre message est trop long\u00a0: ${MAX_MESSAGE_LENGTH} caractères maximum.` },
  unavailable: {
    title: 'Message non envoyé à cause d’un problème technique.',
    detail: 'Votre texte est gardé ci-dessous. Réessayez dans quelques instants.',
  },
  uncertain: {
    title: 'Votre message a peut-être été envoyé.',
    detail: 'Vérifiez la conversation avant de le renvoyer.',
  },
  'not-found': { title: 'Cette conversation n’est plus disponible.' },
  invalid: { title: 'Ce message ne peut pas être envoyé.' },
}

export function MessageForm({ participantName, onSend, onLeaveUnsent, unsentMessage, onRestore }: MessageFormProps) {
  const id = useId()
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  // A ref blocks the second click at once, before React renders the new state
  const isSendingRef = useRef(false)
  const restoredRef = useRef<UnsentMessage>(undefined)
  const failureRef = useRef<WriteFailure>(null)
  const onLeaveUnsentRef = useRef(onLeaveUnsent)
  const isMountedRef = useIsMounted()
  const [isHydrated, setIsHydrated] = useState(false)
  const [state, setState] = useState<FormState>({ status: 'idle' })

  useEffect(() => setIsHydrated(true), [])

  useEffect(() => {
    const textarea = textareaRef.current

    if (!textarea || !unsentMessage || restoredRef.current === unsentMessage) {
      return
    }

    restoredRef.current = unsentMessage
    // Keep what the user may have typed in the meantime
    textarea.value = [unsentMessage.body, textarea.value].filter(Boolean).join('\n')
    setState({ status: 'error', error: unsentMessage.failure })
    onRestore?.(unsentMessage)
  }, [unsentMessage, onRestore])

  const isSending = state.status === 'sending'
  const error = state.status === 'error' ? state.error : null
  const failure = error === 'empty' || error === 'too-long' ? null : error
  const isInvalid = error !== null && failure === null

  useEffect(() => {
    failureRef.current = failure
    onLeaveUnsentRef.current = onLeaveUnsent
  }, [failure, onLeaveUnsent])

  useEffect(() => {
    const textarea = textareaRef.current

    return () => {
      if (textarea?.value.trim() && failureRef.current) {
        onLeaveUnsentRef.current?.(textarea.value, failureRef.current)
      }
    }
  }, [])

  const errorId = `${id}-error`
  const helpId = `${id}-help`

  const addReply = (text: string) => {
    const textarea = textareaRef.current

    if (!textarea || isSendingRef.current) {
      return
    }

    // After what the user may have typed, and only once
    if (!textarea.value.trimEnd().endsWith(text)) {
      textarea.value = [textarea.value.trimEnd(), text].filter(Boolean).join(' ')
    }

    // The field is no longer empty
    if (error === 'empty') {
      setState({ status: 'idle' })
    }

    textarea.focus()
    textarea.setSelectionRange(textarea.value.length, textarea.value.length)
  }

  const send = async () => {
    const textarea = textareaRef.current

    if (!textarea || isSendingRef.current) {
      return
    }

    const body = parseMessageBody(textarea.value)

    if (body === null) {
      setState({ status: 'error', error: textarea.value.trim() === '' ? 'empty' : 'too-long' })
      textarea.focus()
      return
    }

    isSendingRef.current = true
    setState({ status: 'sending' })
    const sendFailure = await onSend(body)
    isSendingRef.current = false

    if (sendFailure && !isMountedRef.current) {
      onLeaveUnsent?.(body, sendFailure)
      return
    }

    if (sendFailure) {
      // At once: the user may be leaving before React renders the new state
      failureRef.current = sendFailure
      setState({ status: 'error', error: sendFailure })
      return
    }

    textarea.value = ''
    textarea.focus()
    setState({ status: 'sent' })
  }

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    void send()
  }

  const handleKeyDown = (event: KeyboardEvent) => {
    // While composing, Enter confirms the suggested word. Safari only reports it with the key code 229
    const isComposing = event.nativeEvent.isComposing || event.keyCode === 229

    if (event.key !== 'Enter' || event.shiftKey || isComposing) {
      return
    }

    event.preventDefault()

    if (!event.repeat) {
      void send()
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex shrink-0 flex-col gap-3 border-t border-line bg-white px-4 pt-3 pb-4.5 md:rounded-b-2xl md:px-6 md:pt-3.5"
    >
      {/* Always in the page, to be announced. The margin cancels the gap while it is empty */}
      <div role="alert" className="empty:-mb-3">
        {error && (
          <div
            id={errorId}
            className="flex items-center gap-3 rounded-2xl border-2 border-danger bg-danger-soft px-4 py-3"
          >
            <span className="text-danger">
              <WarningIcon />
            </span>
            <p>
              <strong className="font-bold">{errorMessages[error].title}</strong> {errorMessages[error].detail}{' '}
              {error === 'uncertain' && (
                // "?" is the current page. A new tab keeps the text typed here
                <a href="?" target="_blank" rel="noopener" className="inline-block py-1 font-bold underline">
                  Vérifier dans un nouvel onglet
                </a>
              )}
            </p>
          </div>
        )}
      </div>
      {!failure && <QuickReplies isDisabled={!isHydrated} onSelect={addReply} />}
      <div className="flex flex-col gap-3 md:flex-row md:items-end">
        <div className="min-w-0 flex-1">
          <label htmlFor={id} className="mb-1.5 line-clamp-2 font-bold wrap-anywhere">
            Votre message à {participantName}
          </label>
          {/* Without a name, a submit without JavaScript could never put the text in the address */}
          <textarea
            ref={textareaRef}
            id={id}
            rows={2}
            enterKeyHint="send"
            readOnly={isSending}
            aria-invalid={isInvalid}
            aria-describedby={error ? `${errorId} ${helpId}` : helpId}
            onKeyDown={handleKeyDown}
            className="block field-sizing-content max-h-40 min-h-[calc(3em+24px)] w-full resize-none rounded-3xl border-2 border-control bg-white px-4.5 py-2.5 wrap-anywhere read-only:bg-soft"
          />
        </div>
        <Button type="submit" disabled={!isHydrated} aria-disabled={isSending}>
          {isSending ? 'Envoi…' : failure === 'unavailable' ? 'Réessayer l’envoi' : 'Envoyer'}
        </Button>
      </div>
      <p id={helpId} className="text-sm text-muted max-md:hidden">
        Entrée pour envoyer, Maj + Entrée pour aller à la ligne.
      </p>
      <noscript>
        <p className="text-sm text-muted">Activez JavaScript pour envoyer un message.</p>
      </noscript>
      <p role="status" className="sr-only">
        {state.status === 'sent' && 'Message envoyé.'}
      </p>
    </form>
  )
}
