import type { ComponentProps } from 'react'

type ButtonProps = Omit<ComponentProps<'button'>, 'className'>

// The transparent border becomes visible in high contrast mode, where backgrounds are removed
export const buttonClass =
  'inline-flex min-h-11 cursor-pointer items-center justify-center rounded-full border border-transparent bg-brand-strong px-6 py-2 font-semibold text-white transition-[background-color] hover:bg-brand-stronger disabled:cursor-default disabled:opacity-60 aria-disabled:cursor-default aria-disabled:bg-muted'

export function Button({ type = 'button', ...props }: ButtonProps) {
  return <button {...props} type={type} className={buttonClass} />
}
