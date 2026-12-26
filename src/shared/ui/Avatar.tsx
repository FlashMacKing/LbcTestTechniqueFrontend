interface AvatarProps {
  name: string
}

// Hidden from screen readers: the name is always displayed next to it
export function Avatar({ name }: AvatarProps) {
  const initial = Array.from(name.trim())[0]?.toUpperCase() ?? '?'

  return (
    <span
      aria-hidden="true"
      className="flex size-11 shrink-0 items-center justify-center rounded-full bg-brand-soft text-lg font-semibold text-brand-strong"
    >
      {initial}
    </span>
  )
}
