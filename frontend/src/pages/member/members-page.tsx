import { useCallback, useEffect, useState, type FormEvent } from 'react'
import {
  Badge,
  Button,
  Card,
  CardDescription,
  CardTitle,
  EmptyState,
  ErrorState,
  Input,
  LoadingState,
  Modal,
  Select,
  Table,
  TableContainer,
} from '../../components/ui'
import { fetchJson } from '../../lib/http-client'

type Member = {
  id: number
  full_name: string
  email: string
  is_active: boolean
  joined_at: string
  profile: null | {
    membership_number: string
    phone: string | null
    preferred_branch: string | null
  }
  membership: null | {
    status: string
    plan_name: string
    home_branch: string | null
    start_date: string
    end_date: string | null
  }
}
type MemberPage = {
  items: Member[]
  page: number
  per_page: number
  total: number
  pages: number
}
const date = (value: string | null | undefined) =>
  value ? new Date(value).toLocaleDateString() : 'Not available'

export function MembersPage() {
  const [data, setData] = useState<MemberPage | null>(null)
  const [selected, setSelected] = useState<Member | null>(null)
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('all')
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    try {
      const query = new URLSearchParams({
        page: String(page),
        per_page: '20',
        account_status: status,
      })
      if (search) query.set('search', search)
      setData(await fetchJson<MemberPage>(`/members?${query}`))
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : 'Could not load members.',
      )
    } finally {
      setLoading(false)
    }
  }, [page, search, status])
  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0)
    return () => window.clearTimeout(timer)
  }, [load])

  function submit(event: FormEvent) {
    event.preventDefault()
    const nextSearch = searchInput.trim()
    setLoading(true)
    setError('')
    setPage(1)
    setSearch(nextSearch)
    if (nextSearch === search && page === 1) void load()
  }
  if (loading && !data)
    return (
      <LoadingState
        title="Loading members"
        message="Loading the member directory..."
      />
    )
  if (error && !data)
    return (
      <ErrorState
        title="Member directory unavailable"
        message={error}
        action={
          <Button
            onClick={() => {
              setLoading(true)
              setError('')
              void load()
            }}
          >
            Try again
          </Button>
        }
      />
    )

  return (
    <Card>
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <CardTitle className="text-2xl">Member directory</CardTitle>
          <CardDescription>
            Search real member records and review account, branch and membership
            details.
          </CardDescription>
        </div>
        <p className="text-sm font-semibold text-slate-700">
          {data?.total ?? 0} members
        </p>
      </div>
      <form
        className="mt-6 grid gap-3 md:grid-cols-[1fr_13rem_auto]"
        onSubmit={submit}
      >
        <Input
          label="Search members"
          hint="Search by name, email, phone or membership number."
          value={searchInput}
          onChange={(event) => setSearchInput(event.target.value)}
        />
        <Select
          label="Account status"
          value={status}
          onChange={(event) => {
            setLoading(true)
            setError('')
            setStatus(event.target.value)
            setPage(1)
          }}
        >
          <option value="all">All accounts</option>
          <option value="active">Active accounts</option>
          <option value="suspended">Suspended accounts</option>
        </Select>
        <Button className="md:self-end" type="submit" loading={loading}>
          Search
        </Button>
      </form>
      {error && <p className="mt-4 text-sm text-red-700">{error}</p>}
      {data?.items.length ? (
        <TableContainer className="mt-6">
          <Table>
            <thead className="bg-slate-50/80">
              <tr>
                <th className="px-4 py-3">Member</th>
                <th className="px-4 py-3">Branch</th>
                <th className="px-4 py-3">Plan</th>
                <th className="px-4 py-3">Membership</th>
                <th className="px-4 py-3">Account</th>
                <th className="px-4 py-3">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white/70">
              {data.items.map((member) => (
                <tr key={member.id}>
                  <td className="px-4 py-3">
                    <strong className="block text-slate-950">
                      {member.full_name}
                    </strong>
                    <span className="text-sm text-slate-600">
                      {member.email}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    {member.membership?.home_branch ??
                      member.profile?.preferred_branch ??
                      'Unassigned'}
                  </td>
                  <td className="px-4 py-3">
                    {member.membership?.plan_name ?? 'No plan'}
                  </td>
                  <td className="px-4 py-3">
                    <Badge
                      variant={
                        member.membership?.status === 'active'
                          ? 'success'
                          : 'neutral'
                      }
                    >
                      {member.membership?.status ?? 'none'}
                    </Badge>
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant={member.is_active ? 'success' : 'warning'}>
                      {member.is_active ? 'active' : 'suspended'}
                    </Badge>
                  </td>
                  <td className="px-4 py-3">
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => setSelected(member)}
                    >
                      View details
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        </TableContainer>
      ) : (
        <div className="mt-6">
          <EmptyState
            message="Try a different name, email, phone, membership number or account status."
            title="No members found"
          />
        </div>
      )}
      {(data?.pages ?? 0) > 1 && (
        <div className="mt-5 flex items-center justify-between gap-3">
          <Button
            size="sm"
            variant="secondary"
            disabled={page <= 1 || loading}
            onClick={() => {
              setLoading(true)
              setError('')
              setPage((value) => value - 1)
            }}
          >
            Previous
          </Button>
          <span className="text-sm text-slate-600">
            Page {data?.page} of {data?.pages}
          </span>
          <Button
            size="sm"
            variant="secondary"
            disabled={page >= (data?.pages ?? 1) || loading}
            onClick={() => {
              setLoading(true)
              setError('')
              setPage((value) => value + 1)
            }}
          >
            Next
          </Button>
        </div>
      )}
      <Modal
        open={Boolean(selected)}
        title={selected?.full_name ?? 'Member details'}
        description="Database-backed account and membership information."
        onClose={() => setSelected(null)}
      >
        {selected && (
          <dl className="grid gap-4 sm:grid-cols-2">
            {[
              ['Email', selected.email],
              ['Phone', selected.profile?.phone ?? 'Not provided'],
              [
                'Membership number',
                selected.profile?.membership_number ?? 'Profile incomplete',
              ],
              [
                'Preferred branch',
                selected.profile?.preferred_branch ?? 'Unassigned',
              ],
              ['Plan', selected.membership?.plan_name ?? 'No membership'],
              ['Home branch', selected.membership?.home_branch ?? 'Unassigned'],
              ['Membership start', date(selected.membership?.start_date)],
              ['Membership expiry', date(selected.membership?.end_date)],
              ['Joined', date(selected.joined_at)],
            ].map(([label, value]) => (
              <div key={label}>
                <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  {label}
                </dt>
                <dd className="mt-1 text-sm text-slate-950">{value}</dd>
              </div>
            ))}
          </dl>
        )}
      </Modal>
    </Card>
  )
}
