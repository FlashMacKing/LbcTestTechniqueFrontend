import type { ReactNode } from 'react'

interface IconProps {
  width: number
  height: number
  children: ReactNode
}

// Decorative: the text next to each icon, visible or not, says what it means
function Icon({ width, height, children }: IconProps) {
  return (
    <svg
      aria-hidden="true"
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="shrink-0"
    >
      {children}
    </svg>
  )
}

export const BackIcon = () => (
  <Icon width={20} height={20}>
    <path d="M17 10H4M9 4l-6 6 6 6" />
  </Icon>
)

export const ChevronIcon = () => (
  <Icon width={9} height={16}>
    <path d="m2 2 5 6-5 6" />
  </Icon>
)

export const PlusIcon = () => (
  <Icon width={20} height={20}>
    <path d="M10 3v14M3 10h14" />
  </Icon>
)

export const CloseIcon = () => (
  <Icon width={18} height={18}>
    <path d="m3 3 12 12M15 3 3 15" />
  </Icon>
)

export const TextSizeIcon = () => (
  <Icon width={26} height={20}>
    <path d="M2 17 8 3l6 14M4.2 12h7.6M17 17l3.5-8L24 17M18.3 14h4.4" />
  </Icon>
)

export const SpeakerIcon = () => (
  <Icon width={22} height={20}>
    <path d="M2 7.5v5h4l5 4v-13l-5 4zM15 7a4 4 0 0 1 0 6M18 4a8 8 0 0 1 0 12" />
  </Icon>
)

export const StopIcon = () => (
  <Icon width={20} height={20}>
    <path d="M4 4h12v12H4z" />
  </Icon>
)

export const CheckIcon = () => (
  <Icon width={16} height={14}>
    <path d="m2 7 4 4 8-9" />
  </Icon>
)

export const WarningIcon = () => (
  <Icon width={26} height={24}>
    <path d="M13 2.5 24 21.5H2zM13 9.5v5M13 18v.1" />
  </Icon>
)
