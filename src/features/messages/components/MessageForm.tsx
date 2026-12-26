import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import { Button } from '@/shared/ui/Button'
import { useIsMounted } from '@/shared/useIsMounted'
import type { WriteFailure } from '@/shared/writeFailure'
import { MAX_MESSAGE_LENGTH, parseMessageBody } from '../domain/messageBody'
import type { UnsentMessage } from './UnsentMessages'

interface MessageFormProps {
  onSend: (body: string) => Promise<WriteFailure | null>
  // Called with the text of a failed message when the user leaves without sending it again
  onLeaveUnsent?: (body: string, failure: WriteFailure) => void
  // A message left unsent earlier, to put back in the field
  unsentMessage?: UnsentMessage
  onRestore?: (message: UnsentMessage) => void
}

type FormError = WriteFailure | 'empty' | 'too-long'

type FormState = { status: 'idle' | 'sending' | 'sent' } | { status: 'error'; error: FormError }

const errorMessages: Record<FormError, string> = {
  empty: 'Écrivez un message avant de l’envoyer.',
  'too-long': `Votre message est trop long\u00a0: ${MAX_MESSAGE_LENGTH} caractères maximum.`,
  unavailable:
    'Message non envoyé à cause d’un problème technique. Votre texte est conservé, réessayez dans quelques instants.',
  uncertain: 'Votre message a peut-être été envoyé. Vérifiez la conversation avant de le renvoyer.',
  'not-found': 'Cette conversation n’est plus disponible.',
  invalid: 'Ce message ne peut pas être envoyé.',
}

export function MessageForm({ onSend, onLeaveUnsent, unsentMessage, onRestore }: MessageFormProps) {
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
    <form onSubmit={handleSubmit} className="border-t border-line bg-white">
      <div className="px-4 py-3 md:px-6">
        <div role="alert">
          {error && (
            <p id={errorId} className="mb-2 text-sm font-semibold text-brand-stronger">
              {errorMessages[error]}{' '}
              {error === 'uncertain' && (
                // "?" is the current page. A new tab keeps the text typed here
                <a href="?" target="_blank" rel="noopener" className="inline-block py-1 underline">
                  Vérifier dans un nouvel onglet
                </a>
              )}
            </p>
          )}
        </div>
        <div className="flex items-end gap-3">
          <label htmlFor={id} className="sr-only">
            Votre message
          </label>
          {/* Without a name, a submit without JavaScript could never put the text in the address */}
          <textarea
            ref={textareaRef}
            id={id}
            rows={2}
            placeholder="Écrivez votre message"
            enterKeyHint="send"
            readOnly={isSending}
            aria-invalid={isInvalid}
            aria-describedby={error ? errorId : undefined}
            onKeyDown={handleKeyDown}
            className="field-sizing-content max-h-40 min-h-17 min-w-0 flex-1 resize-none rounded-2xl border border-muted bg-white px-4 py-2 wrap-anywhere placeholder:text-muted read-only:bg-canvas"
          />
          <Button type="submit" disabled={!isHydrated} aria-disabled={isSending}>
            {isSending ? 'Envoi…' : 'Envoyer'}
          </Button>
        </div>
        <noscript>
          <p className="mt-2 text-sm text-muted">Activez JavaScript pour envoyer un message.</p>
        </noscript>
        <p role="status" className="sr-only">
          {state.status === 'sent' && 'Message envoyé.'}
        </p>
      </div>
    </form>
  )
}
