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

type Branch = { id: number; name: string }
type Pass = {
  id: number
  guest_name: string
  guest_phone: string | null
  member_name: string
  branch_name: string
  valid_from: string
  status: string
}

export function GuestPassAdminPage() {
  const [branches, setBranches] = useState<Branch[]>([])
  const [branchId, setBranchId] = useState('')
  const [items, setItems] = useState<Pass[]>()
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const load = useCallback(
    async (selected?: string) => {
      setError('')
      try {
        const catalog = await fetchJson<{ branches: Branch[] }>(
          '/public/catalog',
        )
        const id = selected || branchId || String(catalog.branches[0]?.id ?? '')
        setBranches(catalog.branches)
        setBranchId(id)
        const result = await fetchJson<{ items: Pass[] }>(
          `/guest-passes${id ? `?branch_id=${id}` : ''}`,
        )
        setItems(result.items)
      } catch (cause) {
        setError(
          cause instanceof Error
            ? cause.message
            : 'Could not load guest passes.',
        )
      }
    },
    [branchId],
  )
  useEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect -- Load admin guest pass list on mount.
    void load()
  }, [load])
  const redeem = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setBusy(true)
    setError('')
    try {
      await fetchJson('/guest-passes/redemptions', {
        method: 'POST',
        body: JSON.stringify({
          branch_id: Number(branchId),
          token: form.get('token'),
        }),
      })
      setNotice('Guest pass accepted and marked as used.')
      event.currentTarget.reset()
      await load()
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : 'Guest pass could not be used.',
      )
    } finally {
      setBusy(false)
    }
  }
  if (!items && error)
    return (
      <ErrorState
        title="Guest access unavailable"
        message={error}
        action={<Button onClick={() => void load()}>Try again</Button>}
      />
    )
  if (!items)
    return (
      <LoadingState
        title="Loading guest access"
        message="Preparing branch guest passes..."
      />
    )
  return (
    <div className="space-y-6 pb-8">
      {error && (
        <Alert title="Guest access unsuccessful" variant="error">
          {error}
        </Alert>
      )}
      {notice && (
        <Alert title="Guest checked in" variant="success">
          {notice}
        </Alert>
      )}
      <div>
        <Text tone="eyebrow">Guest operations</Text>
        <h1 className="mt-2 text-3xl font-semibold">Guest pass visibility</h1>
      </div>
      <Card>
        <div className="grid gap-4 sm:grid-cols-2">
          <Select
            label="Branch"
            value={branchId}
            onChange={(event) => {
              setBranchId(event.target.value)
              void load(event.target.value)
            }}
          >
            {branches.map((branch) => (
              <option key={branch.id} value={branch.id}>
                {branch.name}
              </option>
            ))}
          </Select>
          <form
            className="flex items-end gap-3"
            onSubmit={(event) => void redeem(event)}
          >
            <Input
              className="flex-1"
              label="Guest entry code"
              name="token"
              required
            />
            <Button loading={busy} type="submit">
              Use pass
            </Button>
          </form>
        </div>
      </Card>
      <Card>
        <CardTitle>Branch guest passes</CardTitle>
        {items.length ? (
          <ul className="mt-4 divide-y divide-slate-100">
            {items.map((item) => (
              <li
                className="flex flex-wrap justify-between gap-3 py-4"
                key={item.id}
              >
                <div>
                  <p className="font-semibold">{item.guest_name}</p>
                  <p className="text-sm text-slate-500">
                    Host: {item.member_name} / {item.branch_name}
                  </p>
                </div>
                <Badge
                  variant={item.status === 'issued' ? 'success' : 'neutral'}
                >
                  {item.status}
                </Badge>
              </li>
            ))}
          </ul>
        ) : (
          <Text className="mt-3" tone="muted">
            No guest passes are visible for this branch.
          </Text>
        )}
      </Card>
    </div>
  )
}
