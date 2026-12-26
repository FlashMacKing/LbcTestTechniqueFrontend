// Spares keyboard users the rest of the list. Visible on focus only, inside a "relative" parent
export function ConversationShortcut() {
  return (
    <a
      href="#conversation-title"
      className="sr-only rounded-full bg-white text-sm font-semibold text-brand-strong focus:not-sr-only focus:absolute focus:inset-y-1 focus:right-1 focus:flex focus:items-center focus:px-5"
    >
      Aller à la conversation
    </a>
  )
}
