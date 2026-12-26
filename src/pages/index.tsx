import type { GetServerSideProps } from 'next'
import Head from 'next/head'
import type { ReactElement } from 'react'
import { ConversationsLayout } from '@/features/conversations/components/ConversationsLayout'
import { getConversations } from '@/features/conversations/data/getConversations'
import { toConversationSummaries, type ConversationSummary } from '@/features/conversations/domain/conversationSummary'
import { getLoggedUserId } from '@/features/users/domain/getLoggedUserId'
import { reportApiError } from '@/shared/api'
import { preventCaching, setUnavailable } from '@/shared/pageResponse'
import { Button } from '@/shared/ui/Button'
import { ButtonLink } from '@/shared/ui/ButtonLink'
import { Card } from '@/shared/ui/Card'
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
    reportApiError('Conversations unavailable:', error)
    setUnavailable(req, res)

    return { props: { status: 'error' } }
  }
}

function HomeContent(props: HomePageProps) {
  if (props.status === 'success' && props.conversations.length > 0) {
    return (
      <div className="m-auto w-full max-w-2xl px-4 py-6 md:px-6">
        <StatusMessage
          variant="empty"
          title="Sélectionnez une conversation"
          description="Choisissez un échange dans la liste pour lire ses messages."
        />
      </div>
    )
  }

  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-6">
      <h1 className="mb-4 text-2xl font-extrabold">Messages</h1>
      <Card>
        {props.status === 'error' ? (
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
        ) : (
          <StatusMessage
            variant="empty"
            title="Aucune conversation"
            description="Vos échanges avec les autres utilisateurs apparaîtront ici."
            action={<ButtonLink href="/conversations/new">Nouvelle conversation</ButtonLink>}
          />
        )}
      </Card>
    </main>
  )
}

export default function HomePage(props: HomePageProps) {
  return (
    <>
      <Head>
        <title>Messages - leboncoin</title>
        <meta name="description" content="Retrouvez vos échanges avec les autres utilisateurs de leboncoin." />
      </Head>

      <HomeContent {...props} />
    </>
  )
}

HomePage.getLayout = (page: ReactElement, props: HomePageProps) =>
  props.status === 'success' && props.conversations.length > 0 ? (
    <ConversationsLayout
      conversations={props.conversations}
      hasHiddenConversations={props.hasHiddenConversations}
      isDetailOpen={false}
    >
      {page}
    </ConversationsLayout>
  ) : (
    page
  )
