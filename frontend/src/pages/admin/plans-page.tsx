import { useCallback, useEffect, useState, type FormEvent } from 'react'
import {
  Alert,
  Badge,
  Button,
  Card,
  Checkbox,
  EmptyState,
  ErrorState,
  Input,
  LoadingState,
  Modal,
  Select,
  Text,
} from '../../components/ui'
import { ApiError, fetchJson } from '../../lib/http-client'
import { formatNaira } from '../../utils/currency'
import type { PublicBranch } from '../../types/public-catalog'

type Plan = {
  id: number
  name: string
  duration_days: number
  price_kobo: number
  joining_fee_kobo: number
  booking_limit_per_week: number
  guest_passes_per_month: number
  freeze_enabled: boolean
  freeze_min_days: number
  freeze_max_days: number
  class_access: boolean
  all_day_access: boolean
  branch_scope: 'all' | 'single' | 'selected'
  available_branch_ids: number[]
  status: 'active' | 'inactive'
}
type Form = Omit<Plan, 'id' | 'price_kobo' | 'joining_fee_kobo'> & {
  price: string
  joiningFee: string
}
const blank: Form = {
  name: '',
  duration_days: 30,
  price: '',
  joiningFee: '0',
  booking_limit_per_week: 3,
  guest_passes_per_month: 0,
  freeze_enabled: false,
  freeze_min_days: 0,
  freeze_max_days: 0,
  class_access: true,
  all_day_access: true,
  branch_scope: 'all',
  available_branch_ids: [],
  status: 'active',
}

function toForm(plan: Plan): Form {
  return {
    ...plan,
    price: String(plan.price_kobo / 100),
    joiningFee: String(plan.joining_fee_kobo / 100),
  }
}

export function PlansAdminPage() {
  const [plans, setPlans] = useState<Plan[]>([])
  const [branches, setBranches] = useState<PublicBranch[]>([])
  const [editing, setEditing] = useState<Plan | null | undefined>(undefined)
  const [form, setForm] = useState<Form>(blank)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [managed, catalog] = await Promise.all([
        fetchJson<{ items: Plan[] }>('/plans'),
        fetchJson<{ branches: PublicBranch[] }>('/public/catalog'),
      ])
      setPlans(managed.items)
      setBranches(catalog.branches)
    } catch (caught) {
      setError(
        caught instanceof ApiError ? caught.message : 'Could not load plans.',
      )
    } finally {
      setLoading(false)
    }
  }, [])
  useEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect -- Load plan administration data on mount.
    void load()
  }, [load])

  function open(plan?: Plan) {
    setForm(plan ? toForm(plan) : blank)
    setEditing(plan ?? null)
    setError('')
  }
  async function submit(event: FormEvent) {
    event.preventDefault()
    setSaving(true)
    setError('')
    const payload = {
      ...form,
      price_kobo: Math.round(Number(form.price) * 100),
      joining_fee_kobo: Math.round(Number(form.joiningFee) * 100),
    }
    delete (payload as Partial<Form>).price
    delete (payload as Partial<Form>).joiningFee
    if (payload.branch_scope === 'all') payload.available_branch_ids = []
    try {
      await fetchJson(editing ? `/plans/${editing.id}` : '/plans', {
        method: editing ? 'PATCH' : 'POST',
        body: JSON.stringify(payload),
      })
      setEditing(undefined)
      setNotice(editing ? 'Plan updated.' : 'Plan created.')
      await load()
    } catch (caught) {
      setError(
        caught instanceof ApiError
          ? caught.message
          : 'Could not save the plan.',
      )
    } finally {
      setSaving(false)
    }
  }
  if (loading)
    return (
      <LoadingState
        title="Loading plans"
        message="Loading membership plan data…"
      />
    )
  if (error && editing === undefined)
    return (
      <ErrorState
        title="Could not load plans"
        message={error}
        action={<Button onClick={() => void load()}>Try again</Button>}
      />
    )
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Text tone="eyebrow">Membership catalogue</Text>
          <h1 className="mt-2 text-3xl font-bold">Membership plans</h1>
          <Text className="mt-2" tone="muted">
            Prices, access and benefits are stored in MySQL and published
            through the API.
          </Text>
        </div>
        <Button onClick={() => open()}>Create plan</Button>
      </div>
      {notice && (
        <Alert title="Saved" variant="success">
          {notice}
        </Alert>
      )}
      {plans.length === 0 ? (
        <EmptyState
          title="No plans configured"
          message="Create the first membership plan."
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {plans.map((plan) => (
            <Card key={plan.id}>
              <div className="flex justify-between gap-4">
                <div>
                  <h2 className="text-xl font-semibold">{plan.name}</h2>
                  <Text className="mt-1" tone="muted">
                    {formatNaira(plan.price_kobo / 100)} for{' '}
                    {plan.duration_days} days
                  </Text>
                </div>
                <Badge
                  variant={plan.status === 'active' ? 'success' : 'neutral'}
                >
                  {plan.status}
                </Badge>
              </div>
              <Text className="mt-4">
                Joining fee: {formatNaira(plan.joining_fee_kobo / 100)} ·{' '}
                {plan.booking_limit_per_week} classes/week ·{' '}
                {plan.guest_passes_per_month} guests/month
              </Text>
              <div className="mt-3 flex flex-wrap gap-2">
                <Badge>{plan.branch_scope} branches</Badge>
                <Badge>
                  {plan.class_access ? 'Classes included' : 'Gym only'}
                </Badge>
                {plan.freeze_enabled && (
                  <Badge>
                    Freeze {plan.freeze_min_days}–{plan.freeze_max_days} days
                  </Badge>
                )}
              </div>
              <Button
                className="mt-5"
                variant="secondary"
                onClick={() => open(plan)}
              >
                Edit plan
              </Button>
            </Card>
          ))}
        </div>
      )}
      <Modal
        open={editing !== undefined}
        title={editing ? `Edit ${editing.name}` : 'Create membership plan'}
        description="All prices are saved as integer kobo and served by Flask."
        onClose={() => setEditing(undefined)}
      >
        <form className="space-y-4" onSubmit={submit}>
          {error && (
            <Alert title="Could not save" variant="error">
              {error}
            </Alert>
          )}
          <Input
            required
            label="Plan name"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              required
              min="0"
              step="0.01"
              type="number"
              label="Price (NGN)"
              value={form.price}
              onChange={(e) => setForm({ ...form, price: e.target.value })}
            />
            <Input
              min="0"
              step="0.01"
              type="number"
              label="Joining fee (NGN)"
              value={form.joiningFee}
              onChange={(e) => setForm({ ...form, joiningFee: e.target.value })}
            />
            <Input
              required
              min="1"
              type="number"
              label="Duration (days)"
              value={form.duration_days}
              onChange={(e) =>
                setForm({ ...form, duration_days: Number(e.target.value) })
              }
            />
            <Input
              required
              min="0"
              type="number"
              label="Class bookings per week"
              value={form.booking_limit_per_week}
              onChange={(e) =>
                setForm({
                  ...form,
                  booking_limit_per_week: Number(e.target.value),
                })
              }
            />
            <Input
              min="0"
              type="number"
              label="Guest passes per month"
              value={form.guest_passes_per_month}
              onChange={(e) =>
                setForm({
                  ...form,
                  guest_passes_per_month: Number(e.target.value),
                })
              }
            />
            <Select
              label="Status"
              value={form.status}
              onChange={(e) =>
                setForm({ ...form, status: e.target.value as Plan['status'] })
              }
            >
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </Select>
          </div>
          <Checkbox
            label="Include group classes"
            checked={form.class_access}
            onChange={(e) =>
              setForm({ ...form, class_access: e.target.checked })
            }
          />
          <Checkbox
            label="Allow all-day access"
            checked={form.all_day_access}
            onChange={(e) =>
              setForm({ ...form, all_day_access: e.target.checked })
            }
          />
          <Checkbox
            label="Allow membership freezes"
            checked={form.freeze_enabled}
            onChange={(e) =>
              setForm({ ...form, freeze_enabled: e.target.checked })
            }
          />
          {form.freeze_enabled && (
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                min="0"
                type="number"
                label="Minimum freeze days"
                value={form.freeze_min_days}
                onChange={(e) =>
                  setForm({ ...form, freeze_min_days: Number(e.target.value) })
                }
              />
              <Input
                min="0"
                type="number"
                label="Maximum freeze days"
                value={form.freeze_max_days}
                onChange={(e) =>
                  setForm({ ...form, freeze_max_days: Number(e.target.value) })
                }
              />
            </div>
          )}
          <Select
            label="Branch access"
            value={form.branch_scope}
            onChange={(e) =>
              setForm({
                ...form,
                branch_scope: e.target.value as Plan['branch_scope'],
                available_branch_ids: [],
              })
            }
          >
            <option value="all">All branches</option>
            <option value="single">One branch</option>
            <option value="selected">Selected branches</option>
          </Select>
          {form.branch_scope !== 'all' && (
            <fieldset className="space-y-2">
              <legend className="font-semibold">Included branches</legend>
              {branches.map((branch) => (
                <Checkbox
                  key={branch.id}
                  label={`${branch.name}, ${branch.city}, ${branch.state}`}
                  checked={form.available_branch_ids.includes(branch.id)}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      available_branch_ids: e.target.checked
                        ? form.branch_scope === 'single'
                          ? [branch.id]
                          : [...form.available_branch_ids, branch.id]
                        : form.available_branch_ids.filter(
                            (id) => id !== branch.id,
                          ),
                    })
                  }
                />
              ))}
            </fieldset>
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
              {saving ? 'Saving…' : 'Save plan'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
