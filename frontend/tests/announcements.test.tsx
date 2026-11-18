import { afterEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AnnouncementsPage } from '../src/pages/admin/announcements-page'

const response = (body: unknown, status = 201) => ({
  ok: status < 400,
  status,
  json: async () => body,
})

afterEach(() => vi.unstubAllGlobals())

describe('Administrator announcements', () => {
  it('requests in-app and email delivery and reports SMTP failures accurately', async () => {
    const fetch = vi.fn().mockResolvedValue(
      response({
        status: 'sent',
        notification_records: 4,
        recipient_accounts: 2,
        in_app_sent: 2,
        email_sent: 1,
        email_failed: 1,
      }),
    )
    vi.stubGlobal('fetch', fetch)
    render(<AnnouncementsPage />)

    await userEvent.type(screen.getByLabelText('Title *'), 'Holiday hours')
    await userEvent.type(
      screen.getByLabelText('Message *'),
      'The gym closes at 8 PM.',
    )
    await userEvent.click(
      screen.getByRole('button', { name: 'Send announcement' }),
    )

    const request = fetch.mock.calls[0][1]
    expect(JSON.parse(String(request.body))).toMatchObject({
      channels: ['in_app', 'email'],
      audience: 'all',
    })
    expect(
      await screen.findByText(
        'Announcement saved in app for 2 account(s). Email delivered to 1; 1 failed.',
      ),
    ).toBeInTheDocument()
  })
})
