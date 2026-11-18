import { NavLink } from 'react-router-dom'
import { cn } from '../../utils/cn'

export type NavigationLink = {
  to: string
  label: string
}

type NavigationProps = {
  links: NavigationLink[]
  compact?: boolean
  label?: string
  onNavigate?: () => void
}

export function Navigation({
  links,
  compact = false,
  label = 'Navigation',
  onNavigate,
}: NavigationProps) {
  return (
    <nav
      aria-label={label}
      className={cn(
        'flex flex-wrap gap-2',
        compact && 'lg:flex-col lg:items-stretch',
      )}
    >
      {links.map((link) => (
        <NavLink
          end
          className={({ isActive }) =>
            cn(
              'inline-flex min-h-11 items-center rounded-full border px-3 py-2 text-xs font-semibold uppercase tracking-[0.08em] transition',
              isActive
                ? 'border-[var(--brand-purple-700)] bg-[var(--brand-purple-700)] text-white'
                : 'border-slate-300 bg-white/80 text-slate-700 hover:border-[var(--brand-purple-700)] hover:text-[var(--brand-purple-800)]',
            )
          }
          key={link.to}
          onClick={onNavigate}
          to={link.to}
        >
          {link.label}
        </NavLink>
      ))}
    </nav>
  )
}
