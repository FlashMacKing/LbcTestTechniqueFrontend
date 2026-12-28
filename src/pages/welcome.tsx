import type { GetServerSideProps } from 'next'
import Head from 'next/head'
import type { ReactNode } from 'react'
import { WelcomeForm } from '@/features/users/components/WelcomeForm'
import { getUsers } from '@/features/users/data/getUsers'
import { readLoggedUser } from '@/features/users/data/loggedUser'
import type { UserSummary } from '@/features/users/domain/user'
import { reportApiError } from '@/shared/api'
import { useTranslations } from '@/shared/i18n/LocaleContext'
import { preventCaching, setUnavailable } from '@/shared/pageResponse'
import { Button } from '@/shared/ui/Button'
import { Card } from '@/shared/ui/Card'
import { WarningIcon } from '@/shared/ui/icons'
import { StatusMessage } from '@/shared/ui/StatusMessage'

type WelcomePageProps =
  | { status: 'success'; users: UserSummary[]; currentUserId: number | null; hasFailed: boolean }
  | { status: 'error' }

export const getServerSideProps: GetServerSideProps<WelcomePageProps> = async ({ req, res, query }) => {
  preventCaching(res)

  try {
    const { users, rejectedCount } = await getUsers()

    if (rejectedCount > 0) {
      console.warn('Malformed users hidden:', rejectedCount)
    }

    return {
      props: {
        status: 'success',
        users,
        currentUserId: readLoggedUser(req.cookies)?.id ?? null,
        // Set by /api/session
        hasFailed: query.error !== undefined,
      },
    }
  } catch (error) {
    reportApiError('Users unavailable:', error)
    setUnavailable(req, res)

    return { props: { status: 'error' } }
  }
}

function Choice(props: WelcomePageProps) {
  const { common, userPicker, welcome: t } = useTranslations()

  if (props.status === 'error') {
    return (
      <Card>
        <StatusMessage
          variant="error"
          title={userPicker.unavailableTitle}
          description={t.unavailableDescription}
          action={
            <form method="get">
              <Button type="submit">{common.retry}</Button>
            </form>
          }
        />
      </Card>
    )
  }

  if (props.users.length === 0) {
    return (
      <Card>
        <StatusMessage variant="empty" title={userPicker.emptyTitle} description={t.emptyDescription} />
      </Card>
    )
  }

  return (
    <>
      {props.hasFailed && (
        <div role="alert" className="flex items-center gap-3 rounded-2xl border-2 border-danger bg-danger-soft px-4 py-3 text-left">
          <span className="text-danger">
            <WarningIcon />
          </span>
          <p className="font-bold">{t.failed}</p>
        </div>
      )}
      <WelcomeForm users={props.users} currentUserId={props.currentUserId ?? undefined} />
    </>
  )
}

// A message received: the page is the first conversation of the visitor
function Bubble({ children }: { children: ReactNode }) {
  return (
    <div className="w-fit max-w-full rounded-[28px] rounded-tl-sm border-2 border-line bg-white px-5 py-4 md:px-8 md:py-6">
      {children}
    </div>
  )
}

export default function WelcomePage(props: WelcomePageProps) {
  const { welcome: t } = useTranslations()

  return (
    <>
      <Head>
        <title>{`${t.pageTitle} - leboncoin`}</title>
        <meta name="description" content={t.pageDescription} />
      </Head>

      <main className="m-auto flex w-full max-w-3xl flex-col items-center gap-7 px-4 py-8 text-center md:gap-9 md:py-10">
        <Bubble>
          <h1 className="text-[clamp(1.7rem,1.1rem+3vw,2.9rem)] leading-[1.1] font-extrabold text-balance">
            {t.greeting} <span className="inline-block">{t.question}</span>
          </h1>
          <p className="mt-3 text-lg text-balance text-muted md:mt-4">{t.introduction}</p>
        </Bubble>
        <Choice {...props} />
        <div className="flex max-w-[60ch] flex-col gap-1.5 text-sm text-balance text-muted">
          <p>{t.noPassword}</p>
          <p>{t.twoPeople}</p>
        </div>
      </main>
    </>
  )
}
