import { useCallback, useEffect, useState } from 'react'
import type { CSSProperties } from 'react'
import { Link, useLocation } from 'react-router-dom'
import {
  Alert,
  Badge,
  Button,
  Card,
  CardTitle,
  EmptyState,
  ErrorState,
  LoadingState,
  Modal,
  Text,
} from '../../components/ui'
import { useAuth } from '../../features/auth/auth-context'
import type { Account } from '../../features/auth/auth-context'
import { fetchJson } from '../../lib/http-client'
import { formatNaira } from '../../utils/currency'

type Dashboard = {
  profile: null | {
    membership_number: string
    preferred_branch: string
    photo_url?: string | null
  }
  membership: null | {
    status: string
    plan_name: string
    home_branch: string | null
    start_date: string
    end_date: string | null
    days_remaining?: number | null
  }
  latest_payment: null | {
    reference: string
    status: string
    amount_kobo: number
  }
  attendance?: {
    total_visits: number
    visits_this_month: number
    last_check_in: string | null
  }
  upcoming_classes?: Array<{
    booking_id: number
    booking_status: string
    title: string
    trainer_name: string
    branch: string
    start_time: string
  }>
  payments?: {
    total_paid_kobo: number
    recent: Array<{ reference: string; status: string; amount_kobo: number }>
  }
  notifications?: {
    unread_count: number
    items: Array<{
      id: number
      title: string
      message: string
      created_at: string
      read_at: string | null
    }>
  }
}

const displayDate = (
  value: string | null | undefined,
  options?: Intl.DateTimeFormatOptions,
) =>
  value
    ? new Intl.DateTimeFormat(
        'en-NG',
        options ?? { dateStyle: 'medium' },
      ).format(new Date(value))
    : 'Not available'

const statusVariant = (status: string) => {
  if (['active', 'paid', 'confirmed', 'sent', 'read'].includes(status))
    return 'success'
  if (['failed', 'cancelled', 'abandoned'].includes(status)) return 'danger'
  return 'warning'
}

export function AccountPage() {
  const { user } = useAuth()
  if (user && user.role !== 'member') return <StaffAccountPage user={user} />
  return <MemberAccountPage />
}

const roleName = (role: Account['role']) =>
  ({
    super_admin: 'Super administrator',
    finance_admin: 'Finance administrator',
    branch_manager: 'Branch manager',
    trainer: 'Trainer',
    member: 'Member',
  })[role]

function StaffAccountPage({ user }: { user: Account }) {
  const shortcuts: Partial<
    Record<Account['role'], Array<[string, string, string]>>
  > = {
    super_admin: [
      [
        '/operations',
        'Operations overview',
        'Open live metrics and performance charts',
      ],
      ['/members', 'Member administration', 'Review member records and access'],
      [
        '/admin/audit-logs',
        'Audit logs',
        'Inspect sensitive administrative activity',
      ],
    ],
    finance_admin: [
      [
        '/billing',
        'Finance workspace',
        'Review transactions, invoices and refunds',
      ],
      [
        '/reports',
        'Financial reports',
        'Open live revenue and payment reports',
      ],
    ],
    branch_manager: [
      ['/admin/branches', 'Branch workspace', 'Manage your assigned location'],
      [
        '/admin/attendance',
        'Attendance',
        'Review check-ins and branch activity',
      ],
      ['/admin/classes', 'Class schedule', 'Manage classes and capacity'],
    ],
    trainer: [
      [
        '/trainer',
        'Trainer workspace',
        'Manage availability and member sessions',
      ],
    ],
  }
  return (
    <div className="space-y-6 pb-8">
      <section className="overflow-hidden rounded-3xl bg-[#2b0755] px-6 py-8 text-white shadow-xl sm:px-8">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-300">
          Account &amp; security
        </p>
        <h1 className="mt-3 text-3xl font-semibold sm:text-4xl">
          {user.full_name}
        </h1>
        <p className="mt-2 text-violet-100">
          Your identity, administrative access and secure workspace shortcuts.
        </p>
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <Card>
          <Text tone="eyebrow">Profile</Text>
          <CardTitle className="mt-2">Account details</CardTitle>
          <dl className="mt-6 divide-y divide-slate-100">
            {[
              ['Full name', user.full_name],
              ['Email address', user.email],
              ['Account number', `SL-${String(user.id).padStart(6, '0')}`],
            ].map(([label, value]) => (
              <div className="flex justify-between gap-5 py-4" key={label}>
                <dt className="text-sm text-slate-500">{label}</dt>
                <dd className="text-right text-sm font-semibold">{value}</dd>
              </div>
            ))}
          </dl>
        </Card>

        <Card>
          <Text tone="eyebrow">Authorization</Text>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
            <CardTitle>Access scope</CardTitle>
            <Badge variant="warning">{roleName(user.role)}</Badge>
          </div>
          <dl className="mt-6 divide-y divide-slate-100">
            <div className="flex justify-between gap-5 py-4">
              <dt className="text-sm text-slate-500">Role</dt>
              <dd className="text-right text-sm font-semibold">
                {roleName(user.role)}
              </dd>
            </div>
            <div className="flex justify-between gap-5 py-4">
              <dt className="text-sm text-slate-500">Branch scope</dt>
              <dd className="text-right text-sm font-semibold">
                {user.managed_branch_id
                  ? `Assigned branch #${user.managed_branch_id}`
                  : 'Platform access'}
              </dd>
            </div>
            <div className="flex justify-between gap-5 py-4">
              <dt className="text-sm text-slate-500">Session</dt>
              <dd className="text-right text-sm font-semibold text-violet-800">
                Active and protected
              </dd>
            </div>
          </dl>
        </Card>
      </section>

      <section className="grid gap-6 lg:grid-cols-[0.8fr_1.2fr]">
        <Card className="bg-amber-50">
          <Text tone="eyebrow">Security</Text>
          <CardTitle className="mt-2">Signed-in session</CardTitle>
          <p className="mt-4 text-sm leading-6 text-slate-600">
            Your server session is checked on every protected request. Role and
            account status changes take effect immediately.
          </p>
          <Link
            className="mt-5 inline-block font-semibold text-violet-800"
            to="/forgot-password"
          >
            Change password securely →
          </Link>
        </Card>

        <Card>
          <Text tone="eyebrow">Workspace</Text>
          <CardTitle className="mt-2">Your administrative tools</CardTitle>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {(shortcuts[user.role] ?? []).map(([to, label, detail]) => (
              <Link className="rounded-2xl bg-slate-50 p-4" key={to} to={to}>
                <span className="font-semibold">{label}</span>
                <span className="mt-1 block text-xs leading-5 text-slate-500">
                  {detail}
                </span>
              </Link>
            ))}
          </div>
        </Card>
      </section>
    </div>
  )
}

function MemberAccountPage() {
  const { user } = useAuth()
  const location = useLocation()
  const paymentSuccess = Boolean(
    (location.state as { paymentSuccess?: boolean } | null)?.paymentSuccess,
  )
  const [data, setData] = useState<Dashboard>()
  const [error, setError] = useState('')
  const [selectedNotification, setSelectedNotification] = useState<
    NonNullable<Dashboard['notifications']>['items'][number] | null
  >(null)
  const load = useCallback(async () => {
    setError('')
    try {
      setData(await fetchJson<Dashboard>('/members/me/dashboard'))
    } catch {
      setError('Could not load your membership details.')
    }
  }, [])

  useEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect -- Load dashboard on mount.
    void load()
  }, [load])

  if (error)
    return (
      <ErrorState
        title="Dashboard unavailable"
        message={error}
        action={<Button onClick={() => void load()}>Try again</Button>}
      />
    )
  if (!data)
    return (
      <LoadingState
        title="Loading dashboard"
        message="Gathering your latest activity..."
      />
    )

  const attendance = data.attendance ?? {
    total_visits: 0,
    visits_this_month: 0,
    last_check_in: null,
  }
  const classes = data.upcoming_classes ?? []
  const payments = data.payments ?? { total_paid_kobo: 0, recent: [] }
  const notifications = data.notifications ?? { unread_count: 0, items: [] }
  const openNotification = async (
    notification: NonNullable<Dashboard['notifications']>['items'][number],
  ) => {
    setSelectedNotification(notification)
    if (notification.read_at) return
    try {
      await fetchJson(`/notifications/${notification.id}/read`, {
        method: 'PATCH',
      })
      setData((current) =>
        current
          ? {
              ...current,
              notifications: {
                unread_count: Math.max(
                  0,
                  (current.notifications?.unread_count ?? 0) - 1,
                ),
                items: (current.notifications?.items ?? []).map((item) =>
                  item.id === notification.id
                    ? { ...item, read_at: new Date().toISOString() }
                    : item,
                ),
              },
            }
          : current,
      )
    } catch {
      setError('Could not mark the notification as read.')
    }
  }
  const markAllNotificationsRead = async () => {
    try {
      await fetchJson('/notifications/read-all', { method: 'PATCH' })
      setData((current) =>
        current?.notifications
          ? {
              ...current,
              notifications: {
                unread_count: 0,
                items: current.notifications.items.map((item) => ({
                  ...item,
                  read_at: item.read_at ?? new Date().toISOString(),
                })),
              },
            }
          : current,
      )
    } catch {
      setError('Could not mark notifications as read.')
    }
  }
  const deleteNotification = async (notificationId: number) => {
    try {
      await fetchJson(`/notifications/${notificationId}`, { method: 'DELETE' })
      setData((current) => {
        if (!current?.notifications) return current
        const removed = current.notifications.items.find(
          (item) => item.id === notificationId,
        )
        return {
          ...current,
          notifications: {
            unread_count: Math.max(
              0,
              current.notifications.unread_count -
                (removed && !removed.read_at ? 1 : 0),
            ),
            items: current.notifications.items.filter(
              (item) => item.id !== notificationId,
            ),
          },
        }
      })
      setSelectedNotification(null)
    } catch {
      setError('Could not delete the notification.')
    }
  }
  const deleteAllNotifications = async () => {
    try {
      await fetchJson('/notifications/all', { method: 'DELETE' })
      setData((current) =>
        current
          ? {
              ...current,
              notifications: { unread_count: 0, items: [] },
            }
          : current,
      )
      setSelectedNotification(null)
    } catch {
      setError('Could not delete notifications.')
    }
  }
  return (
    <div className="space-y-6 pb-8">
      {paymentSuccess && (
        <Alert title="Payment successful" variant="success">
          Your payment was verified and your membership is now active.
        </Alert>
      )}

      <section className="relative overflow-hidden rounded-[1.4rem] bg-[#3f0a73] px-5 py-7 text-white shadow-xl sm:px-8 sm:py-9">
        <div className="absolute -right-16 -top-24 h-72 w-72 rounded-full border-[45px] border-white/5" />
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div className="relative">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-300">
              Member dashboard
            </p>
            <h1 className="mt-3 text-3xl font-semibold sm:text-4xl">
              Welcome, {user?.full_name}
            </h1>
            <p className="mt-2 text-sm text-violet-100">
              Track your membership, workouts and upcoming sessions at a glance.
            </p>
          </div>
          {data.membership && (
            <div className="relative rounded-2xl bg-white/10 px-5 py-4">
              <p className="text-xs uppercase tracking-wider text-violet-100">
                Days remaining
              </p>
              <p className="mt-1 text-3xl font-semibold">
                {data.membership.days_remaining ?? '--'}
              </p>
            </div>
          )}
        </div>
      </section>

      <section
        aria-label="Membership summary"
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        {[
          [
            'Membership plan',
            data.membership?.plan_name ?? 'Not active',
            data.membership?.status ?? 'Registration required',
            '#f2e8ff',
          ],
          [
            'Visits this month',
            String(attendance.visits_this_month),
            `${attendance.total_visits} all-time visits`,
            '#e8f1ff',
          ],
          [
            'Upcoming classes',
            String(classes.length),
            classes.length ? 'Confirmed schedule' : 'No bookings yet',
            '#e5f8ef',
          ],
          [
            'Unread updates',
            String(notifications.unread_count),
            notifications.unread_count
              ? 'Open notifications below'
              : 'You are all caught up',
            '#fff6d8',
          ],
        ].map(([label, value, detail, tint]) => (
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

      <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        {data.membership ? (
          <section
            aria-label="Digital membership card"
            className="relative min-h-64 overflow-hidden rounded-[1.4rem] bg-[#3f0a73] p-6 text-white shadow-xl sm:p-8"
          >
            <div className="absolute -right-16 -top-20 h-52 w-52 rounded-full border-[32px] border-white/10" />
            <div className="relative flex h-full flex-col justify-between gap-10">
              <div className="flex justify-between gap-4">
                <div>
                  <p className="text-sm font-bold tracking-[0.18em]">
                    SL GYM&amp;FIT
                  </p>
                  <p className="mt-1 text-xs uppercase tracking-widest text-violet-100">
                    Digital membership card
                  </p>
                </div>
                <Badge variant="success">{data.membership.status}</Badge>
              </div>
              <div>
                <p className="text-2xl font-semibold">{user?.full_name}</p>
                <p className="mt-1 font-mono text-sm tracking-widest text-violet-100">
                  {data.profile?.membership_number ?? 'PROFILE PENDING'}
                </p>
                <div className="mt-5 grid grid-cols-2 gap-4 border-t border-white/20 pt-4 text-sm">
                  <div>
                    <p className="text-xs uppercase text-violet-100">Plan</p>
                    <p className="mt-1 font-semibold">
                      {data.membership.plan_name}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs uppercase text-violet-100">
                      Valid until
                    </p>
                    <p className="mt-1 font-semibold">
                      {displayDate(data.membership.end_date)}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </section>
        ) : (
          <Card className="flex min-h-64 flex-col justify-center">
            <CardTitle>No active membership</CardTitle>
            <Text className="mt-2" tone="muted">
              Choose a branch and membership to unlock your member card.
            </Text>
            <Link className="mt-5 font-semibold text-violet-800" to="/join">
              Complete registration →
            </Link>
          </Card>
        )}

        <Card className="dashboard-panel">
          <div className="flex justify-between gap-3">
            <div>
              <Text tone="eyebrow">Membership</Text>
              <CardTitle className="mt-2">Current status</CardTitle>
            </div>
            {data.membership && (
              <Badge variant={statusVariant(data.membership.status)}>
                {data.membership.status}
              </Badge>
            )}
          </div>
          <dl className="mt-6 divide-y divide-slate-100">
            {[
              [
                'Branch',
                data.membership?.home_branch ??
                  data.profile?.preferred_branch ??
                  'All branches',
              ],
              ['Start date', displayDate(data.membership?.start_date)],
              ['Expiry date', displayDate(data.membership?.end_date)],
            ].map(([label, value]) => (
              <div className="flex justify-between gap-4 py-3" key={label}>
                <dt className="text-sm text-slate-500">{label}</dt>
                <dd className="text-right text-sm font-semibold">{value}</dd>
              </div>
            ))}
          </dl>
        </Card>
      </div>

      <section aria-labelledby="attendance-heading">
        <Text tone="eyebrow">Your progress</Text>
        <h2 id="attendance-heading" className="mt-1 text-2xl font-semibold">
          Attendance
        </h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          {[
            ['This month', String(attendance.visits_this_month), 'visits'],
            ['All time', String(attendance.total_visits), 'visits'],
            [
              'Last check-in',
              displayDate(attendance.last_check_in),
              'latest visit',
            ],
          ].map(([label, value, detail]) => (
            <Card className="dashboard-panel p-5" key={label}>
              <p className="text-xs font-semibold uppercase text-slate-500">
                {label}
              </p>
              <p className="mt-2 text-2xl font-semibold">{value}</p>
              <p className="mt-1 text-xs text-slate-500">{detail}</p>
            </Card>
          ))}
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="dashboard-panel">
          <div className="flex justify-between gap-4">
            <div>
              <Text tone="eyebrow">Schedule</Text>
              <CardTitle className="mt-2">Upcoming classes</CardTitle>
            </div>
            <Link
              className="text-sm font-semibold text-violet-800"
              to="/class-schedule"
            >
              Browse
            </Link>
          </div>
          {classes.length ? (
            <ul className="mt-5 space-y-3">
              {classes.map((item) => (
                <li
                  className="rounded-2xl border border-slate-200 p-4"
                  key={item.booking_id}
                >
                  <div className="flex justify-between gap-3">
                    <div>
                      <p className="font-semibold">{item.title}</p>
                      <p className="mt-1 text-sm text-slate-600">
                        {displayDate(item.start_time, {
                          dateStyle: 'medium',
                          timeStyle: 'short',
                        })}
                      </p>
                    </div>
                    <Badge variant={statusVariant(item.booking_status)}>
                      {item.booking_status}
                    </Badge>
                  </div>
                  <p className="mt-2 text-xs text-slate-500">
                    {item.trainer_name} · {item.branch}
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              title="No upcoming bookings"
              message="Explore the schedule and reserve your next session."
            />
          )}
        </Card>

        <Card className="dashboard-panel">
          <Text tone="eyebrow">Billing</Text>
          <CardTitle className="mt-2">Payment summary</CardTitle>
          <div className="mt-5 rounded-2xl bg-violet-50 p-4">
            <p className="text-xs font-semibold uppercase text-violet-800">
              Total paid
            </p>
            <p className="mt-1 text-2xl font-semibold text-violet-950">
              {formatNaira(payments.total_paid_kobo / 100)}
            </p>
          </div>
          {payments.recent.length ? (
            <ul className="mt-4 divide-y divide-slate-100">
              {payments.recent.map((item) => (
                <li
                  className="flex items-center justify-between gap-3 py-3"
                  key={item.reference}
                >
                  <div className="min-w-0">
                    <p className="font-semibold">
                      {formatNaira(item.amount_kobo / 100)}
                    </p>
                    <p className="truncate text-xs text-slate-500">
                      {item.reference}
                    </p>
                  </div>
                  <Badge variant={statusVariant(item.status)}>
                    {item.status}
                  </Badge>
                </li>
              ))}
            </ul>
          ) : (
            <Text className="mt-4" tone="muted">
              No payments recorded yet.
            </Text>
          )}
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <Card className="dashboard-panel">
          <div className="flex justify-between gap-4">
            <div>
              <Text tone="eyebrow">Updates</Text>
              <CardTitle className="mt-2">Notifications</CardTitle>
            </div>
            {notifications.items.length > 0 && (
              <div className="flex flex-wrap items-center justify-end gap-2">
                {notifications.unread_count > 0 && (
                  <>
                    <Badge variant="warning">
                      {notifications.unread_count} unread
                    </Badge>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => void markAllNotificationsRead()}
                    >
                      Mark all as read
                    </Button>
                  </>
                )}
                <Button
                  size="sm"
                  variant="danger"
                  onClick={() => void deleteAllNotifications()}
                >
                  Delete all
                </Button>
              </div>
            )}
          </div>
          {notifications.items.length ? (
            <ul className="mt-4 divide-y divide-slate-100">
              {notifications.items.map((item) => (
                <li className="py-2" key={item.id}>
                  <button
                    className={`w-full rounded-2xl p-3 text-left transition hover:bg-violet-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-purple-700)] ${item.read_at ? 'opacity-70' : 'bg-amber-50/60'}`}
                    onClick={() => void openNotification(item)}
                    type="button"
                  >
                    <span className="flex items-start justify-between gap-3">
                      <span className="font-semibold">{item.title}</span>
                      {!item.read_at && <Badge variant="warning">Unread</Badge>}
                    </span>
                    <span className="mt-1 block line-clamp-2 text-sm text-slate-600">
                      {item.message}
                    </span>
                    <span className="mt-1 block text-xs text-slate-400">
                      {displayDate(item.created_at)} · Read details
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <Text className="mt-5" tone="muted">
              You are all caught up.
            </Text>
          )}
        </Card>

        <Card className="dashboard-panel">
          <Text tone="eyebrow">Shortcuts</Text>
          <CardTitle className="mt-2">Quick actions</CardTitle>
          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
            {[
              ['/attendance', 'Gym check-in', 'Record your branch visit'],
              [
                '/personal-training/book',
                'Book a trainer',
                'Schedule one-to-one coaching',
              ],
              ['/guest-passes', 'Invite a guest', 'Use your plan entitlement'],
              ['/class-schedule', 'Book a class', 'Find your next workout'],
              ['/plans', 'View memberships', 'Explore plan benefits'],
              ['/branches', 'Find a branch', 'See facilities and hours'],
              ['/contact', 'Get support', 'Talk to the SL Gym/FIT team'],
            ].map(([to, label, detail]) => (
              <Link
                className="flex min-h-16 items-center justify-between rounded-2xl bg-slate-50 px-4 py-3"
                key={to}
                to={to}
              >
                <span>
                  <span className="block font-semibold">{label}</span>
                  <span className="block text-xs text-slate-500">{detail}</span>
                </span>
                <span aria-hidden="true" className="text-xl text-violet-800">
                  →
                </span>
              </Link>
            ))}
          </div>
        </Card>
      </div>
      <Modal
        open={Boolean(selectedNotification)}
        title={selectedNotification?.title ?? 'Notification'}
        description={displayDate(selectedNotification?.created_at, {
          dateStyle: 'full',
          timeStyle: 'short',
        })}
        onClose={() => setSelectedNotification(null)}
      >
        <p className="whitespace-pre-wrap leading-7 text-slate-700">
          {selectedNotification?.message}
        </p>
        {selectedNotification && (
          <div className="mt-6 flex justify-end">
            <Button
              variant="danger"
              onClick={() => void deleteNotification(selectedNotification.id)}
            >
              Delete notification
            </Button>
          </div>
        )}
      </Modal>
    </div>
  )
}
