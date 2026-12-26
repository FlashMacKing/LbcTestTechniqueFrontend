import type { GetServerSideProps } from 'next'
import Head from 'next/head'
import { useState, type ReactElement } from 'react'
import { ConversationHeader } from '@/features/conversations/components/ConversationHeader'
import { ConversationsLayout, useShowLastMessage } from '@/features/conversations/components/ConversationsLayout'
import { getConversations } from '@/features/conversations/data/getConversations'
import {
  getOtherParticipantName,
  toConversationSummaries,
  type ConversationSummary,
} from '@/features/conversations/domain/conversationSummary'
import { parseConversationId } from '@/features/conversations/domain/parseConversationId'
import { MessageForm } from '@/features/messages/components/MessageForm'
import { useUnsentMessages } from '@/features/messages/components/UnsentMessages'
import { MessageList } from '@/features/messages/components/MessageList'
import { getMessages } from '@/features/messages/data/getMessages'
import { sendMessage } from '@/features/messages/data/sendMessage'
import { toDisplayedMessages, type DisplayedMessage } from '@/features/messages/domain/displayedMessage'
import { getLoggedUserId } from '@/features/users/domain/getLoggedUserId'
import { reportApiError } from '@/shared/api'
import { preventCaching, setUnavailable } from '@/shared/pageResponse'
import { Button } from '@/shared/ui/Button'
import { StatusMessage } from '@/shared/ui/StatusMessage'

interface ConversationContext {
  conversationId: number
  participantName: string
  conversations: ConversationSummary[]
  hasHiddenConversations: boolean
}

interface MessagesContext {
  messages: DisplayedMessage[]
  hasHiddenMessages: boolean
}

type ConversationPageProps =
  | ({ status: 'success' } & ConversationContext & MessagesContext)
  | ({ status: 'messages-error' } & ConversationContext)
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

  if (conversationsResult.status === 'rejected') {
    reportApiError('Conversations unavailable:', conversationsResult.reason)
    setUnavailable(req, res)

    return { props: { status: 'error' } }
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

  const context: ConversationContext = {
    conversationId,
    participantName: getOtherParticipantName(conversation, userId),
    conversations: toConversationSummaries(conversations, userId),
    hasHiddenConversations: rejectedConversations > 0,
  }

  if (messagesResult.status === 'rejected') {
    reportApiError('Messages unavailable:', messagesResult.reason)
    setUnavailable(req, res)

    return { props: { status: 'messages-error', ...context } }
  }

  const { messages, rejectedCount: rejectedMessages } = messagesResult.value

  if (rejectedMessages > 0) {
    console.warn('Malformed messages hidden:', rejectedMessages)
  }

  return {
    props: {
      status: 'success',
      ...context,
      messages: toDisplayedMessages(messages, userId),
      hasHiddenMessages: rejectedMessages > 0,
    },
  }
}

function UnavailableConversation() {
  return (
    <div className="m-auto w-full max-w-2xl px-4 py-6 md:px-6">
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
  )
}

function Conversation({
  conversationId,
  participantName,
  messages,
  hasHiddenMessages,
}: Pick<ConversationContext, 'conversationId' | 'participantName'> & MessagesContext) {
  const [sentMessages, setSentMessages] = useState<DisplayedMessage[]>([])
  const showLastMessage = useShowLastMessage()
  const { unsentMessages, keepUnsentMessage, forgetUnsentMessage } = useUnsentMessages()
  // Loading the page data again also returns the messages sent from here
  const allMessages = [...messages, ...sentMessages.filter((sent) => messages.every(({ id }) => id !== sent.id))]

  const handleSend = async (body: string) => {
    const result = await sendMessage(conversationId, body)

    if (!result.ok) {
      return result.failure
    }

    setSentMessages((current) => [...current, result.message])
    showLastMessage(conversationId, result.message.dateTime)

    return null
  }

  return (
    <>
      <ConversationHeader title={participantName} lastMessage={allMessages.at(-1)} />
      {hasHiddenMessages && (
        <p className="px-4 pt-4 text-sm text-muted md:px-6">Certains messages n’ont pas pu être affichés.</p>
      )}
      {allMessages.length > 0 ? (
        <MessageList messages={allMessages} participantName={participantName} />
      ) : (
        <div className="flex min-h-48 flex-1 overflow-y-auto">
          <div className="m-auto w-full max-w-2xl px-4 py-6 md:px-6">
            <StatusMessage
              variant="empty"
              title="Aucun message"
              description={`Vos échanges avec ${participantName} apparaîtront ici.`}
            />
          </div>
        </div>
      )}
      <MessageForm
        onSend={handleSend}
        onLeaveUnsent={(body, failure) => keepUnsentMessage({ conversationId, participantName, body, failure })}
        unsentMessage={unsentMessages.find((message) => message.conversationId === conversationId)}
        onRestore={forgetUnsentMessage}
      />
    </>
  )
}

function ConversationContent(props: ConversationPageProps) {
  if (props.status === 'error') {
    return (
      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col outline-line xl:outline">
        <ConversationHeader title="Conversation" />
        <UnavailableConversation />
      </main>
    )
  }

  if (props.status === 'messages-error') {
    return (
      <>
        <ConversationHeader title={props.participantName} />
        <UnavailableConversation />
      </>
    )
  }

  return (
    <Conversation
      conversationId={props.conversationId}
      participantName={props.participantName}
      messages={props.messages}
      hasHiddenMessages={props.hasHiddenMessages}
    />
  )
}

export default function ConversationPage(props: ConversationPageProps) {
  const title = props.status === 'error' ? 'Conversation' : `Conversation avec ${props.participantName}`

  return (
    <>
      <Head>
        <title>{`${title} - leboncoin`}</title>
      </Head>

      <ConversationContent {...props} />
    </>
  )
}

ConversationPage.getLayout = (page: ReactElement, props: ConversationPageProps) =>
  props.status === 'error' ? (
    page
  ) : (
    <ConversationsLayout
      conversations={props.conversations}
      hasHiddenConversations={props.hasHiddenConversations}
      activeConversationId={props.conversationId}
      isDetailOpen
    >
      {page}
    </ConversationsLayout>
  )
