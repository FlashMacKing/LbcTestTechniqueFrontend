import Head from 'next/head'
import Link from 'next/link'
import { Button } from '@/shared/ui/Button'

// Shown when the server or the page itself crashes. Next.js also builds the static 500 page from it
export default function ErrorPage() {
  return (
    <>
      <Head>
        <title>Un problème est survenu - leboncoin</title>
      </Head>

      <main className="mx-auto w-full max-w-2xl px-4 py-6">
        <h1 className="mb-2 text-2xl font-bold">Un problème est survenu</h1>
        <p className="mb-6 text-muted">La page n’a pas pu s’afficher. Réessayez dans quelques instants.</p>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <form method="get">
            <Button type="submit">Réessayer</Button>
          </form>
          <Link
            href="/"
            className="inline-flex min-h-11 items-center font-semibold text-brand-strong underline hover:text-brand-stronger"
          >
            Retour à mes conversations
          </Link>
        </div>
      </main>
    </>
  )
}
