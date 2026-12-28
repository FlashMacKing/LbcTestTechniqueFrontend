import Image from 'next/image'
import Link from 'next/link'
import logo from '@/assets/lbc-logo.webp'
import { useTranslations } from '../i18n/LocaleContext'
import { Avatar } from './Avatar'
import { ComfortMenu } from './ComfortMenu'
import { LanguageLink } from './LanguageLink'

interface HeaderProps {
  // On a phone, an open conversation has its own bar and takes the whole screen
  isHiddenOnMobile: boolean
  // The current page, without its language
  path: string
  // The person whose conversations are displayed
  userName?: string
}

export function Header({ isHiddenOnMobile, path, userName }: HeaderProps) {
  const t = useTranslations()

  return (
    // Invisible and not display none, which would also hide the comfort menu if it is open when the window gets
    // narrow (phone turned, zoom) and leave the page blocked behind it
    <header
      className={`shrink-0 border-b border-line bg-white ${isHiddenOnMobile ? 'max-md:invisible max-md:absolute' : ''}`}
    >
      <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-4 px-3 py-2.5 md:px-6">
        <Link href="/" className="inline-flex min-h-12 items-center rounded-lg px-2">
          <Image src={logo} alt={t.common.homeLink} width={141} height={44} priority className="h-11 w-auto object-contain" />
        </Link>
        <div className="flex items-center md:gap-2">
          <LanguageLink path={path} />
          <ComfortMenu />
          {userName && (
            <Link
              href="/welcome"
              title={`${userName} (${t.welcome.changeUser})`}
              className="inline-flex min-h-12 items-center gap-2.5 rounded-[28px] underline-offset-4 hover:underline max-md:ml-1"
            >
              <Avatar name={userName} />
              <span className="line-clamp-1 max-w-40 font-bold wrap-anywhere max-md:sr-only">{userName}</span>
              <span className="sr-only">({t.welcome.changeUser})</span>
            </Link>
          )}
        </div>
      </div>
    </header>
  )
}
