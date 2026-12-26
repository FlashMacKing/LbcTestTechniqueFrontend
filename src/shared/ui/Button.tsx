import type { ComponentProps } from 'react'

type ButtonProps = Omit<ComponentProps<'button'>, 'className'>

export function Button({ type = 'button', ...props }: ButtonProps) {
  return (
    // The transparent border becomes visible in high contrast mode, where backgrounds are removed
    <button
      {...props}
      type={type}
      className="min-h-11 cursor-pointer rounded-full border border-transparent bg-brand-strong px-6 py-2 font-semibold text-white transition-[background-color] hover:bg-brand-stronger"
    />
  )
}
