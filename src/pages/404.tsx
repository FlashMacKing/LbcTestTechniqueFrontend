import Head from 'next/head'
import Link from 'next/link'
import { Card } from '@/shared/ui/Card'

export default function NotFoundPage() {
  return (
    <>
      <Head>
        <title>Page introuvable - leboncoin</title>
      </Head>

      <main className="mx-auto w-full max-w-2xl px-4 py-6">
        <Card>
          <h1 className="mb-2 text-2xl font-extrabold">Page introuvable</h1>
          <p className="text-muted">Cette page n’existe pas ou n’est plus disponible.</p>
          <Link
            href="/"
            className="mt-4 inline-flex min-h-12 items-center font-bold text-action underline underline-offset-4 hover:text-action-strong"
          >
            Retour à mes conversations
          </Link>
        </Card>
      </main>
    </>
  )
}
