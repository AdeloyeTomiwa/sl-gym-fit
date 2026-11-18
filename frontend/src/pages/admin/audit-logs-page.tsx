/* oxlint-disable react/set-state-in-effect -- API responses synchronize audit state. */
import { useCallback, useEffect, useState } from 'react'
import {
  Alert,
  Badge,
  Button,
  Card,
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

type AuditEntry = {
  id: number
  actor_user_id: number | null
  actor_name: string
  actor_email: string | null
  action: string
  entity_type: string
  entity_id: string
  metadata: Record<string, unknown>
  created_at: string
}
type Response = {
  items: AuditEntry[]
  pagination: { page: number; per_page: number; pages: number; total: number }
}
const readableLabel = (value: string) =>
  value.replace(/[._]/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase())

function readableValue(key: string, value: unknown) {
  if (value === null || value === undefined || value === '')
    return 'Not available'
  if (typeof value === 'boolean') return value ? 'Yes' : 'No'
  if (Array.isArray(value)) return value.map(String).join(', ')
  if (typeof value === 'string' && /(time|date|_at)$/.test(key)) {
    const parsed = new Date(value)
    if (!Number.isNaN(parsed.getTime())) return parsed.toLocaleString('en-NG')
  }
  return String(value)
}

function MetadataDetails({ metadata }: { metadata: Record<string, unknown> }) {
  const entries = Object.entries(metadata)
  if (!entries.length)
    return (
      <p className="text-slate-600">No additional details were recorded.</p>
    )
  return (
    <div className="space-y-4">
      {entries.map(([key, value]) =>
        value && typeof value === 'object' && !Array.isArray(value) ? (
          <section
            className="rounded-2xl border border-slate-200 bg-slate-50 p-4"
            key={key}
          >
            <h3 className="font-semibold text-slate-900">
              {readableLabel(key)}
            </h3>
            <dl className="mt-3 grid gap-3 sm:grid-cols-2">
              {Object.entries(value as Record<string, unknown>).map(
                ([childKey, childValue]) => (
                  <div
                    className={childKey === 'user_agent' ? 'sm:col-span-2' : ''}
                    key={childKey}
                  >
                    <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      {readableLabel(childKey)}
                    </dt>
                    <dd className="mt-1 break-words text-slate-800">
                      {readableValue(childKey, childValue)}
                    </dd>
                  </div>
                ),
              )}
            </dl>
          </section>
        ) : (
          <div className="rounded-xl border border-slate-200 p-3" key={key}>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              {readableLabel(key)}
            </p>
            <p className="mt-1 break-words text-slate-800">
              {readableValue(key, value)}
            </p>
          </div>
        ),
      )}
    </div>
  )
}

export function AuditLogsPage() {
  const [data, setData] = useState<Response>()
  const [action, setAction] = useState('')
  const [entity, setEntity] = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [selected, setSelected] = useState<AuditEntry | null>(null)
  const [error, setError] = useState('')
  const load = useCallback(
    async (page = 1) => {
      setError('')
      const query = new URLSearchParams({ page: String(page) })
      if (action.trim()) query.set('action', action.trim())
      if (entity) query.set('entity_type', entity)
      if (dateFrom) query.set('date_from', dateFrom)
      if (dateTo) query.set('date_to', dateTo)
      try {
        setData(await fetchJson<Response>(`/reports/audit-logs?${query}`))
      } catch (cause) {
        setError(
          cause instanceof Error ? cause.message : 'Could not load audit logs.',
        )
      }
    },
    [action, dateFrom, dateTo, entity],
  )
  useEffect(() => {
    void load()
  }, [load])
  if (!data && error)
    return (
      <ErrorState
        title="Audit history unavailable"
        message={error}
        action={<Button onClick={() => void load()}>Try again</Button>}
      />
    )
  if (!data)
    return (
      <LoadingState
        title="Loading audit history"
        message="Retrieving protected administrative events..."
      />
    )
  return (
    <div className="space-y-6 pb-8">
      {error && (
        <Alert title="Audit history unavailable" variant="error">
          {error}
        </Alert>
      )}
      <div>
        <Text tone="eyebrow">Security & accountability</Text>
        <h1 className="mt-2 text-3xl font-semibold">Audit logs</h1>
        <p className="mt-2 text-slate-600">
          Review administrative actors, affected records, request evidence and
          change metadata.
        </p>
      </div>
      <Card>
        <form
          className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5"
          onSubmit={(event) => {
            event.preventDefault()
            void load()
          }}
        >
          <Input
            label="Action contains"
            value={action}
            onChange={(event) => setAction(event.target.value)}
          />
          <Select
            label="Entity"
            value={entity}
            onChange={(event) => setEntity(event.target.value)}
          >
            <option value="">All entities</option>
            {[
              'user',
              'membership',
              'membership_plan',
              'payment',
              'freeze_request',
              'class',
              'branch',
              'notification',
              'background_job',
            ].map((value) => (
              <option key={value}>{value}</option>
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
          <div className="flex items-end">
            <Button type="submit">Apply filters</Button>
          </div>
        </form>
      </Card>
      {data.items.length ? (
        <TableContainer>
          <Table>
            <thead>
              <tr>
                {['Time', 'Actor', 'Action', 'Entity', 'ID', 'Details'].map(
                  (label) => (
                    <th className="px-4 py-3 text-slate-600" key={label}>
                      {label}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.items.map((item) => (
                <tr key={item.id}>
                  <td className="px-4 py-3">
                    {new Date(item.created_at).toLocaleString('en-NG')}
                  </td>
                  <td className="px-4 py-3">
                    <strong>{item.actor_name}</strong>
                    <br />
                    <span className="text-xs text-slate-500">
                      {item.actor_email ?? 'System event'}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <Badge>{readableLabel(item.action)}</Badge>
                  </td>
                  <td className="px-4 py-3">
                    {readableLabel(item.entity_type)}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs">
                    {item.entity_id}
                  </td>
                  <td className="px-4 py-3">
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => setSelected(item)}
                    >
                      View
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        </TableContainer>
      ) : (
        <EmptyState
          title="No audit events"
          message="No events match the selected filters."
        />
      )}
      {data.pagination.pages > 1 && (
        <div className="flex items-center justify-between">
          <Button
            variant="secondary"
            disabled={data.pagination.page <= 1}
            onClick={() => void load(data.pagination.page - 1)}
          >
            Previous
          </Button>
          <span>
            Page {data.pagination.page} of {data.pagination.pages}
          </span>
          <Button
            variant="secondary"
            disabled={data.pagination.page >= data.pagination.pages}
            onClick={() => void load(data.pagination.page + 1)}
          >
            Next
          </Button>
        </div>
      )}
      <Modal
        open={Boolean(selected)}
        title={selected ? readableLabel(selected.action) : 'Audit details'}
        description={
          selected
            ? `${readableLabel(selected.entity_type)} record ${selected.entity_id}`
            : undefined
        }
        onClose={() => setSelected(null)}
      >
        {selected && (
          <div className="space-y-3 text-sm">
            <p>
              <strong>Actor:</strong> {selected.actor_name}{' '}
              {selected.actor_email ? `(${selected.actor_email})` : ''}
            </p>
            <p>
              <strong>Timestamp:</strong>{' '}
              {new Date(selected.created_at).toLocaleString('en-NG')}
            </p>
            <MetadataDetails metadata={selected.metadata} />
          </div>
        )}
      </Modal>
    </div>
  )
}
