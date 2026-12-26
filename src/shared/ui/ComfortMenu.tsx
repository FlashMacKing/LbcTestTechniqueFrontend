import { useEffect, useId, useRef, useState, type MouseEvent } from 'react'
import {
  defaultComfort,
  readComfort,
  toComfortAttributes,
  toComfortCookie,
  type Comfort,
  type TextSize,
} from '../comfort'
import { iconButtonClass } from './Button'
import { CloseIcon, TextSizeIcon } from './icons'

const textSizes: { value: TextSize; label: string; letterClass: string }[] = [
  { value: 'normal', label: 'Normale', letterClass: 'text-[18px]' },
  { value: 'large', label: 'Grande', letterClass: 'text-[24px]' },
  { value: 'x-large', label: 'Très grande', letterClass: 'text-[30px]' },
]

const choices: { key: 'hasReadableFont' | 'hasMoreSpace' | 'hasQuickReplies'; label: string }[] = [
  { key: 'hasReadableFont', label: 'Police plus lisible' },
  { key: 'hasMoreSpace', label: 'Plus d’espace' },
  { key: 'hasQuickReplies', label: 'Réponses rapides' },
]

const applyComfort = (comfort: Comfort) =>
  Object.entries(toComfortAttributes(comfort)).forEach(([name, value]) =>
    document.documentElement.setAttribute(name, value),
  )

export function ComfortMenu() {
  const id = useId()
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [comfort, setComfort] = useState(defaultComfort)

  useEffect(() => {
    const savedComfort = readComfort(document.cookie)

    setComfort(savedComfort)
    applyComfort(savedComfort)
  }, [])

  const change = (changes: Partial<Comfort>) => {
    const newComfort = { ...comfort, ...changes }

    setComfort(newComfort)
    applyComfort(newComfort)
    document.cookie = toComfortCookie(newComfort)
  }

  const close = () => dialogRef.current?.close()

  const handleDialogClick = (event: MouseEvent) => {
    // The content fills the dialog: a click on the dialog itself is a click outside
    if (event.target === dialogRef.current) {
      close()
    }
  }

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        title="Confort de lecture"
        onClick={() => dialogRef.current?.showModal()}
        className={iconButtonClass}
      >
        <TextSizeIcon />
        <span className="sr-only">Confort de lecture</span>
      </button>
      {/* The browser keeps the focus inside, closes it with Escape, then gives the focus back to the button */}
      <dialog
        ref={dialogRef}
        aria-labelledby={`${id}-title`}
        onClick={handleDialogClick}
        className="visible fixed inset-x-0 top-auto bottom-0 max-h-dvh w-full max-w-none overflow-y-auto rounded-t-3xl border border-line bg-white text-ink shadow-xl backdrop:bg-ink/45 md:top-19 md:right-[max(24px,calc((100vw-1392px)/2))] md:bottom-auto md:left-auto md:max-h-[calc(100dvh-84px)] md:w-84 md:rounded-2xl md:backdrop:bg-transparent"
      >
        <div className="flex flex-col gap-3 py-3 pr-3 pl-5 max-md:pb-6">
          <div className="flex items-center justify-between gap-3">
            <h2 id={`${id}-title`} className="text-lg font-bold">
              Confort de lecture
            </h2>
            <button type="button" onClick={close} className={iconButtonClass}>
              <CloseIcon />
              <span className="sr-only">Fermer</span>
            </button>
          </div>
          <fieldset className="mr-2">
            <legend className="mb-2 text-sm text-muted">Taille du texte</legend>
            <div className="grid grid-cols-[repeat(auto-fit,minmax(3.9rem,1fr))] gap-2">
              {textSizes.map(({ value, label, letterClass }) => (
                <label
                  key={value}
                  className="relative flex min-h-19 cursor-pointer flex-col items-center justify-end gap-0.5 rounded-2xl border-2 border-control py-2 text-center text-sm not-has-checked:hover:bg-soft has-checked:border-ink has-checked:bg-ink has-checked:font-bold has-checked:text-white has-focus-visible:outline-3 has-focus-visible:outline-offset-3 has-focus-visible:outline-focus forced-colors:has-checked:border-[Highlight]"
                >
                  <input
                    type="radio"
                    name={`${id}-text-size`}
                    checked={comfort.textSize === value}
                    onChange={() => change({ textSize: value })}
                    className="absolute inset-0 size-full cursor-pointer opacity-0"
                  />
                  <span aria-hidden="true" className={`leading-none font-extrabold ${letterClass}`}>
                    A
                  </span>
                  <span className="wrap-anywhere">{label}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <ul role="list" className="mr-2 divide-y divide-line">
            {choices.map(({ key, label }) => (
              <li key={key}>
                <label className="flex min-h-12 cursor-pointer items-center justify-between gap-3 py-1">
                  {label}
                  <input
                    type="checkbox"
                    checked={comfort[key]}
                    onChange={(event) => change({ [key]: event.target.checked })}
                    className="size-6 shrink-0 cursor-pointer accent-action"
                  />
                </label>
              </li>
            ))}
          </ul>
        </div>
      </dialog>
    </>
  )
}
