import type { ComponentProps } from 'react'

interface ButtonProps extends Omit<ComponentProps<'button'>, 'className'> {
  variant?: keyof typeof variantClasses
}

const baseClass =
  'inline-flex cursor-pointer items-center justify-center border-2 text-center transition-[background-color] disabled:cursor-default disabled:opacity-60 aria-disabled:cursor-default'

const mainClass = 'border-edge bg-action text-white hover:bg-action-strong aria-disabled:bg-muted'
const secondaryClass = 'border-control bg-white text-ink hover:bg-soft'

const variantClasses = {
  main: `min-h-12 gap-2.5 rounded-[28px] px-6 py-2 font-bold ${mainClass}`,
  // Only its icon on a phone
  compact: `min-h-12 shrink-0 gap-2.5 rounded-[28px] font-bold max-md:size-12 md:px-5 md:py-2 ${secondaryClass}`,
  suggestion: `min-h-11 rounded-[28px] px-4 py-1.5 text-sm font-semibold ${secondaryClass}`,
}

export const buttonClass = `${baseClass} ${variantClasses.main}`

// Round, for an icon alone
export const iconButtonClass = `${baseClass} size-12 shrink-0 rounded-full border-edge text-ink hover:bg-soft`
export const mainIconButtonClass = `${baseClass} size-12 shrink-0 rounded-full ${mainClass}`

export function Button({ type = 'button', variant = 'main', ...props }: ButtonProps) {
  return <button {...props} type={type} className={`${baseClass} ${variantClasses[variant]}`} />
}
