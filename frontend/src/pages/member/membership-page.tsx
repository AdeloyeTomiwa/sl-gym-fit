import { useCallback, useEffect, useState, type FormEvent } from 'react'
import {
  Alert,
  Badge,
  Button,
  Card,
  CardTitle,
  ErrorState,
  Input,
  LoadingState,
  Select,
  Text,
} from '../../components/ui'
import { fetchJson } from '../../lib/http-client'
import { formatNaira } from '../../utils/currency'

type Membership = {
  id: number
  status: string
  plan_id: number
  plan_name: string
  start_date: string
  end_date: string | null
  home_branch: string | null
  access: {
    allowed: boolean
    branch_scope: string
    class_access: boolean
    all_day_access: boolean
  }
  freeze_benefit: {
    enabled: boolean
    minimum_days: number
    maximum_days: number
  }
}
type Account = {
  current: Membership | null
  history: Membership[]
  freeze_requests: Array<{
    id: number
    start_date: string
    end_date: string
    days: number
    reason: string | null
    status: string
    review_notes: string | null
  }>
  available_plans: Array<{
    id: number
    name: string
    price_kobo: number
    duration_days: number
  }>
}

const showDate = (value: string | null) =>
  value
    ? new Intl.DateTimeFormat('en-NG', { dateStyle: 'medium' }).format(
        new Date(value),
      )
    : 'Ongoing'

export function MembershipPage() {
  const [data, setData] = useState<Account>()
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const [planId, setPlanId] = useState('')
  const load = useCallback(async () => {
    setError('')
    try {
      setData(await fetchJson<Account>('/memberships/me'))
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : 'Could not load membership details.',
      )
    }
  }, [])
  useEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect -- Load current membership on mount.
    void load()
  }, [load])

  const checkout = async (action: 'renew' | 'change-plan') => {
    setBusy(true)
    setError('')
    try {
      const result = await fetchJson<{ authorization_url: string }>(
        `/memberships/${action}`,
        {
          method: 'POST',
          body: JSON.stringify({
            plan_id: action === 'change-plan' ? Number(planId) : null,
          }),
        },
      )
      window.location.assign(result.authorization_url)
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : 'Could not start checkout.',
      )
      setBusy(false)
    }
  }

  const submitFreeze = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setBusy(true)
    setError('')
    const form = new FormData(event.currentTarget)
    try {
      await fetchJson('/freezes', {
        method: 'POST',
        body: JSON.stringify({
          start_date: form.get('start_date'),
          end_date: form.get('end_date'),
          reason: form.get('reason'),
        }),
      })
      setNotice('Your freeze request was submitted for review.')
      await load()
      event.currentTarget.reset()
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : 'Could not submit the freeze request.',
      )
    } finally {
      setBusy(false)
    }
  }

  if (!data && error)
    return (
      <ErrorState
        title="Membership unavailable"
        message={error}
        action={<Button onClick={() => void load()}>Try again</Button>}
      />
    )
  if (!data)
    return (
      <LoadingState
        title="Loading membership"
        message="Calculating your current membership status..."
      />
    )

  return (
    <div className="space-y-6 pb-8">
      {error && (
        <Alert title="Action unsuccessful" variant="error">
          {error}
        </Alert>
      )}
      {notice && (
        <Alert title="Request received" variant="success">
          {notice}
        </Alert>
      )}
      <div>
        <Text tone="eyebrow">Membership management</Text>
        <h1 className="mt-2 text-3xl font-semibold">Manage your membership</h1>
        <Text className="mt-2" tone="muted">
          Status and access are calculated securely by the backend.
        </Text>
      </div>

      {data.current ? (
        <Card>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <CardTitle>{data.current.plan_name}</CardTitle>
              <Text className="mt-1" tone="muted">
                {data.current.home_branch ?? 'All branches'}
              </Text>
            </div>
            <Badge
              variant={data.current.status === 'active' ? 'success' : 'warning'}
            >
              {data.current.status}
            </Badge>
          </div>
          <dl className="mt-6 grid gap-4 sm:grid-cols-3">
            <div>
              <dt className="text-xs uppercase text-slate-500">Started</dt>
              <dd className="mt-1 font-semibold">
                {showDate(data.current.start_date)}
              </dd>
            </div>
            <div>
              <dt className="text-xs uppercase text-slate-500">Expires</dt>
              <dd className="mt-1 font-semibold">
                {showDate(data.current.end_date)}
              </dd>
            </div>
            <div>
              <dt className="text-xs uppercase text-slate-500">Access</dt>
              <dd className="mt-1 font-semibold">
                {data.current.access.allowed ? 'Allowed' : 'Restricted'}
              </dd>
            </div>
          </dl>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <Button loading={busy} onClick={() => void checkout('renew')}>
              Renew membership
            </Button>
            <Select
              aria-label="New membership plan"
              value={planId}
              onChange={(event) => setPlanId(event.target.value)}
            >
              <option value="">Choose another plan</option>
              {data.available_plans
                .filter((plan) => plan.id !== data.current?.plan_id)
                .map((plan) => (
                  <option key={plan.id} value={plan.id}>
                    {plan.name} · {formatNaira(plan.price_kobo / 100)}
                  </option>
                ))}
            </Select>
            <Button
              disabled={!planId}
              loading={busy}
              variant="secondary"
              onClick={() => void checkout('change-plan')}
            >
              Change plan
            </Button>
          </div>
        </Card>
      ) : (
        <Card>
          <CardTitle>No current membership</CardTitle>
          <Text className="mt-2" tone="muted">
            Choose a plan from the public membership page to regain access.
          </Text>
        </Card>
      )}

      {data.current?.freeze_benefit.enabled && (
        <Card>
          <CardTitle>Request a membership freeze</CardTitle>
          <Text className="mt-2" tone="muted">
            Your plan permits {data.current.freeze_benefit.minimum_days}–
            {data.current.freeze_benefit.maximum_days} days per request.
          </Text>
          <form
            className="mt-5 grid gap-4 sm:grid-cols-2"
            onSubmit={submitFreeze}
          >
            <Input label="Start date" name="start_date" required type="date" />
            <Input label="End date" name="end_date" required type="date" />
            <Input
              className="sm:col-span-2"
              label="Reason"
              name="reason"
              hint="Explain why you need this membership freeze."
            />
            <Button className="sm:col-span-2" loading={busy} type="submit">
              Submit freeze request
            </Button>
          </form>
        </Card>
      )}

      <Card>
        <CardTitle>Freeze requests</CardTitle>
        {data.freeze_requests.length ? (
          <ul className="mt-4 divide-y divide-slate-100">
            {data.freeze_requests.map((item) => (
              <li
                className="flex flex-wrap justify-between gap-3 py-4"
                key={item.id}
              >
                <div>
                  <p className="font-semibold">
                    {showDate(item.start_date)} – {showDate(item.end_date)}
                  </p>
                  <p className="text-sm text-slate-500">
                    {item.days} days{item.reason ? ` · ${item.reason}` : ''}
                  </p>
                </div>
                <Badge
                  variant={
                    item.status === 'approved'
                      ? 'success'
                      : item.status === 'rejected'
                        ? 'danger'
                        : 'warning'
                  }
                >
                  {item.status}
                </Badge>
              </li>
            ))}
          </ul>
        ) : (
          <Text className="mt-3" tone="muted">
            No freeze requests yet.
          </Text>
        )}
      </Card>

      <Card>
        <CardTitle>Membership history</CardTitle>
        {data.history.length ? (
          <ul className="mt-4 divide-y divide-slate-100">
            {data.history.map((item) => (
              <li
                className="flex flex-wrap items-center justify-between gap-3 py-4"
                key={item.id}
              >
                <div>
                  <p className="font-semibold">{item.plan_name}</p>
                  <p className="text-sm text-slate-500">
                    {showDate(item.start_date)} – {showDate(item.end_date)}
                  </p>
                </div>
                <Badge
                  variant={item.status === 'active' ? 'success' : 'neutral'}
                >
                  {item.status}
                </Badge>
              </li>
            ))}
          </ul>
        ) : (
          <Text className="mt-3" tone="muted">
            No membership history yet.
          </Text>
        )}
      </Card>
    </div>
  )
}
