import type { GetServerSideProps } from 'next'
import Head from 'next/head'
import { useRouter } from 'next/router'
import type { ReactElement } from 'react'
import { ConversationHeader } from '@/features/conversations/components/ConversationHeader'
import { ConversationsLayout } from '@/features/conversations/components/ConversationsLayout'
import { getConversations } from '@/features/conversations/data/getConversations'
import { openConversation } from '@/features/conversations/data/openConversation'
import { toConversationSummaries, type ConversationSummary } from '@/features/conversations/domain/conversationSummary'
import { UserPicker } from '@/features/users/components/UserPicker'
import { getUsers } from '@/features/users/data/getUsers'
import { getLoggedUserId } from '@/features/users/domain/getLoggedUserId'
import type { UserSummary } from '@/features/users/domain/user'
import { reportApiError } from '@/shared/api'
import { preventCaching, setUnavailable } from '@/shared/pageResponse'
import { Button } from '@/shared/ui/Button'
import { StatusMessage } from '@/shared/ui/StatusMessage'
import { useIsMounted } from '@/shared/useIsMounted'

interface ListContext {
  conversations: ConversationSummary[]
  hasHiddenConversations: boolean
}

type NewConversationPageProps =
  | ({ status: 'success'; users: UserSummary[] } & ListContext)
  | ({ status: 'users-error' } & ListContext)
  | { status: 'error' }

export const getServerSideProps: GetServerSideProps<NewConversationPageProps> = async ({ req, res }) => {
  preventCaching(res)
  const userId = getLoggedUserId()
  const [conversationsResult, usersResult] = await Promise.allSettled([getConversations(userId), getUsers()])

  if (conversationsResult.status === 'rejected') {
    reportApiError('Conversations unavailable:', conversationsResult.reason)
    setUnavailable(req, res)

    return { props: { status: 'error' } }
  }

  const { conversations, rejectedCount: rejectedConversations } = conversationsResult.value

  if (rejectedConversations > 0) {
    console.warn('Malformed conversations hidden:', rejectedConversations)
  }

  const context: ListContext = {
    conversations: toConversationSummaries(conversations, userId),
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

  return { props: { status: 'success', ...context, users: users.filter(({ id }) => id !== userId) } }
}

function Unavailable({ title }: { title: string }) {
  return (
    <div className="m-auto w-full max-w-2xl px-4 py-6 md:px-6">
      <StatusMessage
        variant="error"
        title={title}
        description="Un problème technique nous empêche de les afficher. Réessayez dans quelques instants."
        action={
          <form method="get">
            <Button type="submit">Réessayer</Button>
          </form>
        }
      />
    </div>
  )
}

function UserChoice({ users }: { users: UserSummary[] }) {
  const router = useRouter()
  const isMountedRef = useIsMounted()

  if (users.length === 0) {
    return (
      <div className="m-auto w-full max-w-2xl px-4 py-6 md:px-6">
        <StatusMessage
          variant="empty"
          title="Aucun utilisateur disponible"
          description="Il n’y a personne à qui écrire pour le moment."
        />
      </div>
    )
  }

  const handleSelect = async (recipientId: number) => {
    const result = await openConversation(recipientId)

    if (!result.ok) {
      return result.failure
    }

    // Do not pull the user out of the screen opened in the meantime
    if (isMountedRef.current) {
      await router.push(`/conversations/${result.conversationId}`)
    }

    return null
  }

  return (
    // relative keeps the sr-only text inside the scrollable area
    <div className="relative min-h-48 flex-1 overflow-y-auto focus-visible:-outline-offset-2">
      <div className="mx-auto w-full max-w-2xl px-4 py-6 md:px-6">
        <p className="mb-4 text-muted">Choisissez la personne à qui écrire.</p>
        <UserPicker users={users} onSelect={handleSelect} />
      </div>
    </div>
  )
}

function NewConversationContent(props: NewConversationPageProps) {
  if (props.status === 'error') {
    return (
      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col outline-line xl:outline">
        <ConversationHeader title="Nouvelle conversation" />
        <Unavailable title="Vos conversations sont indisponibles" />
      </main>
    )
  }

  return (
    <>
      <ConversationHeader title="Nouvelle conversation" />
      {props.status === 'users-error' ? (
        <Unavailable title="Les utilisateurs sont indisponibles" />
      ) : (
        <UserChoice users={props.users} />
      )}
    </>
  )
}

export default function NewConversationPage(props: NewConversationPageProps) {
  return (
    <>
      <Head>
        <title>Nouvelle conversation - leboncoin</title>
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
