import Head from 'next/head'
import Link from 'next/link'
import { useTranslations } from '@/shared/i18n/LocaleContext'
import { Card } from '@/shared/ui/Card'

export default function NotFoundPage() {
  const t = useTranslations()

  return (
    <>
      <Head>
        <title>{`${t.notFoundPage.title} - leboncoin`}</title>
      </Head>

      <main className="mx-auto w-full max-w-2xl px-4 py-6">
        <Card>
          <h1 className="mb-2 text-2xl font-extrabold">{t.notFoundPage.title}</h1>
          <p className="text-muted">{t.notFoundPage.description}</p>
          <Link
            href="/"
            className="mt-4 inline-flex min-h-12 items-center font-bold text-action underline underline-offset-4 hover:text-action-strong"
          >
            {t.common.backToConversations}
          </Link>
        </Card>
      </main>
    </>
  )
}
