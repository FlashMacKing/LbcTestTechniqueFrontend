import type { ReactNode } from 'react'

interface SinglePanelProps {
  children: ReactNode
}

// A screen that normally has the list on its left, when that list could not be loaded
export function SinglePanel({ children }: SinglePanelProps) {
  return (
    <main className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col md:px-6 md:pt-4 md:pb-5">
      <div className="flex flex-1 flex-col border-line bg-white md:rounded-2xl md:border">{children}</div>
    </main>
  )
}
