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
import { ListenButton } from '@/features/messages/components/ListenButton'
import { MessageForm } from '@/features/messages/components/MessageForm'
import { useUnsentMessages } from '@/features/messages/components/UnsentMessages'
import { MessageList } from '@/features/messages/components/MessageList'
import { ReceivedMessages } from '@/features/messages/components/ReceivedMessages'
import { getMessages } from '@/features/messages/data/getMessages'
import { sendMessage } from '@/features/messages/data/sendMessage'
import {
  addSentMessages,
  toDisplayedMessages,
  type DisplayedMessage,
  type SentMessage,
} from '@/features/messages/domain/displayedMessage'
import { readLoggedUser } from '@/features/users/data/loggedUser'
import type { UserSummary } from '@/features/users/domain/user'
import { reportApiError } from '@/shared/api'
import { useLocale, useTranslations } from '@/shared/i18n/LocaleContext'
import { toLocale } from '@/shared/i18n/locales'
import { getLiveUpdatesPath } from '@/shared/liveUpdates'
import type { AppPageProps } from '@/shared/pageProps'
import { preventCaching, redirectToWelcome, setUnavailable } from '@/shared/pageResponse'
import { Button } from '@/shared/ui/Button'
import { SinglePanel } from '@/shared/ui/SinglePanel'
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
  | ({ status: 'success'; user: UserSummary } & ConversationContext & MessagesContext)
  | ({ status: 'messages-error' } & ConversationContext)
  | { status: 'error' }

export const getServerSideProps: GetServerSideProps<ConversationPageProps & AppPageProps> = async ({
  params,
  req,
  res,
  locale,
}) => {
  preventCaching(res)
  const conversationId = parseConversationId(params?.id)

  if (conversationId === null) {
    return { notFound: true }
  }

  const user = readLoggedUser(req.cookies)

  if (!user) {
    return redirectToWelcome(locale)
  }

  const [conversationsResult, messagesResult] = await Promise.allSettled([
    getConversations(user.id),
    getMessages(conversationId),
  ])

  if (conversationsResult.status === 'rejected') {
    reportApiError('Conversations unavailable:', conversationsResult.reason)
    setUnavailable(req, res)

    return { props: { status: 'error', user } }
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
    participantName: getOtherParticipantName(conversation, user.id),
    conversations: toConversationSummaries(conversations, user.id, toLocale(locale)),
    hasHiddenConversations: rejectedConversations > 0,
  }

  if (messagesResult.status === 'rejected') {
    reportApiError('Messages unavailable:', messagesResult.reason)
    setUnavailable(req, res)

    return {
      props: {
        status: 'messages-error',
        user,
        liveUpdatesPath: getLiveUpdatesPath({ userId: user.id, locale: toLocale(locale) }),
        ...context,
      },
    }
  }

  const { messages, rejectedCount: rejectedMessages } = messagesResult.value

  if (rejectedMessages > 0) {
    console.warn('Malformed messages hidden:', rejectedMessages)
  }

  return {
    props: {
      status: 'success',
      user,
      liveUpdatesPath: getLiveUpdatesPath({ userId: user.id, locale: toLocale(locale), conversationId }),
      ...context,
      messages: toDisplayedMessages(messages, user.id, toLocale(locale)),
      hasHiddenMessages: rejectedMessages > 0,
    },
  }
}

function UnavailableConversation() {
  const t = useTranslations()

  return (
    <div className="m-auto w-full max-w-2xl px-4 py-6 md:px-6">
      <StatusMessage
        variant="error"
        title={t.conversation.unavailableTitle}
        description={t.conversation.unavailableDescription}
        action={
          <form method="get">
            <Button type="submit">{t.common.retry}</Button>
          </form>
        }
      />
    </div>
  )
}

function Conversation({
  userId,
  conversationId,
  participantName,
  messages,
  hasHiddenMessages,
}: { userId: number } & Pick<ConversationContext, 'conversationId' | 'participantName'> & MessagesContext) {
  const locale = useLocale()
  const t = useTranslations()
  const [sentMessages, setSentMessages] = useState<SentMessage[]>([])
  const showLastMessage = useShowLastMessage()
  const { unsentMessages, keepUnsentMessage, forgetUnsentMessage } = useUnsentMessages()
  const allMessages = addSentMessages(messages, sentMessages, locale)

  const handleSend = async (body: string) => {
    const result = await sendMessage(userId, conversationId, body)

    if (!result.ok) {
      return result.failure
    }

    setSentMessages((current) => [...current, result.message])
    showLastMessage(conversationId, result.message.dateTime)

    return null
  }

  return (
    <>
      <ConversationHeader
        title={participantName}
        hasAvatar
        lastMessage={allMessages.at(-1)}
        action={allMessages.length > 0 && <ListenButton messages={allMessages} participantName={participantName} />}
      />
      {hasHiddenMessages && (
        <p className="px-4 pt-4 text-sm text-muted md:px-6">{t.messages.someHidden}</p>
      )}
      {allMessages.length > 0 ? (
        <MessageList messages={allMessages} participantName={participantName} />
      ) : (
        <div className="flex min-h-48 flex-1 overflow-y-auto">
          <div className="m-auto w-full max-w-2xl px-4 py-6 md:px-6">
            <StatusMessage
              variant="empty"
              title={t.messages.emptyTitle}
              description={t.messages.emptyDescription(participantName)}
            />
          </div>
        </div>
      )}
      <ReceivedMessages messages={allMessages} participantName={participantName} />
      <MessageForm
        participantName={participantName}
        onSend={handleSend}
        onLeaveUnsent={(body, failure) => keepUnsentMessage({ conversationId, participantName, body, failure })}
        unsentMessage={unsentMessages.find((message) => message.conversationId === conversationId)}
        onRestore={forgetUnsentMessage}
      />
    </>
  )
}

function ConversationContent(props: ConversationPageProps) {
  const t = useTranslations()

  if (props.status === 'error') {
    return (
      <SinglePanel>
        <ConversationHeader title={t.conversation.title} />
        <UnavailableConversation />
      </SinglePanel>
    )
  }

  if (props.status === 'messages-error') {
    return (
      <>
        <ConversationHeader title={props.participantName} hasAvatar />
        <UnavailableConversation />
      </>
    )
  }

  return (
    <Conversation
      userId={props.user.id}
      conversationId={props.conversationId}
      participantName={props.participantName}
      messages={props.messages}
      hasHiddenMessages={props.hasHiddenMessages}
    />
  )
}

ConversationPage.hasOwnMobileHeader = true

export default function ConversationPage(props: ConversationPageProps) {
  const { conversation: t } = useTranslations()
  const title = props.status === 'error' ? t.title : t.titleWith(props.participantName)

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
