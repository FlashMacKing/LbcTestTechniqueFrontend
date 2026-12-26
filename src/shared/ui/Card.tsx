import type { ReactNode } from 'react'

interface CardProps {
  children: ReactNode
}

export function Card({ children }: CardProps) {
  return <div className="rounded-2xl border border-line bg-white p-4">{children}</div>
}
