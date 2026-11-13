import type { SVGProps } from 'react'

type IconProps = SVGProps<SVGSVGElement>

export function PlayIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M8.4 5.2a1.2 1.2 0 0 1 1.84-1.02l9.2 6.29a1.2 1.2 0 0 1 0 1.98l-9.2 6.3A1.2 1.2 0 0 1 8.4 17.7V5.2Z" />
    </svg>
  )
}

export function PauseIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <rect x="6.2" y="4.8" width="3.9" height="14.4" rx="1.6" />
      <rect x="13.9" y="4.8" width="3.9" height="14.4" rx="1.6" />
    </svg>
  )
}

export function ResetIcon(props: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <path d="M4 5v5h5" />
      <path d="M4.6 10a7.6 7.6 0 1 0 .6-3.5" />
    </svg>
  )
}

export function VolumeOnIcon(props: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <path d="M4 9.5v5h3.2l4.3 3.4V6.1L7.2 9.5H4Z" />
      <path d="M15.2 9a4.3 4.3 0 0 1 0 6" />
      <path d="M17.8 6.7a7.4 7.4 0 0 1 0 10.6" />
    </svg>
  )
}

export function VolumeOffIcon(props: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <path d="M4 9.5v5h3.2l4.3 3.4V6.1L7.2 9.5H4Z" />
      <path d="m16 9.5 4.5 5" />
      <path d="m20.5 9.5-4.5 5" />
    </svg>
  )
}

export function CheckIcon(props: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <path d="m5 12.5 4.4 4.4L19.2 6.6" />
    </svg>
  )
}

export function SparkIcon(props: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <path d="M12 3.5c.6 4.8 2.8 7 7.5 7.5-4.7.6-6.9 2.8-7.5 7.5-.6-4.7-2.8-6.9-7.5-7.5 4.7-.5 6.9-2.7 7.5-7.5Z" />
    </svg>
  )
}
