import { useId, useRef, useState } from 'react'
import { matchesSearch } from '@/shared/search'
import { getPersonRowClass, personListClass, PersonRow } from '@/shared/ui/PersonRow'
import { SearchField } from '@/shared/ui/SearchField'
import type { WriteFailure } from '@/shared/writeFailure'
import type { UserChoice } from '../domain/user'

interface UserPickerProps {
  users: UserChoice[]
  onSelect: (id: number) => Promise<WriteFailure | null>
}

const sections = [
  { title: 'Première conversation', detail: 'Commencer à écrire', hasConversation: false },
  { title: 'Vous vous parlez déjà', detail: 'Reprendre la conversation', hasConversation: true },
]

export function UserPicker({ users, onSelect }: UserPickerProps) {
  const id = useId()
  // A ref blocks the second click at once, before React renders the new state
  const isOpeningRef = useRef(false)
  const [openingId, setOpeningId] = useState<number | null>(null)
  const [failure, setFailure] = useState<WriteFailure | null>(null)
  const [query, setQuery] = useState('')
  const foundUsers = users.filter(({ nickname }) => matchesSearch(nickname, query))

  const handleSelect = async (userId: number) => {
    if (isOpeningRef.current) {
      return
    }

    isOpeningRef.current = true
    setOpeningId(userId)
    setFailure(null)
    setFailure(await onSelect(userId))
    setOpeningId(null)
    isOpeningRef.current = false
  }

  return (
    <div className="flex flex-col gap-5.5">
      {/* Always in the page, to be announced. The margin cancels the gap while it is empty */}
      <div role="alert" className="empty:-mb-5.5">
        {failure && (
          <p className="rounded-2xl border-2 border-danger bg-danger-soft px-4 py-3 font-bold">
            {failure === 'not-found'
              ? 'Cet utilisateur n’est plus disponible.'
              : 'La conversation n’a pas pu être ouverte. Réessayez dans quelques instants.'}
          </p>
        )}
      </div>
      <SearchField label="Nom de la personne" onSearch={setQuery} />
      {sections.map(({ title, detail, hasConversation }) => {
        const sectionUsers = foundUsers.filter((user) => user.hasConversation === hasConversation)

        return (
          sectionUsers.length > 0 && (
            <section key={title} aria-labelledby={`${id}-${hasConversation}`}>
              <h2 id={`${id}-${hasConversation}`} className="mb-1 text-lg font-bold">
                {title}
              </h2>
              {/* Safari drops the list semantics of an unstyled list without this role */}
              <ul role="list" className={personListClass}>
                {sectionUsers.map((user) => (
                  <li key={user.id}>
                    <button
                      type="button"
                      aria-disabled={openingId !== null}
                      onClick={() => void handleSelect(user.id)}
                      className={getPersonRowClass()}
                    >
                      <PersonRow name={user.nickname} detail={openingId === user.id ? 'Ouverture…' : detail} />
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )
        )
      })}
      <div role="status">
        {openingId !== null && <p className="sr-only">Ouverture…</p>}
        {foundUsers.length === 0 && <p>Personne ne porte ce nom.</p>}
        {query.trim() !== '' && foundUsers.length > 0 && (
          <p className="sr-only">
            {foundUsers.length === 1 ? '1 personne trouvée' : `${foundUsers.length} personnes trouvées`}
          </p>
        )}
      </div>
    </div>
  )
}
