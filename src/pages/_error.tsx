import Head from 'next/head'
import Link from 'next/link'
import { useTranslations } from '@/shared/i18n/LocaleContext'
import { Button } from '@/shared/ui/Button'
import { Card } from '@/shared/ui/Card'

// Shown when the server or the page itself crashes. Next.js also builds the static 500 page from it
export default function ErrorPage() {
  const t = useTranslations()

  return (
    <>
      <Head>
        <title>{`${t.errorPage.title} - leboncoin`}</title>
      </Head>

      <main className="mx-auto w-full max-w-2xl px-4 py-6">
        <Card>
          <h1 className="mb-2 text-2xl font-extrabold">{t.errorPage.title}</h1>
          <p className="mb-6 text-muted">{t.errorPage.description}</p>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <form method="get">
              <Button type="submit">{t.common.retry}</Button>
            </form>
            <Link
              href="/"
              className="inline-flex min-h-12 items-center font-bold text-action underline underline-offset-4 hover:text-action-strong"
            >
              {t.common.backToConversations}
            </Link>
          </div>
        </Card>
      </main>
    </>
  )
}
