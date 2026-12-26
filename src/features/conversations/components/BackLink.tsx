import Link from 'next/link'
import { iconButtonClass } from '@/shared/ui/Button'
import { BackIcon } from '@/shared/ui/icons'

// On a phone only: elsewhere, the list is always visible
export function BackLink() {
  return (
    <Link href="/" className={`${iconButtonClass} md:hidden`}>
      <BackIcon />
      <span className="sr-only">Retour à mes conversations</span>
    </Link>
  )
}
