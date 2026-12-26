import Image from 'next/image'
import Link from 'next/link'
import logo from '@/assets/lbc-logo.webp'
import { ComfortMenu } from './ComfortMenu'

interface HeaderProps {
  // On a phone, an open conversation has its own bar and takes the whole screen
  isHiddenOnMobile: boolean
}

export function Header({ isHiddenOnMobile }: HeaderProps) {
  return (
    // Invisible and not display none, which would also hide the comfort menu if it is open when the window gets
    // narrow (phone turned, zoom) and leave the page blocked behind it
    <header
      className={`shrink-0 border-b border-line bg-white ${isHiddenOnMobile ? 'max-md:invisible max-md:absolute' : ''}`}
    >
      <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-4 px-3 py-2.5 md:px-6">
        <Link href="/" className="inline-flex min-h-12 items-center rounded-lg px-2">
          <Image src={logo} alt="leboncoin, accueil" width={141} height={44} priority className="h-11 w-auto" />
        </Link>
        <ComfortMenu />
      </div>
    </header>
  )
}
