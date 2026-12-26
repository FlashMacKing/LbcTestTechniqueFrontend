import { useRef, useState } from 'react'
import { Avatar } from '@/shared/ui/Avatar'
import type { WriteFailure } from '@/shared/writeFailure'
import type { UserSummary } from '../domain/user'

interface UserPickerProps {
  users: UserSummary[]
  onSelect: (id: number) => Promise<WriteFailure | null>
}

export function UserPicker({ users, onSelect }: UserPickerProps) {
  // A ref blocks the second click at once, before React renders the new state
  const isOpeningRef = useRef(false)
  const [openingId, setOpeningId] = useState<number | null>(null)
  const [failure, setFailure] = useState<WriteFailure | null>(null)

  const handleSelect = async (id: number) => {
    if (isOpeningRef.current) {
      return
    }

    isOpeningRef.current = true
    setOpeningId(id)
    setFailure(null)
    setFailure(await onSelect(id))
    setOpeningId(null)
    isOpeningRef.current = false
  }

  return (
    <>
      <div role="alert">
        {failure && (
          <p className="mb-4 font-semibold text-brand-stronger">
            {failure === 'not-found'
              ? 'Cet utilisateur n’est plus disponible.'
              : 'La conversation n’a pas pu être ouverte. Réessayez dans quelques instants.'}
          </p>
        )}
      </div>
      {/* Safari drops the list semantics of an unstyled list without this role */}
      <ul role="list" className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white">
        {users.map(({ id, nickname }) => (
          <li key={id}>
            <button
              type="button"
              aria-disabled={openingId !== null}
              onClick={() => void handleSelect(id)}
              className="flex w-full cursor-pointer items-center gap-4 px-4 py-3 text-left transition-[background-color] hover:bg-canvas focus-visible:-outline-offset-2 aria-disabled:cursor-default"
            >
              <Avatar name={nickname} />
              <span className="min-w-0 font-medium wrap-anywhere">{nickname}</span>
              {openingId === id && <span className="ml-auto shrink-0 text-sm text-muted">Ouverture…</span>}
            </button>
          </li>
        ))}
      </ul>
      <p role="status" className="sr-only">
        {openingId !== null && 'Ouverture…'}
      </p>
    </>
  )
}
