import type { ReactNode } from 'react'
import { Avatar } from './Avatar'
import { ChevronIcon } from './icons'

interface PersonRowProps {
  name: string
  detail: ReactNode
  isActive?: boolean
}

// For the link or the button around the row. In forced colours mode, every border is drawn: only show the active one
export const getPersonRowClass = (isActive = false): string =>
  `group flex min-h-19 w-full cursor-pointer items-center gap-3.5 rounded-2xl border-2 px-1 py-[calc(12px*var(--gap-scale))] text-left transition-[background-color] focus-visible:-outline-offset-3 aria-disabled:cursor-default md:px-3.5 ${
    isActive
      ? 'border-edge bg-selected text-action-strong forced-colors:border-[Highlight]'
      : 'border-transparent hover:bg-soft forced-colors:border-[Canvas]'
  }`

// No line around the active row
export const personListClass =
  '[&>li+li]:border-t [&>li+li]:border-line [&>li:has([aria-current])]:border-transparent [&>li:has([aria-current])+li]:border-transparent'

export function PersonRow({ name, detail, isActive = false }: PersonRowProps) {
  return (
    <>
      <Avatar name={name} />
      <span className="min-w-0 flex-1">
        <span
          className={`line-clamp-2 text-lg wrap-anywhere underline-offset-4 group-hover:underline ${isActive ? 'font-extrabold' : 'font-bold'}`}
        >
          {name}
        </span>
        <span className={`block text-sm first-letter:uppercase ${isActive ? '' : 'text-muted'}`}>{detail}</span>
      </span>
      <span
        aria-hidden="true"
        className={`flex size-8 shrink-0 items-center justify-center rounded-full ${isActive ? 'bg-action text-white' : ''}`}
      >
        <ChevronIcon />
      </span>
    </>
  )
}
