import type { GetServerSideProps } from 'next'
import Head from 'next/head'
import { ConversationList } from '@/features/conversations/components/ConversationList'
import { getConversations } from '@/features/conversations/data/getConversations'
import { toConversationSummaries, type ConversationSummary } from '@/features/conversations/domain/conversationSummary'
import { getLoggedUserId } from '@/features/users/domain/getLoggedUserId'
import { ApiError } from '@/shared/api'
import { preventCaching, setUnavailable } from '@/shared/pageResponse'
import { Button } from '@/shared/ui/Button'
import { StatusMessage } from '@/shared/ui/StatusMessage'

type HomePageProps =
  | { status: 'success'; conversations: ConversationSummary[]; hasHiddenConversations: boolean }
  | { status: 'error' }

export const getServerSideProps: GetServerSideProps<HomePageProps> = async ({ req, res }) => {
  preventCaching(res)
  const userId = getLoggedUserId()

  try {
    const { conversations, rejectedCount } = await getConversations(userId)

    if (rejectedCount > 0) {
      console.warn('Malformed conversations hidden:', rejectedCount)
    }

    return {
      props: {
        status: 'success',
        conversations: toConversationSummaries(conversations, userId),
        hasHiddenConversations: rejectedCount > 0,
      },
    }
  } catch (error) {
    if (!(error instanceof ApiError)) {
      throw error
    }

    console.error('Conversations unavailable:', { kind: error.kind, status: error.status })
    setUnavailable(req, res)

    return { props: { status: 'error' } }
  }
}

function HomeContent(props: HomePageProps) {
  if (props.status === 'error') {
    return (
      <StatusMessage
        variant="error"
        title="Vos conversations sont indisponibles"
        description="Un problème technique nous empêche de les afficher. Réessayez dans quelques instants."
        action={
          <form action="/" method="get">
            <Button type="submit">Réessayer</Button>
          </form>
        }
      />
    )
  }

  if (props.conversations.length === 0) {
    return (
      <StatusMessage
        variant="empty"
        title="Aucune conversation"
        description="Vos échanges avec les autres utilisateurs apparaîtront ici."
      />
    )
  }

  return (
    <>
      <ConversationList conversations={props.conversations} />
      {props.hasHiddenConversations && (
        <p className="mt-4 text-sm text-muted">Certaines conversations n’ont pas pu être affichées.</p>
      )}
    </>
  )
}

export default function HomePage(props: HomePageProps) {
  return (
    <>
      <Head>
        <title>Mes conversations - leboncoin</title>
        <meta name="description" content="Retrouvez vos échanges avec les autres utilisateurs de leboncoin." />
      </Head>

      <main className="mx-auto w-full max-w-2xl px-4 py-6">
        <h1 className="mb-6 text-2xl font-bold">Mes conversations</h1>
        <HomeContent {...props} />
      </main>
    </>
  )
}
