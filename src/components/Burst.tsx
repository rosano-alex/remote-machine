import type { Stat } from '../data/resume'

interface Props {
  stat: Stat
  className?: string
}

/** A starburst callout, the kind a 1960s cover used for "NOW 12¢". */
export function Burst({ stat, className = '' }: Props) {
  return (
    <div className={`burst ${className}`} role="group" aria-label={`${stat.value}, ${stat.label}`}>
      <div className="burst__shape" aria-hidden="true" />
      <div className="burst__text">
        <strong>{stat.value}</strong>
        <span>{stat.label}</span>
      </div>
    </div>
  )
}
