/* oxlint-disable react/set-state-in-effect -- API responses synchronize report state. */
import { useCallback, useEffect, useState } from 'react'
import {
  Alert,
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  LoadingState,
  Select,
  Table,
  TableContainer,
  Tabs,
  Text,
} from '../../components/ui'
import { fetchJson } from '../../lib/http-client'

const REPORTS = [
  { value: 'membership', label: 'Membership' },
  { value: 'revenue', label: 'Revenue' },
  { value: 'attendance', label: 'Attendance' },
  { value: 'class_utilization', label: 'Class utilization' },
  { value: 'branch_performance', label: 'Branches' },
  { value: 'trainer_performance', label: 'Trainers' },
  { value: 'membership_expiry', label: 'Expiries' },
  { value: 'payment_status', label: 'Payment status' },
] as const
type ReportName = (typeof REPORTS)[number]['value']
type Column = {
  key: string
  label: string
  type: 'text' | 'status' | 'date' | 'datetime' | 'number' | 'money' | 'percent'
}
type Dataset = {
  report: ReportName
  generated_at: string
  filters: {
    date_from: string
    date_to: string
    branch_id: number | null
    expiry_days: number
  }
  columns: Column[]
  rows: Array<Record<string, unknown>>
  summary: { row_count: number; source_record_count: number }
}
type Branch = { id: number; name: string }
const today = new Date().toISOString().slice(0, 10)
const start = new Date(Date.now() - 29 * 86400000).toISOString().slice(0, 10)
const money = (value: number) =>
  new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    maximumFractionDigits: 0,
  }).format(value / 100)
function display(value: unknown, type: Column['type']) {
  if (value === null || value === undefined || value === '')
    return 'Not available'
  if (type === 'money') return money(Number(value))
  if (type === 'percent') return `${value}%`
  if (type === 'date')
    return new Date(`${value}T00:00:00`).toLocaleDateString('en-NG')
  if (type === 'datetime')
    return new Date(String(value)).toLocaleString('en-NG')
  return String(value)
}

export function ReportsPage() {
  const [report, setReport] = useState<ReportName>('membership')
  const [data, setData] = useState<Dataset>()
  const [branches, setBranches] = useState<Branch[]>([])
  const [dateFrom, setDateFrom] = useState(start)
  const [dateTo, setDateTo] = useState(today)
  const [branchId, setBranchId] = useState('')
  const [expiryDays, setExpiryDays] = useState('30')
  const [error, setError] = useState('')
  const load = useCallback(async () => {
    setError('')
    const query = new URLSearchParams({
      date_from: dateFrom,
      date_to: dateTo,
      expiry_days: expiryDays,
    })
    if (branchId) query.set('branch_id', branchId)
    try {
      setData(await fetchJson<Dataset>(`/reports/${report}?${query}`))
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : 'Could not generate report.',
      )
    }
  }, [branchId, dateFrom, dateTo, expiryDays, report])
  useEffect(() => {
    void load()
  }, [load])
  useEffect(() => {
    void fetchJson<{ branches: Branch[] }>('/public/catalog')
      .then((value) => setBranches(value.branches))
      .catch(() => setBranches([]))
  }, [])
  return (
    <div className="space-y-6 pb-8">
      {error && (
        <Alert title="Report unavailable" variant="error">
          {error}
        </Alert>
      )}
      <div>
        <Text tone="eyebrow">Reporting</Text>
        <h1 className="mt-2 text-3xl font-semibold">Operational reports</h1>
        <p className="mt-2 text-slate-600">
          Database-backed reporting with reusable columns and rows prepared for
          future CSV or PDF export.
        </p>
      </div>
      <Tabs
        tabs={[...REPORTS]}
        value={report}
        onChange={(value) => {
          setData(undefined)
          setReport(value)
        }}
      >
        <Card>
          <form
            className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5"
            onSubmit={(event) => {
              event.preventDefault()
              void load()
            }}
          >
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
            <Select
              label="Branch"
              value={branchId}
              onChange={(event) => setBranchId(event.target.value)}
            >
              <option value="">All permitted branches</option>
              {branches.map((branch) => (
                <option key={branch.id} value={branch.id}>
                  {branch.name}
                </option>
              ))}
            </Select>
            {report === 'membership_expiry' ? (
              <Input
                label="Expiry window (days)"
                min="1"
                max="365"
                type="number"
                value={expiryDays}
                onChange={(event) => setExpiryDays(event.target.value)}
              />
            ) : (
              <div />
            )}
            <div className="flex items-end">
              <Button type="submit">Generate report</Button>
            </div>
          </form>
        </Card>
        {!data ? (
          <div className="mt-6">
            <LoadingState
              title="Generating report"
              message="Calculating the selected report from live records..."
            />
          </div>
        ) : (
          <div className="mt-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-slate-600">
                <strong>{data.summary.row_count}</strong> rows · generated{' '}
                {new Date(data.generated_at).toLocaleString('en-NG')}
              </p>
              <Badge>
                {REPORTS.find((item) => item.value === data.report)?.label}
              </Badge>
            </div>
            {data.rows.length ? (
              <TableContainer>
                <Table>
                  <thead>
                    <tr>
                      {data.columns.map((column) => (
                        <th
                          className="px-4 py-3 text-slate-600"
                          key={column.key}
                        >
                          {column.label}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.rows.map((row, index) => (
                      <tr key={`${data.report}-${index}`}>
                        {data.columns.map((column) => (
                          <td className="px-4 py-3" key={column.key}>
                            {column.type === 'status' ? (
                              <Badge>
                                {display(row[column.key], column.type)}
                              </Badge>
                            ) : (
                              display(row[column.key], column.type)
                            )}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </Table>
              </TableContainer>
            ) : (
              <EmptyState
                title="No report records"
                message="No matching records were found for the selected branch and date range."
              />
            )}
          </div>
        )}
      </Tabs>
    </div>
  )
}
