import { useCallback, useEffect, useState } from 'react'
import {
  Alert,
  Badge,
  Button,
  Card,
  CardTitle,
  EmptyState,
  ErrorState,
  Input,
  LoadingState,
  Select,
  Text,
} from '../../components/ui'
import { fetchJson } from '../../lib/http-client'

type Audit = {
  action: string
  actor: string
  created_at: string
  metadata: Record<string, unknown>
}
type Freeze = {
  id: number
  member_name: string
  plan_name: string
  branch: string | null
  start_date: string
  end_date: string
  days: number
  reason: string | null
  status: string
  review_notes: string | null
  reviewed_by: string | null
  reviewed_at: string | null
  membership_end_date: string | null
  audit_history: Audit[]
}

export function FreezeRequestsAdminPage() {
  const [items, setItems] = useState<Freeze[]>()
  const [filter, setFilter] = useState('all')
  const [notes, setNotes] = useState<Record<number, string>>({})
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busyId, setBusyId] = useState<number>()
  const load = useCallback(async () => {
    setError('')
    try {
      setItems((await fetchJson<{ items: Freeze[] }>('/freezes')).items)
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : 'Could not load freeze requests.',
      )
    }
  }, [])
  useEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect -- Load freeze processing queue on mount.
    void load()
  }, [load])
  const review = async (id: number, decision: 'approved' | 'rejected') => {
    setBusyId(id)
    setError('')
    try {
      await fetchJson(`/freezes/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ decision, notes: notes[id] || null }),
      })
      setNotice(`Freeze request ${decision}.`)
      await load()
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : 'Could not process freeze request.',
      )
    } finally {
      setBusyId(undefined)
    }
  }
  if (!items && error)
    return (
      <ErrorState
        title="Freeze requests unavailable"
        message={error}
        action={<Button onClick={() => void load()}>Try again</Button>}
      />
    )
  if (!items)
    return (
      <LoadingState
        title="Loading freeze requests"
        message="Preparing member requests and audit history..."
      />
    )
  const visible =
    filter === 'all' ? items : items.filter((item) => item.status === filter)
  return (
    <div className="space-y-6 pb-8">
      {error && (
        <Alert title="Freeze processing unsuccessful" variant="error">
          {error}
        </Alert>
      )}
      {notice && (
        <Alert title="Freeze request processed" variant="success">
          {notice}
        </Alert>
      )}
      <div>
        <Text tone="eyebrow">Membership operations</Text>
        <h1 className="mt-2 text-3xl font-semibold">
          Freeze request processing
        </h1>
        <Text className="mt-2" tone="muted">
          Approval extends membership expiry using the requested inclusive date
          range.
        </Text>
      </div>
      <Card>
        <Select
          label="Request status"
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
        >
          <option value="all">All requests</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
        </Select>
      </Card>
      {visible.length ? (
        visible.map((item) => (
          <Card key={item.id}>
            <div className="flex flex-wrap justify-between gap-4">
              <div>
                <CardTitle>{item.member_name}</CardTitle>
                <Text className="mt-1" tone="muted">
                  {item.plan_name} / {item.branch ?? 'No home branch'}
                </Text>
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
            </div>
            <dl className="mt-5 grid gap-4 text-sm sm:grid-cols-3">
              <div>
                <dt className="text-slate-500">Requested dates</dt>
                <dd className="font-semibold">
                  {item.start_date} to {item.end_date}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Duration</dt>
                <dd className="font-semibold">{item.days} days</dd>
              </div>
              <div>
                <dt className="text-slate-500">Reason</dt>
                <dd className="font-semibold">
                  {item.reason || 'No reason provided'}
                </dd>
              </div>
            </dl>
            {item.status === 'pending' ? (
              <div className="mt-5 flex flex-col gap-3 sm:flex-row">
                <Input
                  className="flex-1"
                  label="Review notes"
                  value={notes[item.id] ?? ''}
                  onChange={(event) =>
                    setNotes({ ...notes, [item.id]: event.target.value })
                  }
                />
                <div className="flex items-end gap-2">
                  <Button
                    loading={busyId === item.id}
                    onClick={() => void review(item.id, 'approved')}
                  >
                    Approve
                  </Button>
                  <Button
                    disabled={busyId === item.id}
                    onClick={() => void review(item.id, 'rejected')}
                    variant="secondary"
                  >
                    Reject
                  </Button>
                </div>
              </div>
            ) : (
              <div className="mt-5 rounded-2xl bg-slate-50 p-4 text-sm">
                <p>
                  <strong>Reviewed by:</strong> {item.reviewed_by ?? 'Unknown'}{' '}
                  {item.reviewed_at
                    ? `on ${new Date(item.reviewed_at).toLocaleString()}`
                    : ''}
                </p>
                <p className="mt-1">
                  <strong>Notes:</strong>{' '}
                  {item.review_notes || 'No review notes'}
                </p>
                <p className="mt-1">
                  <strong>Membership expiry:</strong>{' '}
                  {item.membership_end_date
                    ? new Date(item.membership_end_date).toLocaleDateString()
                    : 'Ongoing'}
                </p>
              </div>
            )}
            <details className="mt-5">
              <summary className="cursor-pointer font-semibold">
                Audit history ({item.audit_history.length})
              </summary>
              <ol className="mt-3 space-y-2 border-l border-slate-200 pl-4">
                {item.audit_history.map((entry, index) => (
                  <li className="text-sm" key={`${entry.action}-${index}`}>
                    <p className="font-semibold">
                      {entry.action.replaceAll('.', ' ')}
                    </p>
                    <p className="text-slate-500">
                      {entry.actor} /{' '}
                      {new Date(entry.created_at).toLocaleString()}
                    </p>
                  </li>
                ))}
              </ol>
            </details>
          </Card>
        ))
      ) : (
        <EmptyState
          title="No freeze requests"
          message="No requests match this status filter."
        />
      )}
    </div>
  )
}
