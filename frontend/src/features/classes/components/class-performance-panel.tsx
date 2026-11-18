import type { PlatformOverview } from '../../../lib/platform-data'

type ClassPerformancePanelProps = {
  classPerformance: PlatformOverview['classPerformance']
}

export function ClassPerformancePanel({
  classPerformance,
}: ClassPerformancePanelProps) {
  return (
    <article className="rounded-3xl border border-slate-200 bg-white/80 p-6 shadow-sm dark:border-slate-700 dark:bg-slate-900/70">
      <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
        Class Performance
      </h2>
      <ul className="mt-4 space-y-3">
        {classPerformance.map((item) => (
          <li
            className="rounded-2xl border border-slate-100 bg-slate-50/80 p-4 dark:border-slate-700 dark:bg-slate-800/60"
            key={item.classId}
          >
            <p className="font-medium text-slate-900 dark:text-slate-100">
              {item.className}
            </p>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
              {item.averageAttendance} avg attendees | Waitlist {item.waitlist}
            </p>
          </li>
        ))}
      </ul>
    </article>
  )
}
