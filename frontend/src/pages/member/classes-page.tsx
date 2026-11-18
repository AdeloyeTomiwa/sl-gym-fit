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
  Text,
} from '../../components/ui'
import { fetchJson } from '../../lib/http-client'

type GymClass = {
  id: number
  title: string
  trainer_name: string
  branch_name: string
  start_time: string
  end_time: string | null
  capacity: number
  available_spots: number
  booking_status: string | null
  status: string
}
type Booking = { id: number; status: string; class: GymClass }

const when = (value: string) =>
  new Intl.DateTimeFormat('en-NG', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value))

export function MemberClassesPage() {
  const [classes, setClasses] = useState<GymClass[]>()
  const [history, setHistory] = useState<Booking[]>([])
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busyId, setBusyId] = useState<number>()
  const load = useCallback(async () => {
    setError('')
    try {
      const [schedule, bookings] = await Promise.all([
        fetchJson<{ items: GymClass[] }>('/classes'),
        fetchJson<{ items: Booking[] }>('/classes/bookings/me'),
      ])
      setClasses(schedule.items)
      setHistory(bookings.items)
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : 'Could not load the class schedule.',
      )
    }
  }, [])
  useEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect -- Load member schedule on mount.
    void load()
  }, [load])

  const act = async (item: GymClass) => {
    setBusyId(item.id)
    setError('')
    try {
      if (
        item.booking_status === 'confirmed' ||
        item.booking_status === 'waitlisted'
      ) {
        await fetchJson(`/classes/${item.id}/bookings/me`, { method: 'DELETE' })
        setNotice('Your booking was cancelled.')
      } else {
        const result = await fetchJson<{ status: string }>(
          `/classes/${item.id}/bookings`,
          {
            method: 'POST',
            body: JSON.stringify({ class_id: item.id }),
          },
        )
        setNotice(
          result.status === 'waitlisted'
            ? 'Class full. You joined the waitlist.'
            : 'Your class is confirmed.',
        )
      }
      await load()
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : 'The booking could not be updated.',
      )
    } finally {
      setBusyId(undefined)
    }
  }

  if (!classes && error)
    return (
      <ErrorState
        title="Classes unavailable"
        message={error}
        action={<Button onClick={() => void load()}>Try again</Button>}
      />
    )
  if (!classes)
    return (
      <LoadingState
        title="Loading classes"
        message="Checking schedules and remaining spaces..."
      />
    )
  return (
    <div className="space-y-6 pb-8">
      {error && (
        <Alert title="Booking unsuccessful" variant="error">
          {error}
        </Alert>
      )}
      {notice && (
        <Alert title="Schedule updated" variant="success">
          {notice}
        </Alert>
      )}
      <div>
        <Text tone="eyebrow">Class timetable</Text>
        <h1 className="mt-2 text-3xl font-semibold">Book your next class</h1>
        <Text className="mt-2" tone="muted">
          Capacity and membership access are checked when you book.
        </Text>
      </div>
      {classes.length ? (
        <div className="grid gap-4 md:grid-cols-2">
          {classes.map((item) => (
            <Card key={item.id}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <CardTitle>{item.title}</CardTitle>
                  <Text className="mt-1" tone="muted">
                    {item.branch_name}
                  </Text>
                </div>
                {item.booking_status && (
                  <Badge
                    variant={
                      item.booking_status === 'confirmed'
                        ? 'success'
                        : 'warning'
                    }
                  >
                    {item.booking_status}
                  </Badge>
                )}
              </div>
              <p className="mt-5 font-semibold">{when(item.start_time)}</p>
              <p className="mt-1 text-sm text-slate-600">
                Coach {item.trainer_name}
              </p>
              <p className="mt-3 text-sm">
                {item.available_spots > 0
                  ? `${item.available_spots} of ${item.capacity} spaces left`
                  : 'Full · waitlist available'}
              </p>
              <Button
                className="mt-5"
                fullWidth
                loading={busyId === item.id}
                variant={item.booking_status ? 'secondary' : 'primary'}
                onClick={() => void act(item)}
              >
                {item.booking_status
                  ? 'Cancel booking'
                  : item.available_spots
                    ? 'Book class'
                    : 'Join waitlist'}
              </Button>
            </Card>
          ))}
        </div>
      ) : (
        <EmptyState
          title="No upcoming classes"
          message="New sessions will appear here when staff publish them."
        />
      )}
      <Card>
        <CardTitle>Booking history</CardTitle>
        {history.length ? (
          <ul className="mt-4 divide-y divide-slate-100">
            {history.map((item) => (
              <li
                className="flex flex-wrap justify-between gap-3 py-4"
                key={item.id}
              >
                <div>
                  <p className="font-semibold">{item.class.title}</p>
                  <p className="text-sm text-slate-500">
                    {when(item.class.start_time)} · {item.class.branch_name}
                  </p>
                </div>
                <Badge
                  variant={
                    item.status === 'confirmed'
                      ? 'success'
                      : item.status === 'waitlisted'
                        ? 'warning'
                        : 'neutral'
                  }
                >
                  {item.status}
                </Badge>
              </li>
            ))}
          </ul>
        ) : (
          <Text className="mt-3" tone="muted">
            You have not booked a class yet.
          </Text>
        )}
      </Card>
    </div>
  )
}
