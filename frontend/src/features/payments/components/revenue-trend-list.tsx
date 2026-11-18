import { formatNaira } from '../../../utils/currency'
import type { PlatformOverview } from '../../../types/platform'

type RevenueTrendListProps = {
  revenueTrend: PlatformOverview['revenue_trend']
}

export function RevenueTrendList({ revenueTrend }: RevenueTrendListProps) {
  return (
    <ul className="mt-4 grid gap-3 md:grid-cols-2">
      {revenueTrend.map((point) => (
        <li
          className="rounded-2xl border border-slate-100 bg-slate-50/80 p-4 dark:border-slate-700 dark:bg-slate-800/60"
          key={point.month}
        >
          <p className="text-xs uppercase tracking-[0.1em] text-slate-500">
            {point.month}
          </p>
          <p className="mt-2 text-lg font-semibold text-slate-900 dark:text-slate-100">
            {formatNaira(point.amount_kobo / 100)}
          </p>
        </li>
      ))}
    </ul>
  )
}
