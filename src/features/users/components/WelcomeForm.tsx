import { useLocale, useTranslations } from '@/shared/i18n/LocaleContext'
import { Avatar } from '@/shared/ui/Avatar'
import type { UserSummary } from '../domain/user'

interface WelcomeFormProps {
  users: UserSummary[]
  // The person already chosen, when someone comes back to change
  currentUserId?: number
}

// The possible answers to the question of the page, in the shape and the colour of the messages one sends.
// A plain form: it works without JavaScript
export function WelcomeForm({ users, currentUserId }: WelcomeFormProps) {
  const locale = useLocale()
  const { welcome: t } = useTranslations()

  return (
    <form action="/api/session" method="post" aria-label={t.formLabel}>
      <input type="hidden" name="locale" value={locale} />
      {/* Safari drops the list semantics of an unstyled list without this role */}
      <ul role="list" className="flex flex-col gap-[calc(12px*var(--gap-scale))] sm:flex-row sm:flex-wrap sm:justify-center">
        {users.map(({ id, nickname }) => {
          const isCurrent = id === currentUserId

          return (
            <li key={id} className="max-w-full">
              <button
                type="submit"
                name="userId"
                value={id}
                className={`flex w-full cursor-pointer items-center gap-3 rounded-[32px] rounded-br-sm border-2 py-1.5 pr-6 pl-1.5 text-left text-lg font-bold transition-[background-color] ${
                  isCurrent
                    ? 'border-mine bg-mine text-white hover:underline'
                    : 'border-mine bg-white text-mine hover:bg-mine hover:text-white'
                }`}
              >
                <Avatar name={nickname} />
                <span className="line-clamp-3 min-w-0 wrap-anywhere">{isCurrent ? t.stillMe(nickname) : t.me(nickname)}</span>
              </button>
            </li>
          )
        })}
      </ul>
    </form>
  )
}
