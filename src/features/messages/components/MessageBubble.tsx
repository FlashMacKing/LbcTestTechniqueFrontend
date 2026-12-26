import { useTranslations } from '@/shared/i18n/LocaleContext'
import { CheckIcon } from '@/shared/ui/icons'

interface MessageBubbleProps {
  author: string
  isMine: boolean
  isLast: boolean
  body: string
  dateTime: string
  timeLabel: string
}

export function MessageBubble({ author, isMine, isLast, body, dateTime, timeLabel }: MessageBubbleProps) {
  const t = useTranslations()

  return (
    <li className={`flex flex-col gap-1.5 ${isMine ? 'items-end' : 'items-start'}`}>
      <p className="max-w-full text-sm text-muted wrap-anywhere">
        <strong>{author}</strong>, <time dateTime={dateTime}>{timeLabel}</time>
      </p>
      {/* Written in French, whatever the language of the app: a screen reader needs it to choose its voice */}
      <p
        lang="fr"
        className={`max-w-[90%] rounded-[20px] border-2 border-edge px-4.5 py-2.5 whitespace-pre-wrap wrap-anywhere md:max-w-[min(34em,86%)] ${
          isMine ? 'rounded-br-sm bg-mine text-white' : 'rounded-tl-sm bg-soft'
        }`}
      >
        {body}
      </p>
      {isMine && isLast && (
        <p className="flex items-center gap-1.5 text-sm text-muted">
          <CheckIcon />
          {t.messages.sent}
        </p>
      )}
    </li>
  )
}
