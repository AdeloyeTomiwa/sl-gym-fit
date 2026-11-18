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
  Text,
  Textarea,
} from '../../components/ui'
import { fetchJson } from '../../lib/http-client'

type Slot = { weekday: number; start_time: string; end_time: string }
type Profile = {
  name: string
  branch_name: string | null
  bio: string | null
  specialties: string[]
  certifications: string[]
  availability: Slot[]
}
type Session = {
  id: number
  member_name: string
  branch_name: string
  start_time: string
  status: string
  notes: string | null
}
const days = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
]

export function TrainerWorkspacePage() {
  const [profile, setProfile] = useState<Profile>()
  const [sessions, setSessions] = useState<Session[]>([])
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const load = useCallback(async () => {
    setError('')
    try {
      const [nextProfile, schedule] = await Promise.all([
        fetchJson<Profile>('/trainers/me/profile'),
        fetchJson<{ items: Session[] }>('/personal-training/sessions'),
      ])
      setProfile(nextProfile)
      setSessions(schedule.items)
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : 'Could not load trainer workspace.',
      )
    }
  }, [])
  useEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect -- Load trainer workspace on mount.
    void load()
  }, [load])
  const saveProfile = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setBusy(true)
    setError('')
    const form = new FormData(event.currentTarget)
    try {
      await fetchJson('/trainers/me/profile', {
        method: 'PUT',
        body: JSON.stringify({
          bio: form.get('bio'),
          specialties: String(form.get('specialties'))
            .split(',')
            .map((item) => item.trim())
            .filter(Boolean),
          certifications: String(form.get('certifications'))
            .split(',')
            .map((item) => item.trim())
            .filter(Boolean),
        }),
      })
      setNotice('Trainer profile updated.')
      await load()
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : 'Profile update failed.',
      )
    } finally {
      setBusy(false)
    }
  }
  const saveAvailability = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setBusy(true)
    setError('')
    const form = new FormData(event.currentTarget)
    try {
      await fetchJson('/trainers/me/availability', {
        method: 'PUT',
        body: JSON.stringify({
          slots: [
            ...(profile?.availability ?? []),
            {
              weekday: Number(form.get('weekday')),
              start_time: form.get('start_time'),
              end_time: form.get('end_time'),
            },
          ],
        }),
      })
      setNotice('Availability updated.')
      event.currentTarget.reset()
      await load()
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : 'Availability update failed.',
      )
    } finally {
      setBusy(false)
    }
  }
  const cancel = async (id: number) => {
    setBusy(true)
    setError('')
    try {
      await fetchJson(`/personal-training/sessions/${id}`, { method: 'DELETE' })
      setNotice('Session cancelled.')
      await load()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Cancellation failed.')
    } finally {
      setBusy(false)
    }
  }
  if (!profile && error)
    return (
      <ErrorState
        title="Trainer workspace unavailable"
        message={error}
        action={<Button onClick={() => void load()}>Try again</Button>}
      />
    )
  if (!profile)
    return (
      <LoadingState
        title="Loading trainer workspace"
        message="Preparing your profile and schedule..."
      />
    )
  return (
    <div className="space-y-6 pb-8">
      {error && (
        <Alert title="Trainer action unsuccessful" variant="error">
          {error}
        </Alert>
      )}
      {notice && (
        <Alert title="Trainer workspace updated" variant="success">
          {notice}
        </Alert>
      )}
      <div>
        <Text tone="eyebrow">Trainer workspace</Text>
        <h1 className="mt-2 text-3xl font-semibold">Welcome, {profile.name}</h1>
        <Text className="mt-2" tone="muted">
          {profile.branch_name ?? 'Available across branches'}
        </Text>
      </div>
      <Card>
        <CardTitle>Public trainer profile</CardTitle>
        <form
          className="mt-4 space-y-4"
          onSubmit={(event) => void saveProfile(event)}
        >
          <Textarea
            defaultValue={profile.bio ?? ''}
            label="Biography"
            name="bio"
            rows={4}
          />
          <Input
            defaultValue={profile.specialties.join(', ')}
            label="Specialties"
            name="specialties"
            hint="Separate items with commas."
          />
          <Input
            defaultValue={profile.certifications.join(', ')}
            label="Certifications"
            name="certifications"
            hint="Separate items with commas."
          />
          <Button loading={busy} type="submit">
            Save profile
          </Button>
        </form>
      </Card>
      <Card>
        <CardTitle>Weekly availability</CardTitle>
        {profile.availability.length ? (
          <div className="mt-3 flex flex-wrap gap-2">
            {profile.availability.map((slot, index) => (
              <Badge key={`${slot.weekday}-${slot.start_time}-${index}`}>
                {days[slot.weekday]} {slot.start_time}-{slot.end_time}
              </Badge>
            ))}
          </div>
        ) : (
          <div className="mt-4">
            <EmptyState
              title="No availability published"
              message="Add your first weekly training window below."
            />
          </div>
        )}
        <form
          className="mt-5 grid gap-4 sm:grid-cols-4"
          onSubmit={(event) => void saveAvailability(event)}
        >
          <label className="ds-field">
            <span>Day</span>
            <select className="ds-control" name="weekday" required>
              {days.map((day, index) => (
                <option key={day} value={index}>
                  {day}
                </option>
              ))}
            </select>
          </label>
          <Input label="From" name="start_time" type="time" required />
          <Input label="Until" name="end_time" type="time" required />
          <Button className="sm:self-end" loading={busy} type="submit">
            Add availability
          </Button>
        </form>
      </Card>
      <Card>
        <CardTitle>Personal training schedule</CardTitle>
        {sessions.length ? (
          <ul className="mt-4 divide-y divide-slate-100">
            {sessions.map((session) => (
              <li
                className="flex flex-wrap items-center justify-between gap-3 py-4"
                key={session.id}
              >
                <div>
                  <p className="font-semibold">{session.member_name}</p>
                  <p className="text-sm text-slate-500">
                    {session.branch_name} /{' '}
                    {new Date(session.start_time).toLocaleString()}
                  </p>
                </div>
                <div className="flex flex-wrap gap-3">
                  <Badge>{session.status}</Badge>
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
          <div className="mt-4">
            <EmptyState
              title="No sessions booked"
              message="New personal-training bookings will appear here."
            />
          </div>
        )}
      </Card>
    </div>
  )
}
