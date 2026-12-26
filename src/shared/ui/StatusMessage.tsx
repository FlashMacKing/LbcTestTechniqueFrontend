import type { ReactNode } from 'react'

interface StatusMessageProps {
  variant: 'empty' | 'error'
  title: string
  description: string
  action?: ReactNode
}

export function StatusMessage({ variant, title, description, action }: StatusMessageProps) {
  return (
    <div
      role={variant === 'error' ? 'alert' : undefined}
      className="flex flex-col items-center gap-2 py-6 text-center"
    >
      <h2 className="text-xl font-extrabold">{title}</h2>
      <p className="text-balance text-muted wrap-anywhere">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}
