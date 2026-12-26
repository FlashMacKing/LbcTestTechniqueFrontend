// Spares keyboard users the rest of the list. Visible on focus only, inside a "relative" parent
export function ConversationShortcut() {
  return (
    <a
      href="#conversation-title"
      className="sr-only rounded-[28px] bg-action text-sm font-bold text-white focus:not-sr-only focus:absolute focus:inset-y-2 focus:right-2 focus:z-10 focus:flex focus:items-center focus:px-5"
    >
      Aller à la conversation
    </a>
  )
}
