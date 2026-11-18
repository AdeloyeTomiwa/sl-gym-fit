import { useCallback, useEffect, useState } from 'react'
import {
  Alert,
  Badge,
  Button,
  Card,
  CardTitle,
  EmptyState,
  ErrorState,
  LoadingState,
  Select,
  Text,
} from '../../components/ui'
import { fetchJson } from '../../lib/http-client'

type Attendance = {
  id: number
  branch_name: string | null
  class_name: string | null
  method: string
  status: string
  checked_in_at: string
  checked_out_at: string | null
}
type Branch = { id: number; name: string; city: string }
const timestamp = (value: string | null) =>
  value
    ? new Intl.DateTimeFormat('en-NG', {
        dateStyle: 'medium',
        timeStyle: 'short',
      }).format(new Date(value))
    : 'Still checked in'

export function AttendancePage() {
  const [items, setItems] = useState<Attendance[]>()
  const [branches, setBranches] = useState<Branch[]>([])
  const [branchId, setBranchId] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const load = useCallback(async () => {
    setError('')
    try {
      const [history, catalog] = await Promise.all([
        fetchJson<{ items: Attendance[] }>('/attendance/me'),
        fetchJson<{ branches: Branch[] }>('/public/catalog'),
      ])
      setItems(history.items)
      setBranches(catalog.branches)
      setBranchId((current) => current || String(catalog.branches[0]?.id ?? ''))
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : 'Could not load attendance.',
      )
    }
  }, [])
  useEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect -- Load attendance on mount.
    void load()
  }, [load])
  const checkIn = async () => {
    setBusy(true)
    setError('')
    try {
      await fetchJson('/attendance/check-in', {
        method: 'POST',
        body: JSON.stringify({ branch_id: Number(branchId) }),
      })
      setNotice('You are checked in. Have a great workout!')
      await load()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Check-in failed.')
    } finally {
      setBusy(false)
    }
  }
  const checkOut = async (id: number) => {
    setBusy(true)
    setError('')
    try {
      await fetchJson(`/attendance/${id}/check-out`, { method: 'POST' })
      setNotice('You have checked out successfully.')
      await load()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Check-out failed.')
    } finally {
      setBusy(false)
    }
  }
  if (!items && error)
    return (
      <ErrorState
        title="Attendance unavailable"
        message={error}
        action={<Button onClick={() => void load()}>Try again</Button>}
      />
    )
  if (!items)
    return (
      <LoadingState
        title="Loading attendance"
        message="Checking your latest visits..."
      />
    )
  const open = items.find(
    (item) => item.status === 'checked_in' && item.branch_name,
  )
  return (
    <div className="space-y-6 pb-8">
      {error && (
        <Alert title="Attendance action unsuccessful" variant="error">
          {error}
        </Alert>
      )}
      {notice && (
        <Alert title="Attendance updated" variant="success">
          {notice}
        </Alert>
      )}
      <div>
        <Text tone="eyebrow">Gym access</Text>
        <h1 className="mt-2 text-3xl font-semibold">Check in to your branch</h1>
        <Text className="mt-2" tone="muted">
          Your active membership and branch access are checked securely.
        </Text>
      </div>
      <Card>
        <CardTitle>
          {open ? `Checked in at ${open.branch_name}` : 'Member check-in'}
        </CardTitle>
        {open ? (
          <>
            <Text className="mt-2" tone="muted">
              Since {timestamp(open.checked_in_at)}
            </Text>
            <Button
              className="mt-5"
              loading={busy}
              onClick={() => void checkOut(open.id)}
              variant="secondary"
            >
              Check out
            </Button>
          </>
        ) : (
          <div className="mt-5 flex flex-col gap-3 sm:flex-row">
            <Select
              aria-label="Check-in branch"
              value={branchId}
              onChange={(event) => setBranchId(event.target.value)}
            >
              {branches.map((branch) => (
                <option key={branch.id} value={branch.id}>
                  {branch.name} · {branch.city}
                </option>
              ))}
            </Select>
            <Button
              disabled={!branchId}
              loading={busy}
              onClick={() => void checkIn()}
            >
              Check in
            </Button>
          </div>
        )}
      </Card>
      <Card>
        <CardTitle>Attendance history</CardTitle>
        {items.length ? (
          <ul className="mt-4 divide-y divide-slate-100">
            {items.map((item) => (
              <li
                className="flex flex-wrap justify-between gap-3 py-4"
                key={item.id}
              >
                <div>
                  <p className="font-semibold">
                    {item.branch_name ?? item.class_name}
                  </p>
                  <p className="text-sm text-slate-500">
                    In {timestamp(item.checked_in_at)} · Out{' '}
                    {timestamp(item.checked_out_at)}
                  </p>
                </div>
                <Badge
                  variant={item.status === 'checked_in' ? 'success' : 'neutral'}
                >
                  {item.status.replace('_', ' ')}
                </Badge>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState
            title="No attendance yet"
            message="Your visits will appear here after check-in."
          />
        )}
      </Card>
    </div>
  )
}
