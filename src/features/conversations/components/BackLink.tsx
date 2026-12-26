import Link from 'next/link'
import { useTranslations } from '@/shared/i18n/LocaleContext'
import { iconButtonClass } from '@/shared/ui/Button'
import { BackIcon } from '@/shared/ui/icons'

// On a phone only: elsewhere, the list is always visible
export function BackLink() {
  const t = useTranslations()

  return (
    <Link href="/" className={`${iconButtonClass} md:hidden`}>
      <BackIcon />
      <span className="sr-only">{t.common.backToConversations}</span>
    </Link>
  )
}
