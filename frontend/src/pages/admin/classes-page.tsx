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
} from '../../components/ui'
import { fetchJson } from '../../lib/http-client'

type GymClass = {
  id: number
  title: string
  trainer_name: string
  trainer_id: number | null
  branch_id: number
  branch_name: string
  start_time: string
  end_time: string | null
  capacity: number
  confirmed_count: number
  status: string
}
type Catalog = {
  branches: Array<{ id: number; name: string }>
  trainers: Array<{ id: number; name: string; branch_id: number | null }>
}

const localValue = (value: string | null) =>
  value ? new Date(value).toISOString().slice(0, 16) : ''

export function ClassesAdminPage() {
  const [items, setItems] = useState<GymClass[]>()
  const [catalog, setCatalog] = useState<Catalog>({
    branches: [],
    trainers: [],
  })
  const [editing, setEditing] = useState<GymClass>()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const load = useCallback(async () => {
    setError('')
    try {
      const [classes, publicCatalog] = await Promise.all([
        fetchJson<{ items: GymClass[] }>('/classes'),
        fetchJson<Catalog>('/public/catalog'),
      ])
      setItems(classes.items)
      setCatalog(publicCatalog)
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : 'Could not load classes.',
      )
    }
  }, [])
  useEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect -- Load class operations on mount.
    void load()
  }, [load])
  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setBusy(true)
    setError('')
    const form = new FormData(event.currentTarget)
    const payload = {
      title: form.get('title'),
      branch_id: Number(form.get('branch_id')),
      trainer_id: form.get('trainer_id')
        ? Number(form.get('trainer_id'))
        : null,
      trainer_name: form.get('trainer_name'),
      start_time: new Date(String(form.get('start_time'))).toISOString(),
      end_time: form.get('end_time')
        ? new Date(String(form.get('end_time'))).toISOString()
        : null,
      capacity: Number(form.get('capacity')),
      ...(editing ? { status: form.get('status') } : {}),
    }
    try {
      await fetchJson(editing ? `/classes/${editing.id}` : '/classes', {
        method: editing ? 'PATCH' : 'POST',
        body: JSON.stringify(payload),
      })
      setEditing(undefined)
      event.currentTarget.reset()
      await load()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not save class.')
    } finally {
      setBusy(false)
    }
  }
  if (!items && error)
    return (
      <ErrorState
        title="Class operations unavailable"
        message={error}
        action={<Button onClick={() => void load()}>Try again</Button>}
      />
    )
  if (!items)
    return (
      <LoadingState
        title="Loading class operations"
        message="Loading timetable and trainers..."
      />
    )
  return (
    <div className="space-y-6 pb-8">
      {error && (
        <Alert title="Class update unsuccessful" variant="error">
          {error}
        </Alert>
      )}
      <div>
        <Text tone="eyebrow">Class operations</Text>
        <h1 className="mt-2 text-3xl font-semibold">Schedule and capacity</h1>
      </div>
      <Card>
        <CardTitle>
          {editing ? `Edit ${editing.title}` : 'Create a class'}
        </CardTitle>
        <form
          className="mt-5 grid gap-4 md:grid-cols-2"
          key={editing?.id ?? 'new'}
          onSubmit={save}
        >
          <Input
            defaultValue={editing?.title}
            label="Class title"
            name="title"
            required
          />
          <Select
            defaultValue={editing?.branch_id}
            label="Branch"
            name="branch_id"
            required
          >
            <option value="">Choose branch</option>
            {catalog.branches.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </Select>
          <Select
            defaultValue={editing?.trainer_id ?? ''}
            label="Assigned trainer"
            name="trainer_id"
          >
            <option value="">Use trainer name</option>
            {catalog.trainers.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </Select>
          <Input
            defaultValue={editing?.trainer_name}
            label="Trainer display name"
            name="trainer_name"
          />
          <Input
            defaultValue={localValue(editing?.start_time ?? null)}
            label="Starts"
            name="start_time"
            required
            type="datetime-local"
          />
          <Input
            defaultValue={localValue(editing?.end_time ?? null)}
            label="Ends"
            name="end_time"
            type="datetime-local"
          />
          <Input
            defaultValue={editing?.capacity ?? 20}
            label="Capacity"
            min={1}
            name="capacity"
            required
            type="number"
          />
          {editing && (
            <Select defaultValue={editing.status} label="Status" name="status">
              <option value="scheduled">Scheduled</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </Select>
          )}
          <div className="flex flex-wrap gap-3 md:col-span-2">
            <Button loading={busy} type="submit">
              {editing ? 'Save class' : 'Create class'}
            </Button>
            {editing && (
              <Button onClick={() => setEditing(undefined)} variant="secondary">
                Cancel edit
              </Button>
            )}
          </div>
        </form>
      </Card>
      {items.length === 0 ? (
        <EmptyState
          title="No classes scheduled"
          message="Create the first class to publish it to the member schedule."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {items.map((item) => (
            <Card key={item.id}>
              <div className="flex justify-between gap-3">
                <div>
                  <CardTitle>{item.title}</CardTitle>
                  <Text className="mt-1" tone="muted">
                    {item.branch_name} · {item.trainer_name}
                  </Text>
                </div>
                <Badge
                  variant={item.status === 'scheduled' ? 'success' : 'neutral'}
                >
                  {item.status}
                </Badge>
              </div>
              <p className="mt-4 text-sm">
                {new Date(item.start_time).toLocaleString()} ·{' '}
                {item.confirmed_count}/{item.capacity} confirmed
              </p>
              <Button
                className="mt-4"
                onClick={() => setEditing(item)}
                variant="secondary"
              >
                Edit class
              </Button>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
