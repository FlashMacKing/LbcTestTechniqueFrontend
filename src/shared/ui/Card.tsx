import Link from 'next/link'
import type { ReactNode } from 'react'

interface CardProps {
  children: ReactNode
  href?: string
}

const surface = 'rounded-2xl border border-line bg-white p-4'

export function Card({ children, href }: CardProps) {
  if (href) {
    return (
      <Link href={href} className={`block hover:border-brand-strong ${surface}`}>
        {children}
      </Link>
    )
  }

  return <div className={surface}>{children}</div>
}
