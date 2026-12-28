import type { GetServerSideProps } from 'next'
import Head from 'next/head'
import type { ReactElement } from 'react'
import { ConversationsLayout } from '@/features/conversations/components/ConversationsLayout'
import { getConversations } from '@/features/conversations/data/getConversations'
import { toConversationSummaries, type ConversationSummary } from '@/features/conversations/domain/conversationSummary'
import { readLoggedUser } from '@/features/users/data/loggedUser'
import { reportApiError } from '@/shared/api'
import { useLocale, useTranslations } from '@/shared/i18n/LocaleContext'
import { getHomePath, toLocale } from '@/shared/i18n/locales'
import { getLiveUpdatesPath } from '@/shared/liveUpdates'
import type { AppPageProps } from '@/shared/pageProps'
import { preventCaching, redirectToWelcome, setUnavailable } from '@/shared/pageResponse'
import { Button } from '@/shared/ui/Button'
import { ButtonLink } from '@/shared/ui/ButtonLink'
import { Card } from '@/shared/ui/Card'
import { StatusMessage } from '@/shared/ui/StatusMessage'

type HomePageProps =
  | { status: 'success'; conversations: ConversationSummary[]; hasHiddenConversations: boolean }
  | { status: 'error' }

export const getServerSideProps: GetServerSideProps<HomePageProps & AppPageProps> = async ({ req, res, locale }) => {
  preventCaching(res)
  const user = readLoggedUser(req.cookies)

  if (!user) {
    return redirectToWelcome(locale)
  }

  try {
    const { conversations, rejectedCount } = await getConversations(user.id)

    if (rejectedCount > 0) {
      console.warn('Malformed conversations hidden:', rejectedCount)
    }

    return {
      props: {
        status: 'success',
        user,
        liveUpdatesPath: getLiveUpdatesPath({ userId: user.id, locale: toLocale(locale) }),
        conversations: toConversationSummaries(conversations, user.id, toLocale(locale)),
        hasHiddenConversations: rejectedCount > 0,
      },
    }
  } catch (error) {
    reportApiError('Conversations unavailable:', error)
    setUnavailable(req, res)

    return { props: { status: 'error', user } }
  }
}

function HomeContent(props: HomePageProps) {
  const locale = useLocale()
  const t = useTranslations()

  if (props.status === 'success' && props.conversations.length > 0) {
    return (
      <div className="m-auto w-full max-w-2xl px-4 py-6 md:px-6">
        <StatusMessage
          variant="empty"
          title={t.conversations.selectTitle}
          description={t.conversations.selectDescription}
        />
      </div>
    )
  }

  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-6">
      <h1 className="mb-4 text-2xl font-extrabold">{t.conversations.pageTitle}</h1>
      <Card>
        {props.status === 'error' ? (
          <StatusMessage
            variant="error"
            title={t.conversations.unavailableTitle}
            description={t.conversations.unavailableDescription}
            action={
              <form action={getHomePath(locale)} method="get">
                <Button type="submit">{t.common.retry}</Button>
              </form>
            }
          />
        ) : (
          <StatusMessage
            variant="empty"
            title={t.conversations.emptyTitle}
            description={t.conversations.emptyDescription}
            action={<ButtonLink href="/conversations/new">{t.common.newConversation}</ButtonLink>}
          />
        )}
      </Card>
    </main>
  )
}

export default function HomePage(props: HomePageProps) {
  const t = useTranslations()

  return (
    <>
      <Head>
        <title>{`${t.conversations.pageTitle} - leboncoin`}</title>
        <meta name="description" content={t.conversations.pageDescription} />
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
