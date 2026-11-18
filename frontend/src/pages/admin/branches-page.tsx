import { useCallback, useEffect, useState, type FormEvent } from 'react'
import {
  Alert,
  Badge,
  Button,
  Card,
  CardTitle,
  Checkbox,
  EmptyState,
  ErrorState,
  Input,
  LoadingState,
  Modal,
  Select,
  Text,
} from '../../components/ui'
import { useAuth } from '../../features/auth/auth-context'
import { usePublicCatalog } from '../../hooks/use-public-catalog'
import { ApiError, fetchJson } from '../../lib/http-client'

type Branch = {
  id: number
  name: string
  city: string
  state: string
  country_code: string
  address: string
  phone: string | null
  opening_hours: Record<string, string>
  facilities: string[]
  status: 'active' | 'inactive'
  available_plan_ids: number[]
}

type BranchForm = {
  name: string
  city: string
  state: string
  address: string
  phone: string
  weekdays: string
  saturday: string
  sunday: string
  facilities: string
  status: Branch['status']
  availablePlanIds: number[]
}

const emptyForm: BranchForm = {
  name: '',
  city: '',
  state: '',
  address: '',
  phone: '',
  weekdays: '05:30–22:00',
  saturday: '07:00–20:00',
  sunday: '08:00–18:00',
  facilities: '',
  status: 'active',
  availablePlanIds: [],
}

function formFromBranch(branch: Branch): BranchForm {
  return {
    name: branch.name,
    city: branch.city,
    state: branch.state,
    address: branch.address,
    phone: branch.phone ?? '',
    weekdays: branch.opening_hours.weekdays ?? '',
    saturday: branch.opening_hours.saturday ?? '',
    sunday: branch.opening_hours.sunday ?? '',
    facilities: branch.facilities.join(', '),
    status: branch.status,
    availablePlanIds: branch.available_plan_ids,
  }
}

export function BranchesPage() {
  const { user } = useAuth()
  const catalog = usePublicCatalog()
  const [branches, setBranches] = useState<Branch[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [editing, setEditing] = useState<Branch | null | undefined>(undefined)
  const [form, setForm] = useState<BranchForm>(emptyForm)
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const response = await fetchJson<{ items: Branch[] }>('/branches')
      setBranches(response.items)
    } catch (caught) {
      setError(
        caught instanceof ApiError
          ? caught.message
          : 'Could not load branches.',
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect -- Load the protected API on mount.
    void load()
  }, [load])

  function openCreate() {
    setForm(emptyForm)
    setEditing(null)
    setError('')
  }

  function openEdit(branch: Branch) {
    setForm(formFromBranch(branch))
    setEditing(branch)
    setError('')
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    setSaving(true)
    setError('')
    const payload: Record<string, unknown> = {
      name: form.name,
      city: form.city,
      state: form.state,
      address: form.address,
      phone: form.phone || null,
      opening_hours: {
        weekdays: form.weekdays,
        saturday: form.saturday,
        sunday: form.sunday,
      },
      facilities: form.facilities
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean),
    }
    if (user?.role === 'super_admin') {
      payload.status = form.status
      payload.available_plan_ids = form.availablePlanIds
    }
    try {
      await fetchJson(editing ? `/branches/${editing.id}` : '/branches', {
        method: editing ? 'PATCH' : 'POST',
        body: JSON.stringify(payload),
      })
      setEditing(undefined)
      setNotice(editing ? 'Branch updated.' : 'Branch created.')
      await load()
    } catch (caught) {
      setError(
        caught instanceof ApiError
          ? caught.message
          : 'Could not save the branch.',
      )
    } finally {
      setSaving(false)
    }
  }

  if (loading)
    return (
      <LoadingState
        title="Loading branches"
        message="Loading branch operations…"
      />
    )
  if (error && editing === undefined)
    return (
      <ErrorState
        title="Could not load branches"
        message={error}
        action={<Button onClick={() => void load()}>Try again</Button>}
      />
    )

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Text tone="eyebrow">Nigeria branch network</Text>
          <h1 className="mt-2 text-3xl font-bold">Branch management</h1>
          <Text className="mt-2" tone="muted">
            Manage locations, hours, facilities and membership access.
          </Text>
        </div>
        {user?.role === 'super_admin' && (
          <Button onClick={openCreate}>Create branch</Button>
        )}
      </div>
      {notice && (
        <Alert title="Saved" variant="success">
          {notice}
        </Alert>
      )}
      {branches.length === 0 ? (
        <EmptyState
          title="No branches configured"
          message="Create the first Nigerian location."
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {branches.map((branch) => (
            <Card key={branch.id}>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <CardTitle>{branch.name}</CardTitle>
                  <Text className="mt-1" tone="muted">
                    {branch.city}, {branch.state} · {branch.country_code}
                  </Text>
                </div>
                <Badge
                  variant={branch.status === 'active' ? 'success' : 'neutral'}
                >
                  {branch.status}
                </Badge>
              </div>
              <Text className="mt-4">{branch.address}</Text>
              <Text className="mt-2" tone="muted">
                {branch.phone || 'No phone number'} ·{' '}
                {branch.available_plan_ids.length} plans
              </Text>
              <div className="mt-3 flex flex-wrap gap-2">
                {branch.facilities.map((facility) => (
                  <Badge key={facility}>{facility}</Badge>
                ))}
              </div>
              <Button
                className="mt-5"
                variant="secondary"
                onClick={() => openEdit(branch)}
              >
                Edit branch
              </Button>
            </Card>
          ))}
        </div>
      )}
      <Modal
        open={editing !== undefined}
        title={editing ? `Edit ${editing.name}` : 'Create branch'}
        description="Use the city and state fields for locations anywhere in Nigeria."
        onClose={() => setEditing(undefined)}
      >
        <form className="space-y-4" onSubmit={submit}>
          {error && (
            <Alert title="Could not save" variant="error">
              {error}
            </Alert>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              required
              label="Branch name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
            <Input
              required
              label="City"
              value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
            />
            <Input
              required
              label="State or FCT"
              value={form.state}
              onChange={(e) => setForm({ ...form, state: e.target.value })}
            />
            <Input
              label="Phone"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
            />
          </div>
          <Input
            required
            label="Street address"
            value={form.address}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
          />
          <div className="grid gap-4 sm:grid-cols-3">
            <Input
              label="Weekdays"
              value={form.weekdays}
              onChange={(e) => setForm({ ...form, weekdays: e.target.value })}
            />
            <Input
              label="Saturday"
              value={form.saturday}
              onChange={(e) => setForm({ ...form, saturday: e.target.value })}
            />
            <Input
              label="Sunday"
              value={form.sunday}
              onChange={(e) => setForm({ ...form, sunday: e.target.value })}
            />
          </div>
          <Input
            label="Facilities"
            hint="Separate facilities with commas."
            value={form.facilities}
            onChange={(e) => setForm({ ...form, facilities: e.target.value })}
          />
          {user?.role === 'super_admin' && (
            <>
              <Select
                label="Status"
                value={form.status}
                onChange={(e) =>
                  setForm({
                    ...form,
                    status: e.target.value as Branch['status'],
                  })
                }
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </Select>
              <fieldset className="space-y-2">
                <legend className="mb-2 font-semibold">Available plans</legend>
                {(catalog.data?.plans ?? []).map((plan) => (
                  <Checkbox
                    key={plan.id}
                    label={plan.name}
                    checked={form.availablePlanIds.includes(plan.id)}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        availablePlanIds: e.target.checked
                          ? [...form.availablePlanIds, plan.id]
                          : form.availablePlanIds.filter(
                              (id) => id !== plan.id,
                            ),
                      })
                    }
                  />
                ))}
              </fieldset>
            </>
          )}
          <div className="flex justify-end gap-3">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setEditing(undefined)}
            >
              Cancel
            </Button>
            <Button disabled={saving} type="submit">
              {saving ? 'Saving…' : 'Save branch'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
