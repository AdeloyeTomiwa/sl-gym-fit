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

type GuestPass = {
  id: number
  guest_name: string
  guest_phone: string | null
  branch_name: string
  valid_from: string
  expires_at: string
  status: string
  token: string | null
}
type GuestData = {
  entitlement: { allowed: number; used: number; remaining: number }
  items: GuestPass[]
}
type Branch = { id: number; name: string }

export function GuestPassesPage() {
  const [data, setData] = useState<GuestData>()
  const [branches, setBranches] = useState<Branch[]>([])
  const [token, setToken] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const load = useCallback(async () => {
    setError('')
    try {
      const [passes, catalog] = await Promise.all([
        fetchJson<GuestData>('/guest-passes/me'),
        fetchJson<{ branches: Branch[] }>('/public/catalog'),
      ])
      setData(passes)
      setBranches(catalog.branches)
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : 'Could not load guest passes.',
      )
    }
  }, [])
  useEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect -- Load guest pass account on mount.
    void load()
  }, [load])
  const create = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const formElement = event.currentTarget
    const form = new FormData(formElement)
    setBusy(true)
    setError('')
    try {
      const created = await fetchJson<{ token: string }>('/guest-passes', {
        method: 'POST',
        body: JSON.stringify({
          branch_id: Number(form.get('branch_id')),
          guest_name: form.get('guest_name'),
          guest_phone: form.get('guest_phone') || null,
          valid_date: form.get('valid_date'),
        }),
      })
      setToken(created.token)
      formElement.reset()
      await load()
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : 'Could not create guest pass.',
      )
    } finally {
      setBusy(false)
    }
  }
  if (!data && error)
    return (
      <ErrorState
        title="Guest passes unavailable"
        message={error}
        action={<Button onClick={() => void load()}>Try again</Button>}
      />
    )
  if (!data)
    return (
      <LoadingState
        title="Loading guest passes"
        message="Calculating your monthly entitlement..."
      />
    )
  return (
    <div className="space-y-6 pb-8">
      {error && (
        <Alert title="Guest pass unavailable" variant="error">
          {error}
        </Alert>
      )}
      {token && (
        <Alert title="Guest pass created" variant="success">
          The pass is ready and remains available in your pass history.
        </Alert>
      )}
      <div>
        <Text tone="eyebrow">Guest benefits</Text>
        <h1 className="mt-2 text-3xl font-semibold">Guest passes</h1>
        <Text className="mt-2" tone="muted">
          Your membership plan controls the monthly allowance and eligible
          branches.
        </Text>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        {[
          ['Monthly allowance', data.entitlement.allowed],
          ['Created this month', data.entitlement.used],
          ['Remaining', data.entitlement.remaining],
        ].map(([label, value]) => (
          <Card key={label}>
            <Text tone="eyebrow">{label}</Text>
            <p className="mt-2 text-3xl font-semibold">{value}</p>
          </Card>
        ))}
      </div>
      <Card>
        <CardTitle>Create a guest pass</CardTitle>
        <form
          className="mt-5 grid gap-4 sm:grid-cols-2"
          onSubmit={(event) => void create(event)}
        >
          <Input label="Guest name" name="guest_name" required />
          <Input label="Guest phone" name="guest_phone" type="tel" />
          <Select label="Branch" name="branch_id" required defaultValue="">
            <option disabled value="">
              Choose a branch
            </option>
            {branches.map((branch) => (
              <option key={branch.id} value={branch.id}>
                {branch.name}
              </option>
            ))}
          </Select>
          <Input label="Visit date" name="valid_date" required type="date" />
          <Button
            disabled={data.entitlement.remaining < 1}
            loading={busy}
            type="submit"
          >
            Create guest pass
          </Button>
        </form>
      </Card>
      <Card>
        <CardTitle>Pass history</CardTitle>
        {data.items.length ? (
          <ul className="mt-4 divide-y divide-slate-100">
            {data.items.map((item) => (
              <li className="py-4" key={item.id}>
                <details className="group">
                  <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-3 rounded-xl px-2 py-2 hover:bg-slate-50">
                    <div>
                      <p className="font-semibold">{item.guest_name}</p>
                      <p className="text-sm text-slate-500">
                        {item.branch_name} /{' '}
                        {new Date(item.valid_from).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <Badge
                        variant={
                          item.status === 'issued' ? 'success' : 'neutral'
                        }
                      >
                        {item.status}
                      </Badge>
                      <span aria-hidden="true" className="text-slate-500">
                        Review
                      </span>
                    </div>
                  </summary>
                  <dl className="mt-3 grid gap-3 rounded-2xl bg-slate-50 p-4 text-sm sm:grid-cols-2">
                    <div>
                      <dt className="text-slate-500">Valid from</dt>
                      <dd className="font-semibold">
                        {new Date(item.valid_from).toLocaleString()}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">Expires</dt>
                      <dd className="font-semibold">
                        {new Date(item.expires_at).toLocaleString()}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">Guest phone</dt>
                      <dd className="font-semibold">
                        {item.guest_phone || 'Not provided'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">Entry code</dt>
                      <dd className="break-all font-mono font-semibold">
                        {item.token ||
                          'Unavailable for passes created before this update'}
                      </dd>
                    </div>
                  </dl>
                </details>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState
            title="No guest passes"
            message="Your created passes will appear here."
          />
        )}
      </Card>
    </div>
  )
}
