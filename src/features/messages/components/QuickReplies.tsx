import { useTranslations } from '@/shared/i18n/LocaleContext'
import { Button } from '@/shared/ui/Button'

interface QuickRepliesProps {
  isDisabled: boolean
  onSelect: (text: string) => void
}

interface Reply {
  text: string
  label: string
  shortLabel?: string
}

// Fills the field without sending anything. The comfort menu can hide them, and so does a screen with little height
export function QuickReplies({ isDisabled, onSelect }: QuickRepliesProps) {
  const { quickReplies: t } = useTranslations()
  const replies: Reply[] = [t.available, t.visit, t.thanks]

  return (
    <div
      role="group"
      aria-label={t.label}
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
