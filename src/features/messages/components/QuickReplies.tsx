import { Button } from '@/shared/ui/Button'

interface QuickRepliesProps {
  isDisabled: boolean
  onSelect: (text: string) => void
}

const replies: { text: string; label: string; shortLabel?: string }[] = [
  { text: 'Oui, toujours disponible.', label: 'Oui, toujours disponible', shortLabel: 'Toujours disponible' },
  { text: 'Quand pouvez-vous passer\u00a0?', label: 'Quand pouvez-vous passer\u00a0?', shortLabel: 'Quand passer\u00a0?' },
  { text: 'Merci, bonne journée\u00a0!', label: 'Merci, bonne journée\u00a0!' },
]

// Fills the field without sending anything. The comfort menu can hide them, and so does a screen with little height
export function QuickReplies({ isDisabled, onSelect }: QuickRepliesProps) {
  return (
    <div
      role="group"
      aria-label="Réponses rapides, à relire avant l’envoi"
      className="flex flex-wrap gap-2 quick-replies-off:hidden [@media(max-height:34rem)]:hidden"
    >
      {replies.map(({ text, label, shortLabel }) => (
        // On a narrow screen, only the replies that have a short label
        <div key={text} className={shortLabel ? 'contents' : 'hidden lg:contents'}>
          <Button variant="suggestion" disabled={isDisabled} onClick={() => onSelect(text)}>
            <span className="max-lg:hidden">{label}</span>
            <span className="lg:hidden">{shortLabel}</span>
          </Button>
        </div>
      ))}
    </div>
  )
}
