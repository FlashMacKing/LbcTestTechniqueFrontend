import type { ReactNode } from 'react'

interface CardProps {
  children: ReactNode
}

// The white surface of the pages that have no list
export function Card({ children }: CardProps) {
  return <div className="rounded-2xl border border-line bg-white px-5 py-6 md:p-8">{children}</div>
}
