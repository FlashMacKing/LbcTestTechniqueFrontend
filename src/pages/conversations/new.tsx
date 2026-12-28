import type { GetServerSideProps } from 'next'
import Head from 'next/head'
import { useRouter } from 'next/router'
import type { ReactElement, ReactNode } from 'react'
import { BackLink } from '@/features/conversations/components/BackLink'
import { ConversationsLayout } from '@/features/conversations/components/ConversationsLayout'
import { getConversations } from '@/features/conversations/data/getConversations'
import { openConversation } from '@/features/conversations/data/openConversation'
import { findConversationWith } from '@/features/conversations/domain/findConversationWith'
import { toConversationSummaries, type ConversationSummary } from '@/features/conversations/domain/conversationSummary'
import { UserPicker } from '@/features/users/components/UserPicker'
import { getUsers } from '@/features/users/data/getUsers'
import { readLoggedUser } from '@/features/users/data/loggedUser'
import type { UserChoice, UserSummary } from '@/features/users/domain/user'
import { reportApiError } from '@/shared/api'
import { useTranslations } from '@/shared/i18n/LocaleContext'
import { toLocale } from '@/shared/i18n/locales'
import { getLiveUpdatesPath } from '@/shared/liveUpdates'
import type { AppPageProps } from '@/shared/pageProps'
import { preventCaching, redirectToWelcome, setUnavailable } from '@/shared/pageResponse'
import { Button } from '@/shared/ui/Button'
import { SinglePanel } from '@/shared/ui/SinglePanel'
import { StatusMessage } from '@/shared/ui/StatusMessage'
import { useIsMounted } from '@/shared/useIsMounted'

interface ListContext {
  conversations: ConversationSummary[]
  hasHiddenConversations: boolean
}

type NewConversationPageProps =
  | ({ status: 'success'; user: UserSummary; users: UserChoice[] } & ListContext)
  | ({ status: 'users-error' } & ListContext)
  | { status: 'error' }

export const getServerSideProps: GetServerSideProps<NewConversationPageProps & AppPageProps> = async ({ req, res, locale }) => {
  preventCaching(res)
  const user = readLoggedUser(req.cookies)

  if (!user) {
    return redirectToWelcome(locale)
  }

  const [conversationsResult, usersResult] = await Promise.allSettled([getConversations(user.id), getUsers()])

  if (conversationsResult.status === 'rejected') {
    reportApiError('Conversations unavailable:', conversationsResult.reason)
    setUnavailable(req, res)

    return { props: { status: 'error', user } }
  }

  const { conversations, rejectedCount: rejectedConversations } = conversationsResult.value

  if (rejectedConversations > 0) {
    console.warn('Malformed conversations hidden:', rejectedConversations)
  }

  const context: ListContext & Required<AppPageProps> = {
    user,
    liveUpdatesPath: getLiveUpdatesPath({ userId: user.id, locale: toLocale(locale) }),
    conversations: toConversationSummaries(conversations, user.id, toLocale(locale)),
    hasHiddenConversations: rejectedConversations > 0,
  }

  if (usersResult.status === 'rejected') {
    reportApiError('Users unavailable:', usersResult.reason)
    setUnavailable(req, res)

    return { props: { status: 'users-error', ...context } }
  }

  const { users, rejectedCount: rejectedUsers } = usersResult.value

  if (rejectedUsers > 0) {
    console.warn('Malformed users hidden:', rejectedUsers)
  }

  const userChoices = users
    .filter(({ id }) => id !== user.id)
    .map((other) => ({ ...other, hasConversation: findConversationWith(conversations, user.id, other.id) !== undefined }))

  return { props: { status: 'success', ...context, users: userChoices } }
}

function Unavailable({ title }: { title: string }) {
  const t = useTranslations()

  return (
    <StatusMessage
      variant="error"
      title={title}
      description={t.conversations.unavailableDescription}
      action={
        <form method="get">
          <Button type="submit">{t.common.retry}</Button>
        </form>
      }
    />
  )
}

// The title scrolls with the people: on a phone, only the bar at the top stays
function NewConversation({ children }: { children: ReactNode }) {
  const t = useTranslations()

  return (
    <>
      <div className="shrink-0 border-b border-line px-3 py-2.5 md:hidden">
        <BackLink />
      </div>
      {/* relative keeps the sr-only text inside the scrollable area */}
      <div className="relative min-h-48 flex-1 overflow-y-auto px-4 py-5 focus-visible:-outline-offset-3 md:p-6">
        <div className="flex max-w-[640px] flex-col gap-5.5">
          <h1
            id="conversation-title"
            tabIndex={-1}
            className="w-fit text-2xl font-extrabold focus-visible:outline-offset-0"
          >
            {t.userPicker.title}
          </h1>
          {children}
        </div>
      </div>
    </>
  )
}

function UserSelection({ userId, users }: { userId: number; users: UserChoice[] }) {
  const t = useTranslations()
  const router = useRouter()
  const isMountedRef = useIsMounted()

  if (users.length === 0) {
    return (
      <StatusMessage
        variant="empty"
        title={t.userPicker.emptyTitle}
        description={t.userPicker.emptyDescription}
      />
    )
  }

  const handleSelect = async (recipientId: number) => {
    const result = await openConversation(userId, recipientId)

    if (!result.ok) {
      return result.failure
    }

    // Do not pull the user out of the screen opened in the meantime
    if (isMountedRef.current) {
      await router.push(`/conversations/${result.conversationId}`)
    }

    return null
  }

  return <UserPicker users={users} onSelect={handleSelect} />
}

function NewConversationContent(props: NewConversationPageProps) {
  const t = useTranslations()

  if (props.status === 'error') {
    return (
      <SinglePanel>
        <NewConversation>
          <Unavailable title={t.conversations.unavailableTitle} />
        </NewConversation>
      </SinglePanel>
    )
  }

  return (
    <NewConversation>
      {props.status === 'users-error' ? (
        <Unavailable title={t.userPicker.unavailableTitle} />
      ) : (
        <UserSelection userId={props.user.id} users={props.users} />
      )}
    </NewConversation>
  )
}

NewConversationPage.hasOwnMobileHeader = true

export default function NewConversationPage(props: NewConversationPageProps) {
  const t = useTranslations()

  return (
    <>
      <Head>
        <title>{`${t.common.newConversation} - leboncoin`}</title>
      </Head>

      <NewConversationContent {...props} />
    </>
  )
}

NewConversationPage.getLayout = (page: ReactElement, props: NewConversationPageProps) =>
  props.status === 'error' ? (
    page
  ) : (
    <ConversationsLayout
      conversations={props.conversations}
      hasHiddenConversations={props.hasHiddenConversations}
      isDetailOpen
    >
      {page}
    </ConversationsLayout>
  )
