import type { GetServerSideProps } from 'next'
import Head from 'next/head'
import { ConversationHeader } from '@/features/conversations/components/ConversationHeader'
import { getConversations } from '@/features/conversations/data/getConversations'
import { getOtherParticipantName } from '@/features/conversations/domain/conversationSummary'
import { parseConversationId } from '@/features/conversations/domain/parseConversationId'
import { MessageList } from '@/features/messages/components/MessageList'
import { getMessages } from '@/features/messages/data/getMessages'
import { toDisplayedMessages, type DisplayedMessage } from '@/features/messages/domain/displayedMessage'
import { getLoggedUserId } from '@/features/users/domain/getLoggedUserId'
import { ApiError } from '@/shared/api'
import { preventCaching, setUnavailable } from '@/shared/pageResponse'
import { Button } from '@/shared/ui/Button'
import { StatusMessage } from '@/shared/ui/StatusMessage'

type ConversationPageProps =
  | { status: 'success'; participantName: string; messages: DisplayedMessage[]; hasHiddenMessages: boolean }
  | { status: 'error' }

export const getServerSideProps: GetServerSideProps<ConversationPageProps> = async ({ params, req, res }) => {
  preventCaching(res)
  const conversationId = parseConversationId(params?.id)

  if (conversationId === null) {
    return { notFound: true }
  }

  const userId = getLoggedUserId()
  const [conversationsResult, messagesResult] = await Promise.allSettled([
    getConversations(userId),
    getMessages(conversationId),
  ])

  try {
    if (conversationsResult.status === 'rejected') {
      throw conversationsResult.reason
    }

    const { conversations, rejectedCount: rejectedConversations } = conversationsResult.value

    if (rejectedConversations > 0) {
      console.warn('Malformed conversations hidden:', rejectedConversations)
    }

    // The list only holds the user's conversations: the API does not check who reads the messages
    const conversation = conversations.find(({ id }) => id === conversationId)

    if (!conversation) {
      return { notFound: true }
    }

    if (messagesResult.status === 'rejected') {
      throw messagesResult.reason
    }

    const { messages, rejectedCount: rejectedMessages } = messagesResult.value

    if (rejectedMessages > 0) {
      console.warn('Malformed messages hidden:', rejectedMessages)
    }

    return {
      props: {
        status: 'success',
        participantName: getOtherParticipantName(conversation, userId),
        messages: toDisplayedMessages(messages, userId),
        hasHiddenMessages: rejectedMessages > 0,
      },
    }
  } catch (error) {
    if (!(error instanceof ApiError)) {
      throw error
    }

    console.error('Conversation unavailable:', { kind: error.kind, status: error.status })
    setUnavailable(req, res)

    return { props: { status: 'error' } }
  }
}

function ConversationContent(props: ConversationPageProps) {
  if (props.status === 'error') {
    return (
      <>
        <ConversationHeader title="Conversation" />
        <div className="mx-auto w-full max-w-2xl px-4 py-6">
          <StatusMessage
            variant="error"
            title="Cette conversation est indisponible"
            description="Un problème technique nous empêche de l’afficher. Réessayez dans quelques instants."
            action={
              <form method="get">
                <Button type="submit">Réessayer</Button>
              </form>
            }
          />
        </div>
      </>
    )
  }

  const { participantName, messages, hasHiddenMessages } = props

  if (messages.length === 0) {
    return (
      <>
        <ConversationHeader title={participantName} />
        <div className="mx-auto w-full max-w-2xl px-4 py-6">
          <StatusMessage
            variant="empty"
            title="Aucun message"
            description={`Vos échanges avec ${participantName} apparaîtront ici.`}
          />
        </div>
      </>
    )
  }

  return (
    <>
      <ConversationHeader title={participantName} lastMessage={messages[messages.length - 1]} />
      {hasHiddenMessages && (
        <p className="mx-auto w-full max-w-2xl px-4 pt-4 text-sm text-muted">
          Certains messages n’ont pas pu être affichés.
        </p>
      )}
      <MessageList messages={messages} participantName={participantName} />
    </>
  )
}

export default function ConversationPage(props: ConversationPageProps) {
  const title = props.status === 'success' ? `Conversation avec ${props.participantName}` : 'Conversation'

  return (
    <>
      <Head>
        <title>{`${title} - leboncoin`}</title>
      </Head>

      <main className="flex min-h-0 w-full flex-1 flex-col">
        <ConversationContent {...props} />
      </main>
    </>
  )
}
