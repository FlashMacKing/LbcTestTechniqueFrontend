import Head from 'next/head'
import Link from 'next/link'

export default function NotFoundPage() {
  return (
    <>
      <Head>
        <title>Page introuvable - leboncoin</title>
      </Head>

      <main className="mx-auto w-full max-w-2xl px-4 py-6">
        <h1 className="mb-2 text-2xl font-bold">Page introuvable</h1>
        <p className="text-muted">Cette page n’existe pas ou n’est plus disponible.</p>
        <Link
          href="/"
          className="mt-4 inline-flex min-h-11 items-center font-semibold text-brand-strong underline hover:text-brand-stronger"
        >
          Retour à mes conversations
        </Link>
      </main>
    </>
  )
}
