import Link from 'next/link'
import type { ReactNode } from 'react'
import { buttonClass } from './Button'

interface ButtonLinkProps {
  href: string
  children: ReactNode
}

export function ButtonLink({ href, children }: ButtonLinkProps) {
  return (
    <Link href={href} className={buttonClass}>
      {children}
    </Link>
  )
}
