import Image from 'next/image'
import Link from 'next/link'
import logo from '@/assets/lbc-logo.webp'

export function Header() {
  return (
    <header className="border-b border-line bg-white">
      <div className="mx-auto max-w-7xl px-4 py-2">
        <Link href="/" className="inline-flex min-h-11 items-center">
          <Image src={logo} alt="leboncoin, accueil" width={128} height={40} priority className="h-10 w-auto" />
        </Link>
      </div>
    </header>
  )
}
