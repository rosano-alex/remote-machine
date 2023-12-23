import type { ReactNode } from 'react'

interface Props {
  children: ReactNode
  tone?: 'mustard' | 'cream' | 'ink'
  className?: string
}

export function CaptionBox({ children, tone = 'mustard', className = '' }: Props) {
  return <p className={`caption caption--${tone} ${className}`}>{children}</p>
}
