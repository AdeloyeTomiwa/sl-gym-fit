import { useState } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import {
  Button,
  Input,
  Select,
  Textarea,
  Modal,
  ErrorState,
  Alert,
  LoadingState,
} from '../src/components/ui'
import { AppRoutes } from '../src/routes/app-routes'

afterEach(() => vi.unstubAllGlobals())

describe('Design system behavior', () => {
  it('renders alerts in a dismissible top-level notification viewport', async () => {
    const { container } = render(
      <Alert title="Schedule updated" variant="success">
        Your class is confirmed.
      </Alert>,
    )
    expect(container).toBeEmptyDOMElement()
    expect(screen.getByLabelText('Notifications')).toHaveClass('fixed', 'top-0')
    expect(screen.getByRole('status')).toHaveTextContent(
      'Your class is confirmed.',
    )
    await userEvent.click(
      screen.getByRole('button', { name: 'Dismiss notification' }),
    )
    expect(
      screen.queryByText('Your class is confirmed.'),
    ).not.toBeInTheDocument()
  })
  it('associates labels, errors, and hints without duplicate field IDs', () => {
    render(
      <>
        <Input label="Name" error="Name is required" />
        <Input label="Nickname" hint="Optional" />
        <Select label="Branch" error="Choose a branch">
          <option>Select</option>
        </Select>
        <Textarea label="Notes" hint="Optional notes" />
      </>,
    )
    expect(screen.getByLabelText('Name')).toHaveAttribute(
      'aria-invalid',
      'true',
    )
    expect(screen.getByLabelText('Name')).toHaveAccessibleDescription(
      'Name is required',
    )
    expect(screen.getByLabelText('Nickname')).toHaveAccessibleDescription(
      'Optional',
    )
    expect(screen.getByLabelText('Name').id).not.toBe(
      screen.getByLabelText('Nickname').id,
    )
    expect(screen.getByLabelText('Branch')).toHaveAccessibleDescription(
      'Choose a branch',
    )
    expect(screen.getByLabelText('Notes')).toHaveAccessibleDescription(
      'Optional notes',
    )
  })
  it('blocks repeated actions while a button is loading', async () => {
    const onClick = vi.fn()
    render(
      <Button loading onClick={onClick}>
        Save
      </Button>,
    )
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(onClick).not.toHaveBeenCalled()
    expect(screen.getByRole('button')).toHaveAttribute('aria-busy', 'true')
  })
  it('dismisses a dialog on cancel and restores focus and scroll', async () => {
    function Example() {
      const [open, setOpen] = useState(false)
      return (
        <>
          <Button onClick={() => setOpen(true)}>Open</Button>
          <Modal title="Confirm" open={open} onClose={() => setOpen(false)}>
            <Input label="Reason" />
          </Modal>
        </>
      )
    }
    render(<Example />)
    const trigger = screen.getByRole('button', { name: 'Open' })
    await userEvent.click(trigger)
    expect(document.body.style.overflow).toBe('hidden')
    const dialog = screen.getByRole('dialog', { name: 'Confirm' })
    fireEvent(dialog, new Event('cancel', { cancelable: true }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(document.activeElement).toBe(trigger)
    expect(document.body.style.overflow).toBe('')
  })
  it('provides live loading status and an actionable error state', async () => {
    const retry = vi.fn()
    render(
      <>
        <LoadingState title="Loading" message="Please wait" />
        <ErrorState
          title="Failed"
          message="Retry"
          action={<Button onClick={retry}>Try again</Button>}
        />
      </>,
    )
    expect(screen.getByRole('status')).toHaveAttribute('aria-busy', 'true')
    expect(screen.getByRole('alert')).toHaveTextContent('Failed')
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(retry).toHaveBeenCalledOnce()
  })
  it('renders registration within the public layout', () => {
    render(
      <MemoryRouter initialEntries={['/lead-registration']}>
        <AppRoutes />
      </MemoryRouter>,
    )
    expect(
      screen.getByRole('navigation', { name: 'Public navigation' }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('navigation', { name: 'Workspace navigation' }),
    ).not.toBeInTheDocument()
    expect(
      screen.getByRole('heading', { name: 'Lead Registration' }),
    ).toBeInTheDocument()
  })
  it('keeps registration validation and confirmation working with shared fields', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/lead-registration']}>
        <AppRoutes />
      </MemoryRouter>,
    )
    await user.click(screen.getByRole('button', { name: 'Register lead' }))
    expect(
      await screen.findByText('Full name must have at least 2 characters'),
    ).toBeInTheDocument()
    await user.type(screen.getByLabelText('Full name'), 'Ada Okafor')
    await user.type(screen.getByLabelText('Email'), 'ada@example.com')
    await user.type(screen.getByLabelText('Phone number'), '+2348012345678')
    await user.click(screen.getByRole('checkbox'))
    await user.click(screen.getByRole('button', { name: 'Register lead' }))
    expect(
      await screen.findByRole('dialog', { name: 'Confirm lead registration' }),
    ).toBeInTheDocument()
    await user.click(
      screen.getByRole('button', { name: 'Confirm Registration' }),
    )
    expect(screen.getByRole('status')).toHaveTextContent(
      'Ada Okafor is pre-registered',
    )
  })
})
