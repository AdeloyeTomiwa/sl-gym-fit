import { useCallback, useEffect, useState, type FormEvent } from 'react'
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
  Textarea,
} from '../../components/ui'
import { fetchJson } from '../../lib/http-client'
import type { PublicCatalog } from '../../types/public-catalog'

type Session = {
  id: number
  trainer_name: string
  branch_name: string
  start_time: string
  end_time: string
  status: string
  notes: string | null
}

export function MemberPersonalTrainingPage() {
  const [catalog, setCatalog] = useState<PublicCatalog>()
  const [sessions, setSessions] = useState<Session[]>()
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const load = useCallback(async () => {
    setError('')
    try {
      const [nextCatalog, schedule] = await Promise.all([
        fetchJson<PublicCatalog>('/public/catalog'),
        fetchJson<{ items: Session[] }>('/personal-training/sessions'),
      ])
      setCatalog(nextCatalog)
      setSessions(schedule.items)
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : 'Could not load personal training.',
      )
    }
  }, [])
  useEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect -- Load PT data on mount.
    void load()
  }, [load])

  const book = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setBusy(true)
    setError('')
    try {
      await fetchJson('/personal-training/sessions', {
        method: 'POST',
        body: JSON.stringify({
          trainer_id: Number(form.get('trainer_id')),
          branch_id: Number(form.get('branch_id')),
          start_time: form.get('start_time'),
          end_time: form.get('end_time'),
          notes: form.get('notes'),
        }),
      })
      setNotice('Your personal training session is booked.')
      event.currentTarget.reset()
      await load()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Booking failed.')
    } finally {
      setBusy(false)
    }
  }
  const cancel = async (id: number) => {
    setBusy(true)
    setError('')
    try {
      await fetchJson(`/personal-training/sessions/${id}`, { method: 'DELETE' })
      setNotice('Your session was cancelled.')
      await load()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Cancellation failed.')
    } finally {
      setBusy(false)
    }
  }
  if ((!catalog || !sessions) && error)
    return (
      <ErrorState
        title="Personal training unavailable"
        message={error}
        action={<Button onClick={() => void load()}>Try again</Button>}
      />
    )
  if (!catalog || !sessions)
    return (
      <LoadingState
        title="Loading personal training"
        message="Finding your coaches and schedule..."
      />
    )

  return (
    <div className="space-y-6 pb-8">
      {error && (
        <Alert title="Personal training unavailable" variant="error">
          {error}
        </Alert>
      )}
      {notice && (
        <Alert title="Schedule updated" variant="success">
          {notice}
        </Alert>
      )}
      <div>
        <Text tone="eyebrow">One-to-one coaching</Text>
        <h1 className="mt-2 text-3xl font-semibold">Book personal training</h1>
        <Text className="mt-2" tone="muted">
          Choose a coach and a time inside their published availability.
        </Text>
      </div>
      <Card>
        <CardTitle>New session</CardTitle>
        <form
          className="mt-5 grid gap-4 md:grid-cols-2"
          onSubmit={(event) => void book(event)}
        >
          <Select label="Trainer" name="trainer_id" required defaultValue="">
            <option disabled value="">
              Choose a trainer
            </option>
            {catalog.trainers.map((trainer) => (
              <option key={trainer.id} value={trainer.id}>
                {trainer.name} / {trainer.branch_name ?? 'All branches'}
              </option>
            ))}
          </Select>
          <Select label="Branch" name="branch_id" required defaultValue="">
            <option disabled value="">
              Choose a branch
            </option>
            {catalog.branches.map((branch) => (
              <option key={branch.id} value={branch.id}>
                {branch.name}
              </option>
            ))}
          </Select>
          <Input
            label="Starts"
            name="start_time"
            type="datetime-local"
            required
          />
          <Input label="Ends" name="end_time" type="datetime-local" required />
          <Textarea
            className="md:col-span-2"
            label="Goals or notes"
            name="notes"
            rows={3}
          />
          <Button className="md:w-fit" loading={busy} type="submit">
            Book session
          </Button>
        </form>
      </Card>
      <Card>
        <CardTitle>Your coach relationship and schedule</CardTitle>
        {sessions.length ? (
          <ul className="mt-4 divide-y divide-slate-100">
            {sessions.map((session) => (
              <li
                className="flex flex-wrap items-center justify-between gap-4 py-4"
                key={session.id}
              >
                <div>
                  <p className="font-semibold">{session.trainer_name}</p>
                  <p className="text-sm text-slate-500">
                    {session.branch_name} /{' '}
                    {new Date(session.start_time).toLocaleString()}
                  </p>
                  {session.notes && (
                    <p className="mt-1 text-sm">{session.notes}</p>
                  )}
                </div>
                <div className="flex items-center gap-3">
                  <Badge
                    variant={
                      session.status === 'scheduled' ? 'success' : 'neutral'
                    }
                  >
                    {session.status}
                  </Badge>
                  {session.status === 'scheduled' && (
                    <Button
                      loading={busy}
                      onClick={() => void cancel(session.id)}
                      variant="secondary"
                    >
                      Cancel
                    </Button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState
            title="No personal training sessions"
            message="Book your first coaching session above."
          />
        )}
      </Card>
    </div>
  )
}
