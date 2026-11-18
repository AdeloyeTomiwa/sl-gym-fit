/* oxlint-disable react/set-state-in-effect -- API responses synchronize finance state. */
import { useCallback, useEffect, useState } from 'react'
import {
  Alert,
  Badge,
  Button,
  Card,
  ConfirmationDialog,
  EmptyState,
  ErrorState,
  Input,
  LoadingState,
  Modal,
  Select,
  Table,
  TableContainer,
  Text,
} from '../../components/ui'
import { fetchJson } from '../../lib/http-client'

type Branch = { id: number; name: string }
type Transaction = {
  id: number
  reference: string
  status: string
  amount_kobo: number
  currency: string
  membership_action: string
  billing_email: string | null
  created_at: string
  paid_at: string | null
  verified_at: string | null
  member: { id: number; name: string; email: string }
  plan: { id: number; name: string }
  branch: Branch | null
  invoice: {
    id: number
    number: string
    status: string
    issued_at: string | null
    paid_at: string | null
    line_items: Record<string, unknown> | null
  } | null
  receipt_number: string | null
  activated_membership_id: number | null
}
type FinanceData = {
  items: Transaction[]
  summary: {
    transaction_count: number
    paid_count: number
    failed_count: number
    pending_count: number
    refunded_count: number
    gross_revenue_kobo: number
    refunded_kobo: number
  }
  pagination: { page: number; per_page: number; pages: number; total: number }
}
const money = (value: number) =>
  new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    maximumFractionDigits: 0,
  }).format(value / 100)
const dateTime = (value: string | null) =>
  value ? new Date(value).toLocaleString('en-NG') : 'Not available'

export function BillingPage() {
  const [data, setData] = useState<FinanceData>()
  const [branches, setBranches] = useState<Branch[]>([])
  const [status, setStatus] = useState('')
  const [branchId, setBranchId] = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [search, setSearch] = useState('')
  const [detail, setDetail] = useState<Transaction | null>(null)
  const [refund, setRefund] = useState<Transaction | null>(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const load = useCallback(
    async (page = 1) => {
      setError('')
      const params = new URLSearchParams({ page: String(page) })
      if (status) params.set('status', status)
      if (branchId) params.set('branch_id', branchId)
      if (dateFrom) params.set('date_from', dateFrom)
      if (dateTo) params.set('date_to', dateTo)
      if (search.trim()) params.set('search', search.trim())
      try {
        setData(await fetchJson<FinanceData>(`/payments?${params}`))
      } catch (cause) {
        setError(
          cause instanceof Error
            ? cause.message
            : 'Could not load finance records.',
        )
      }
    },
    [branchId, dateFrom, dateTo, search, status],
  )
  useEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect -- Load finance data on mount and filter changes.
    void Promise.all([
      load(),
      fetchJson<{ branches: Branch[] }>('/public/catalog').then((value) =>
        setBranches(value.branches),
      ),
    ]).catch(() => setError('Could not load finance records.'))
  }, [load])
  const openDetail = async (id: number) => {
    try {
      setDetail(await fetchJson<Transaction>(`/payments/${id}`))
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : 'Could not load transaction.',
      )
    }
  }
  const confirmRefund = async () => {
    if (!refund) return
    setBusy(true)
    setError('')
    setNotice('')
    try {
      await fetchJson(`/payments/${refund.id}/refund`, { method: 'POST' })
      setRefund(null)
      setDetail(null)
      setNotice(`Refund recorded for ${refund.reference}.`)
      await load(data?.pagination.page ?? 1)
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : 'Refund could not be initiated.',
      )
    } finally {
      setBusy(false)
    }
  }
  if (!data && error)
    return (
      <ErrorState
        title="Finance data unavailable"
        message={error}
        action={<Button onClick={() => void load()}>Try again</Button>}
      />
    )
  if (!data)
    return (
      <LoadingState
        title="Loading finance workspace"
        message="Retrieving transactions and invoices..."
      />
    )
  const summary = data.summary
  return (
    <div className="space-y-6 pb-8">
      {error && (
        <Alert title="Finance data unavailable" variant="error">
          {error}
        </Alert>
      )}
      {notice && (
        <Alert title="Finance record updated" variant="success">
          {notice}
        </Alert>
      )}
      <div>
        <Text tone="eyebrow">Payment & finance management</Text>
        <h1 className="mt-2 text-3xl font-semibold">
          Transactions and revenue
        </h1>
        <p className="mt-2 text-slate-600">
          Review payments, invoices, failures, references, and full refunds.
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card>
          <Text tone="muted">Gross paid revenue</Text>
          <p className="mt-2 text-2xl font-semibold">
            {money(summary.gross_revenue_kobo)}
          </p>
        </Card>
        <Card>
          <Text tone="muted">Paid transactions</Text>
          <p className="mt-2 text-2xl font-semibold">{summary.paid_count}</p>
        </Card>
        <Card>
          <Text tone="muted">Failed / pending</Text>
          <p className="mt-2 text-2xl font-semibold">
            {summary.failed_count} / {summary.pending_count}
          </p>
        </Card>
        <Card>
          <Text tone="muted">Refunded</Text>
          <p className="mt-2 text-2xl font-semibold">
            {money(summary.refunded_kobo)}
          </p>
        </Card>
      </div>
      <Card>
        <form
          className="grid gap-4 md:grid-cols-2 xl:grid-cols-5"
          onSubmit={(event) => {
            event.preventDefault()
            void load()
          }}
        >
          <Input
            label="Reference, member or email"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <Select
            label="Payment status"
            value={status}
            onChange={(event) => setStatus(event.target.value)}
          >
            <option value="">All statuses</option>
            {['paid', 'pending', 'failed', 'abandoned', 'refunded'].map(
              (item) => (
                <option key={item}>{item}</option>
              ),
            )}
          </Select>
          <Select
            label="Branch"
            value={branchId}
            onChange={(event) => setBranchId(event.target.value)}
          >
            <option value="">All branches</option>
            {branches.map((branch) => (
              <option key={branch.id} value={branch.id}>
                {branch.name}
              </option>
            ))}
          </Select>
          <Input
            label="From"
            type="date"
            value={dateFrom}
            onChange={(event) => setDateFrom(event.target.value)}
          />
          <Input
            label="To"
            type="date"
            value={dateTo}
            onChange={(event) => setDateTo(event.target.value)}
          />
          <div className="flex flex-wrap gap-2 md:col-span-2 xl:col-span-5">
            <Button type="submit">Apply filters</Button>
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                setStatus('')
                setBranchId('')
                setDateFrom('')
                setDateTo('')
                setSearch('')
              }}
            >
              Clear
            </Button>
          </div>
        </form>
      </Card>
      {data.items.length ? (
        <TableContainer>
          <Table>
            <thead>
              <tr className="text-slate-600">
                {[
                  'Reference',
                  'Member',
                  'Branch / plan',
                  'Invoice',
                  'Status',
                  'Amount',
                  'Date',
                  'Actions',
                ].map((label) => (
                  <th className="px-4 py-3" key={label}>
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.items.map((item) => (
                <tr key={item.id}>
                  <td className="px-4 py-3 font-mono text-xs">
                    {item.reference}
                  </td>
                  <td className="px-4 py-3">
                    <strong>{item.member.name}</strong>
                    <br />
                    <span className="text-xs text-slate-500">
                      {item.member.email}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    {item.branch?.name ?? 'No branch'}
                    <br />
                    <span className="text-xs text-slate-500">
                      {item.plan.name}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    {item.invoice?.number ?? 'Not available'}
                    <br />
                    <span className="text-xs text-slate-500">
                      {item.invoice?.status ?? ''}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <Badge>{item.status}</Badge>
                  </td>
                  <td className="px-4 py-3 font-semibold">
                    {money(item.amount_kobo)}
                  </td>
                  <td className="px-4 py-3">{dateTime(item.created_at)}</td>
                  <td className="px-4 py-3">
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => void openDetail(item.id)}
                    >
                      Details
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        </TableContainer>
      ) : (
        <EmptyState
          title="No transactions found"
          message="Change the filters or date range to find finance records."
        />
      )}
      {data.pagination.pages > 1 && (
        <div className="flex items-center justify-between">
          <Button
            disabled={data.pagination.page <= 1}
            variant="secondary"
            onClick={() => void load(data.pagination.page - 1)}
          >
            Previous
          </Button>
          <span>
            Page {data.pagination.page} of {data.pagination.pages}
          </span>
          <Button
            disabled={data.pagination.page >= data.pagination.pages}
            variant="secondary"
            onClick={() => void load(data.pagination.page + 1)}
          >
            Next
          </Button>
        </div>
      )}
      <Modal
        open={Boolean(detail)}
        title="Transaction details"
        description={detail?.reference}
        onClose={() => setDetail(null)}
      >
        {detail && (
          <div className="space-y-3 text-sm">
            <p>
              <strong>Member:</strong> {detail.member.name} (
              {detail.member.email})
            </p>
            <p>
              <strong>Payment:</strong> {money(detail.amount_kobo)} ·{' '}
              {detail.status} · {detail.membership_action}
            </p>
            <p>
              <strong>Branch:</strong> {detail.branch?.name ?? 'Not selected'}
            </p>
            <p>
              <strong>Plan:</strong> {detail.plan.name}
            </p>
            <p>
              <strong>Invoice:</strong> {detail.invoice?.number ?? 'Not issued'}{' '}
              ({detail.invoice?.status ?? 'none'})
            </p>
            <p>
              <strong>Receipt:</strong> {detail.receipt_number ?? 'Not issued'}
            </p>
            <p>
              <strong>Created:</strong> {dateTime(detail.created_at)}
            </p>
            <p>
              <strong>Paid:</strong> {dateTime(detail.paid_at)}
            </p>
            {detail.status === 'paid' && (
              <Button variant="danger" onClick={() => setRefund(detail)}>
                Issue full refund
              </Button>
            )}
          </div>
        )}
      </Modal>
      <ConfirmationDialog
        open={Boolean(refund)}
        title="Issue full refund?"
        message={`This sends a full ${refund ? money(refund.amount_kobo) : ''} refund to Paystack and voids the invoice. This does not alter the member's membership.`}
        confirmText={busy ? 'Processing...' : 'Issue refund'}
        tone="danger"
        onCancel={() => !busy && setRefund(null)}
        onConfirm={() => void confirmRefund()}
      />
    </div>
  )
}
