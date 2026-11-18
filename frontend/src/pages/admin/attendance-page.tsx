import { useEffect, useState } from 'react'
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

type Visit = {
  id: number
  member_name: string
  branch_name: string
  method: string
  status: string
  checked_in_at: string
}
type Branch = { id: number; name: string }
type Report = {
  total_visits: number
  daily: Array<{ date: string; visits: number; unique_members: number }>
}
const today = new Date().toISOString().slice(0, 10)

export function AttendanceAdminPage() {
  const [branches, setBranches] = useState<Branch[]>([])
  const [branchId, setBranchId] = useState('')
  const [day, setDay] = useState(today)
  const [memberId, setMemberId] = useState('')
  const [items, setItems] = useState<Visit[]>()
  const [report, setReport] = useState<Report>()
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [loading, setLoading] = useState(true)
  const [catalogReload, setCatalogReload] = useState(0)
  const [attendanceReload, setAttendanceReload] = useState(0)

  useEffect(() => {
    let active = true
    const loadBranches = async () => {
      setLoading(true)
      setError('')
      try {
        const catalog = await fetchJson<{ branches: Branch[] }>(
          '/public/catalog',
        )
        if (!active) return
        setBranches(catalog.branches)
        const firstBranchId = String(catalog.branches[0]?.id ?? '')
        setBranchId(firstBranchId)
        if (!firstBranchId) {
          setItems([])
          setReport({ total_visits: 0, daily: [] })
          setLoading(false)
        }
      } catch (cause) {
        if (!active) return
        setError(
          cause instanceof Error
            ? cause.message
            : 'Could not load the available branches.',
        )
        setLoading(false)
      }
    }
    void loadBranches()
    return () => {
      active = false
    }
  }, [catalogReload])

  useEffect(() => {
    if (!branchId) return
    let active = true
    const loadAttendance = async () => {
      setLoading(true)
      setError('')
      try {
        const [daily, summary] = await Promise.all([
          fetchJson<{ items: Visit[] }>(
            `/attendance?branch_id=${branchId}&date=${day}`,
          ),
          fetchJson<Report>(
            `/attendance/report?branch_id=${branchId}&date_from=${day}&date_to=${day}`,
          ),
        ])
        if (!active) return
        setItems(daily.items)
        setReport(summary)
      } catch (cause) {
        if (!active) return
        setError(
          cause instanceof Error
            ? cause.message
            : 'Could not load attendance reporting.',
        )
      } finally {
        if (active) setLoading(false)
      }
    }
    void loadAttendance()
    return () => {
      active = false
    }
  }, [attendanceReload, branchId, day])

  const retry = () => {
    if (branches.length) setAttendanceReload((value) => value + 1)
    else setCatalogReload((value) => value + 1)
  }
  const manual = async () => {
    setError('')
    try {
      await fetchJson('/attendance/manual-check-in', {
        method: 'POST',
        body: JSON.stringify({
          user_id: Number(memberId),
          branch_id: Number(branchId),
        }),
      })
      setNotice('Member checked in manually.')
      setMemberId('')
      setAttendanceReload((value) => value + 1)
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : 'Manual check-in failed.',
      )
    }
  }
  if (loading && !items)
    return (
      <LoadingState
        title="Loading attendance operations"
        message="Preparing today's branch attendance..."
      />
    )
  if (error && !items)
    return (
      <ErrorState
        title="Attendance unavailable"
        message={error}
        action={<Button onClick={retry}>Try again</Button>}
      />
    )
  const attendanceItems = items ?? []
  return (
    <div className="space-y-6 pb-8">
      {error && (
        <Alert title="Attendance unavailable" variant="error">
          {error}
        </Alert>
      )}
      {notice && (
        <Alert title="Check-in recorded" variant="success">
          {notice}
        </Alert>
      )}
      <div>
        <Text tone="eyebrow">Attendance operations</Text>
        <h1 className="mt-2 text-3xl font-semibold">Daily branch attendance</h1>
      </div>
      <Card>
        <div className="grid gap-4 md:grid-cols-3">
          <Select
            label="Branch"
            value={branchId}
            onChange={(event) => setBranchId(event.target.value)}
          >
            {branches.map((branch) => (
              <option key={branch.id} value={branch.id}>
                {branch.name}
              </option>
            ))}
          </Select>
          <Input
            label="Date"
            type="date"
            value={day}
            onChange={(event) => setDay(event.target.value)}
          />
          <div>
            <p className="text-xs uppercase text-slate-500">Total visits</p>
            <p className="mt-2 text-3xl font-semibold">
              {report?.total_visits ?? 0}
            </p>
          </div>
        </div>
      </Card>
      <Card>
        <CardTitle>Manual member check-in</CardTitle>
        <div className="mt-4 flex flex-col gap-3 sm:flex-row">
          <Input
            label="Member user ID"
            min={1}
            type="number"
            value={memberId}
            onChange={(event) => setMemberId(event.target.value)}
          />
          <Button
            className="sm:self-end"
            disabled={!memberId || !branchId}
            onClick={() => void manual()}
          >
            Check in member
          </Button>
        </div>
      </Card>
      <Card>
        <CardTitle>Visit log</CardTitle>
        {attendanceItems.length ? (
          <ul className="mt-4 divide-y divide-slate-100">
            {attendanceItems.map((item) => (
              <li
                className="flex flex-wrap justify-between gap-3 py-4"
                key={item.id}
              >
                <div>
                  <p className="font-semibold">{item.member_name}</p>
                  <p className="text-sm text-slate-500">
                    {new Date(item.checked_in_at).toLocaleString()} ·{' '}
                    {item.method}
                  </p>
                </div>
                <Badge
                  variant={item.status === 'checked_in' ? 'success' : 'neutral'}
                >
                  {item.status.replace('_', ' ')}
                </Badge>
              </li>
            ))}
          </ul>
        ) : (
          <Text className="mt-3" tone="muted">
            No visits recorded for this date.
          </Text>
        )}
      </Card>
    </div>
  )
}
