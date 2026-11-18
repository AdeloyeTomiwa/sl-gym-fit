import { Link } from 'react-router-dom'
import type { CSSProperties } from 'react'
import {
  Badge,
  Card,
  CardTitle,
  EmptyState,
  ErrorState,
  LoadingState,
  Text,
} from '../../components/ui'
import { usePlatformOverview } from '../../hooks/use-platform-overview'
import { formatNaira } from '../../utils/currency'
import type { PlatformOverview } from '../../types/platform'

function RevenueChart({
  points,
}: {
  points: PlatformOverview['revenue_trend']
}) {
  const max = Math.max(...points.map((point) => point.amount_kobo), 1)
  return (
    <div
      aria-label="Six month revenue chart"
      className="mt-7 flex h-64 items-end gap-2 sm:gap-4"
      role="img"
    >
      {points.map((point) => {
        const height = Math.max(4, (point.amount_kobo / max) * 100)
        return (
          <div
            className="flex min-w-0 flex-1 flex-col items-center gap-2"
            key={point.month}
          >
            <span className="hidden text-[.65rem] font-semibold text-slate-500 sm:block">
              {formatNaira(point.amount_kobo / 100)}
            </span>
            <div className="flex h-40 w-full items-end overflow-hidden rounded-t-lg bg-violet-50">
              <div
                className="w-full rounded-t-lg bg-[#6d18b5]"
                style={{ height: `${height}%` }}
              />
            </div>
            <span className="max-w-full truncate text-[.62rem] text-slate-500">
              {point.month.replace(/\s\d{4}/, '')}
            </span>
          </div>
        )
      })}
    </div>
  )
}

function BranchActivityChart({
  branches,
}: {
  branches: PlatformOverview['branches']
}) {
  const max = Math.max(
    ...branches.map((branch) => branch.attendance_this_month),
    1,
  )
  return (
    <div
      aria-label="Branch attendance chart"
      className="mt-6 space-y-5"
      role="img"
    >
      {branches.map((branch) => (
        <div key={branch.id}>
          <div className="mb-2 flex items-center justify-between gap-4 text-sm">
            <span className="truncate font-semibold">{branch.name}</span>
            <span className="text-slate-500">
              {branch.attendance_this_month} visits
            </span>
          </div>
          <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-[#6d18b5]"
              style={{
                width: `${Math.max(3, (branch.attendance_this_month / max) * 100)}%`,
              }}
            />
          </div>
        </div>
      ))}
    </div>
  )
}

const metricCards = (data: PlatformOverview) =>
  [
    [
      'Total members',
      data.metrics.total_members.toLocaleString(),
      'All registered members',
      '#f2e8ff',
    ],
    [
      'Active memberships',
      data.metrics.active_memberships.toLocaleString(),
      'Currently permitted access',
      '#e5f8ef',
    ],
    [
      'Monthly revenue',
      formatNaira(data.metrics.monthly_revenue_kobo / 100),
      'Verified payments this month',
      '#fff6d8',
    ],
    [
      'Attendance today',
      data.metrics.attendance_today.toLocaleString(),
      `${data.metrics.attendance_this_month} visits this month`,
      '#e8f1ff',
    ],
  ] as const

export function HomePage() {
  const { data, isLoading, isError } = usePlatformOverview()
  if (isLoading)
    return (
      <LoadingState
        message="Syncing branch, class, and billing signals..."
        title="Loading Command Center"
      />
    )
  if (isError || !data)
    return (
      <ErrorState
        message="Could not load the gym overview right now."
        title="Dashboard Unavailable"
      />
    )

  const urgentCount =
    data.metrics.payment_failures + data.metrics.pending_freeze_requests
  return (
    <div className="space-y-6 pb-8">
      <div className="dashboard-page-heading">
        <div>
          <Text tone="eyebrow">Live operations</Text>
          <h1>Administration dashboard</h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-500">
            A real-time view of memberships, revenue, attendance and branch
            performance.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold shadow-sm"
            to="/reports"
          >
            View reports
          </Link>
          <Link
            className="rounded-xl bg-[#5b118f] px-4 py-2 text-sm font-semibold text-white shadow-sm"
            to="/members"
          >
            Manage members
          </Link>
        </div>
      </div>

      <section
        className={`dashboard-panel overflow-hidden border-l-4 ${urgentCount ? 'border-l-amber-500' : 'border-l-emerald-500'}`}
      >
        <div className="grid gap-4 p-5 lg:grid-cols-[1fr_auto] lg:items-center">
          <div className="flex gap-4">
            <span
              className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl font-bold ${urgentCount ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'}`}
            >
              {urgentCount ? '!' : '✓'}
            </span>
            <div>
              <p className="font-semibold">
                {urgentCount
                  ? 'Operations require attention'
                  : 'All operational signals are healthy'}
              </p>
              <p className="mt-1 text-sm text-slate-500">
                {urgentCount
                  ? `${data.metrics.pending_freeze_requests} freeze requests and ${data.metrics.payment_failures} payment failures need review.`
                  : 'No failed payments or pending freeze requests require immediate action.'}
              </p>
            </div>
          </div>
          <p className="text-xs text-slate-400">
            Updated {new Date(data.generated_at).toLocaleString('en-NG')}
          </p>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {metricCards(data).map(([label, value, detail, tint]) => (
          <article
            className="dashboard-metric-card"
            key={label}
            style={{ '--metric-tint': tint } as CSSProperties}
          >
            <span>{label}</span>
            <strong>{value}</strong>
            <small>{detail}</small>
          </article>
        ))}
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.45fr_.8fr]">
        <Card className="dashboard-panel">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <Text tone="eyebrow">Revenue trend</Text>
              <CardTitle className="mt-2">Six-month performance</CardTitle>
            </div>
            <div className="text-right">
              <p className="text-lg font-bold text-violet-900">
                {formatNaira(data.metrics.revenue_kobo / 100)}
              </p>
              <p className="text-xs text-slate-400">
                All-time verified revenue
              </p>
            </div>
          </div>
          {data.revenue_trend?.length ? (
            <RevenueChart points={data.revenue_trend} />
          ) : (
            <EmptyState
              title="No revenue trend yet"
              message="Verified payments will build this chart."
            />
          )}
        </Card>
        <Card className="dashboard-panel">
          <Text tone="eyebrow">Branch activity</Text>
          <CardTitle className="mt-2">Visits this month</CardTitle>
          {data.branches.length ? (
            <BranchActivityChart branches={data.branches} />
          ) : (
            <EmptyState
              title="No branch activity"
              message="Attendance will appear after member check-ins."
            />
          )}
        </Card>
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.35fr_.65fr]">
        <Card className="dashboard-panel">
          <div className="flex items-center justify-between gap-4">
            <div>
              <Text tone="eyebrow">Locations</Text>
              <CardTitle className="mt-2">Branch performance</CardTitle>
            </div>
            <Link
              className="text-sm font-semibold text-violet-800"
              to="/admin/branches"
            >
              Manage branches
            </Link>
          </div>
          {data.branches.length ? (
            <div className="mt-5 overflow-x-auto">
              <table className="w-full min-w-[650px] text-left text-sm">
                <thead>
                  <tr>
                    <th>Branch</th>
                    <th>Members</th>
                    <th>Visits</th>
                    <th>Revenue</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {data.branches.map((branch) => (
                    <tr className="border-b border-slate-100" key={branch.id}>
                      <td className="font-semibold">
                        {branch.name}
                        <span className="block text-xs font-normal text-slate-500">
                          {branch.city}
                        </span>
                      </td>
                      <td>{branch.active_members}</td>
                      <td>{branch.attendance_this_month}</td>
                      <td>{formatNaira(branch.monthly_revenue_kobo / 100)}</td>
                      <td>
                        <Badge
                          variant={
                            branch.status === 'active' ? 'success' : 'neutral'
                          }
                        >
                          {branch.status}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState
              title="No branches"
              message="Branch performance will appear when branches are configured."
            />
          )}
        </Card>
        <Card className="dashboard-panel">
          <Text tone="eyebrow">Schedule</Text>
          <CardTitle className="mt-2">Upcoming classes</CardTitle>
          {data.upcoming_classes.length ? (
            <ul className="mt-4 divide-y divide-slate-100">
              {data.upcoming_classes.map((item) => (
                <li className="py-4" key={item.id}>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold">{item.title}</p>
                      <p className="mt-1 text-xs text-slate-500">
                        {item.branch_name} ·{' '}
                        {new Date(item.start_time).toLocaleString('en-NG')}
                      </p>
                    </div>
                    <Badge variant="neutral">
                      {item.confirmed}/{item.capacity}
                    </Badge>
                  </div>
                  <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-violet-700"
                      style={{
                        width: `${Math.min(100, (item.confirmed / Math.max(item.capacity, 1)) * 100)}%`,
                      }}
                    />
                  </div>
                  {item.waitlisted > 0 && (
                    <p className="mt-2 text-xs text-amber-700">
                      {item.waitlisted} member(s) waiting
                    </p>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              title="No upcoming classes"
              message="Scheduled classes will appear here."
            />
          )}
        </Card>
      </section>
    </div>
  )
}
