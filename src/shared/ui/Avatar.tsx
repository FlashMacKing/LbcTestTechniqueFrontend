interface AvatarProps {
  name: string
}

const colorClasses = [
  'bg-avatar-orange text-avatar-orange-ink',
  'bg-avatar-blue text-avatar-blue-ink',
  'bg-avatar-green text-avatar-green-ink',
  'bg-avatar-purple text-avatar-purple-ink',
]

// The same person always gets the same colour. It only decorates: the name is what identifies them
const getColorClass = (name: string): string => {
  // Any two numbers would do: these ones spread the names over the four colours
  const hash = Array.from(name).reduce((total, character) => (total * 914 + (character.codePointAt(0) ?? 0)) % 1009, 0)

  return colorClasses[hash % colorClasses.length]
}

// Hidden from screen readers: the name is always displayed next to it
export function Avatar({ name }: AvatarProps) {
  const initial = Array.from(name.trim())[0]?.toUpperCase() ?? '?'

  return (
    <span
      aria-hidden="true"
      className={`flex size-12 shrink-0 items-center justify-center rounded-full border-2 border-edge text-[20px] font-extrabold md:size-13 ${getColorClass(name)}`}
    >
      {initial}
    </span>
  )
}
