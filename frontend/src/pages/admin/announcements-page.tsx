import { useState } from 'react'
import {
  Alert,
  Button,
  Card,
  Input,
  Select,
  Text,
  Textarea,
} from '../../components/ui'
import { fetchJson } from '../../lib/http-client'

export function AnnouncementsPage() {
  const [title, setTitle] = useState('')
  const [message, setMessage] = useState('')
  const [audience, setAudience] = useState('all')
  const [scheduledFor, setScheduledFor] = useState('')
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const submit = async () => {
    setBusy(true)
    setError('')
    setNotice('')
    try {
      const result = await fetchJson<{
        notification_records?: number
        recipient_accounts?: number
        in_app_sent?: number
        email_sent?: number
        email_failed?: number
        status: string
        scheduled_for?: string
      }>('/notifications/announcements', {
        method: 'POST',
        signal: AbortSignal.timeout(30000),
        body: JSON.stringify({
          title,
          message,
          audience,
          channels: ['in_app', 'email'],
          scheduled_for: scheduledFor
            ? new Date(scheduledFor).toISOString()
            : null,
        }),
      })
      setNotice(
        result.status === 'scheduled'
          ? `Announcement scheduled for ${new Date(result.scheduled_for!).toLocaleString('en-NG')}.`
          : result.email_failed
            ? `Announcement saved in app for ${result.in_app_sent} account(s). Email delivered to ${result.email_sent}; ${result.email_failed} failed.`
            : `Announcement delivered in app and by email to ${result.recipient_accounts} account(s).`,
      )
      setTitle('')
      setMessage('')
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : 'Announcement could not be sent.',
      )
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="space-y-6 pb-8">
      {error && (
        <Alert title="Announcement unavailable" variant="error">
          {error}
        </Alert>
      )}
      {notice && (
        <Alert title="Announcement sent" variant="success">
          {notice}
        </Alert>
      )}
      <div>
        <Text tone="eyebrow">Notifications</Text>
        <h1 className="mt-2 text-3xl font-semibold">Admin announcements</h1>
        <p className="mt-2 text-slate-600">
          Send an in-app and email announcement to active accounts. Delivery
          results are reported separately when an email cannot be sent.
        </p>
      </div>
      <Card>
        <div className="space-y-4">
          <Select
            label="Audience"
            value={audience}
            onChange={(event) => setAudience(event.target.value)}
          >
            <option value="all">All active accounts</option>
            <option value="member">Members</option>
            <option value="trainer">Trainers</option>
            <option value="branch_manager">Branch managers</option>
            <option value="finance_admin">Finance administrators</option>
            <option value="super_admin">Super administrators</option>
          </Select>
          <Input
            label="Title"
            maxLength={120}
            required
            value={title}
            onChange={(event) => setTitle(event.target.value)}
          />
          <Textarea
            label="Message"
            maxLength={2000}
            required
            rows={7}
            value={message}
            onChange={(event) => setMessage(event.target.value)}
          />
          <Input
            label="Schedule for (optional)"
            hint="Leave blank to send immediately. Scheduled delivery requires the RQ worker."
            type="datetime-local"
            value={scheduledFor}
            onChange={(event) => setScheduledFor(event.target.value)}
          />
          <Button
            disabled={busy || !title.trim() || !message.trim()}
            loading={busy}
            onClick={() => void submit()}
          >
            {busy
              ? 'Saving...'
              : scheduledFor
                ? 'Schedule announcement'
                : 'Send announcement'}
          </Button>
        </div>
      </Card>
    </div>
  )
}
