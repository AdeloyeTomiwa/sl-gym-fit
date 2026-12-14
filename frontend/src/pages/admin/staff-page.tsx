import { useCallback, useEffect, useState, type FormEvent } from 'react'
import {
  Alert,
  Badge,
  Button,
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
import { useAuth } from '../../features/auth/auth-context'
import { ApiError, fetchJson } from '../../lib/http-client'

type StaffRole = 'trainer' | 'branch_manager' | 'finance_admin' | 'super_admin'

type StaffMember = {
  id: number
  email: string
  full_name: string
  role: StaffRole
  is_active: boolean
  branch_id: number | null
  branch_name: string | null
  created_at: string | null
}

type BranchOption = { id: number; name: string; city: string }

const roleLabels: Record<StaffRole, string> = {
  super_admin: 'Super administrator',
  branch_manager: 'Branch manager',
  finance_admin: 'Finance administrator',
  trainer: 'Trainer',
}

const roleHelp: Record<StaffRole, string> = {
  super_admin: 'Full access to every branch, setting and report.',
  branch_manager: 'Runs one branch: members, classes, attendance.',
  finance_admin: 'Billing, payments and financial reports.',
  trainer: 'Trainer workspace, classes and availability.',
}

const emptyForm = {
  full_name: '',
  email: '',
  password: '',
  role: 'branch_manager' as StaffRole,
  branch_id: '',
}

/** Readable, strong temporary password generated in the browser. */
function generatePassword() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789'
  const bytes = new Uint32Array(14)
  crypto.getRandomValues(bytes)
  const body = Array.from(bytes, (n) => alphabet[n % alphabet.length]).join('')
  return `${body.slice(0, 5)}-${body.slice(5, 10)}-${body.slice(10)}`
}

export function StaffPage() {
  const { user } = useAuth()
  const [staff, setStaff] = useState<StaffMember[]>([])
  const [branches, setBranches] = useState<BranchOption[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [formError, setFormError] = useState('')
  const [notice, setNotice] = useState('')
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState(emptyForm)
  const [saving, setSaving] = useState(false)
  const [busyId, setBusyId] = useState<number | null>(null)
  const [created, setCreated] = useState<{
    email: string
    password: string
  } | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setLoadError('')
    try {
      const [staffResult, branchResult] = await Promise.all([
        fetchJson<{ items: StaffMember[] }>('/admin/staff'),
        fetchJson<{ items: BranchOption[] }>('/branches'),
      ])
      setStaff(staffResult.items)
      setBranches(branchResult.items)
    } catch (caught) {
      setLoadError(
        caught instanceof ApiError ? caught.message : 'Could not load staff.',
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect -- Load the protected API on mount.
    void load()
  }, [load])

  function openCreate() {
    setForm({ ...emptyForm, password: generatePassword() })
    setFormError('')
    setCreated(null)
    setOpen(true)
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    setSaving(true)
    setFormError('')
    try {
      await fetchJson('/admin/staff', {
        method: 'POST',
        body: JSON.stringify({
          full_name: form.full_name,
          email: form.email,
          password: form.password,
          role: form.role,
          branch_id: form.branch_id ? Number(form.branch_id) : null,
        }),
      })
      setCreated({
        email: form.email.trim().toLowerCase(),
        password: form.password,
      })
      setNotice(`${form.full_name} can now sign in at /admin/login.`)
      await load()
    } catch (caught) {
      setFormError(
        caught instanceof ApiError
          ? caught.message
          : 'Could not create the account.',
      )
    } finally {
      setSaving(false)
    }
  }

  async function toggleActive(member: StaffMember) {
    setBusyId(member.id)
    setNotice('')
    try {
      await fetchJson(`/admin/users/${member.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ is_active: !member.is_active }),
      })
      setNotice(
        member.is_active
          ? `${member.full_name} has been suspended and signed out.`
          : `${member.full_name} can sign in again.`,
      )
      await load()
    } catch (caught) {
      setLoadError(
        caught instanceof ApiError
          ? caught.message
          : 'Could not update access.',
      )
    } finally {
      setBusyId(null)
    }
  }

  if (loading)
    return <LoadingState title="Loading staff" message="Fetching accounts…" />
  if (loadError && staff.length === 0)
    return (
      <ErrorState
        title="Could not load staff"
        message={loadError}
        action={<Button onClick={() => void load()}>Try again</Button>}
      />
    )

  const needsBranch = form.role === 'branch_manager'
  const canPickBranch =
    form.role === 'branch_manager' || form.role === 'trainer'

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Text tone="eyebrow">Team access</Text>
          <h1 className="mt-2 text-3xl font-bold">Staff accounts</h1>
          <Text className="mt-2" tone="muted">
            Create sign-ins for managers, finance and trainers. New staff sign
            in at /admin/login.
          </Text>
        </div>
        <Button onClick={openCreate}>Add staff member</Button>
      </div>

      {notice && (
        <Alert title="Done" variant="success">
          {notice}
        </Alert>
      )}
      {loadError && staff.length > 0 && (
        <Alert title="Something went wrong" variant="error">
          {loadError}
        </Alert>
      )}

      {staff.length === 0 ? (
        <EmptyState
          title="No staff yet"
          message="Add your first manager, finance administrator or trainer."
        />
      ) : (
        <TableContainer>
          <Table>
            <thead>
              <tr>
                <th scope="col">Name</th>
                <th scope="col">Role</th>
                <th scope="col">Branch</th>
                <th scope="col">Status</th>
                <th scope="col">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {staff.map((member) => (
                <tr key={member.id}>
                  <td>
                    <strong className="block">{member.full_name}</strong>
                    <span className="text-sm text-slate-500">
                      {member.email}
                    </span>
                  </td>
                  <td>{roleLabels[member.role]}</td>
                  <td>{member.branch_name ?? 'All branches'}</td>
                  <td>
                    <Badge variant={member.is_active ? 'success' : 'danger'}>
                      {member.is_active ? 'Active' : 'Suspended'}
                    </Badge>
                  </td>
                  <td className="text-right">
                    {member.id === user?.id ? (
                      <span className="text-sm text-slate-500">You</span>
                    ) : (
                      <Button
                        variant={member.is_active ? 'secondary' : 'primary'}
                        loading={busyId === member.id}
                        onClick={() => void toggleActive(member)}
                      >
                        {member.is_active ? 'Suspend' : 'Reactivate'}
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        </TableContainer>
      )}

      <Modal
        open={open}
        title={created ? 'Staff account created' : 'Add staff member'}
        description={
          created
            ? 'Share these sign-in details with them privately.'
            : 'They will sign in at /admin/login with the email and password below.'
        }
        onClose={() => setOpen(false)}
      >
        {created ? (
          <div className="space-y-4">
            <dl className="space-y-3 rounded-2xl border border-slate-200 p-4">
              <div>
                <dt className="text-sm text-slate-500">Sign-in page</dt>
                <dd className="font-bold">
                  {window.location.origin}/admin/login
                </dd>
              </div>
              <div>
                <dt className="text-sm text-slate-500">Email</dt>
                <dd className="font-bold">{created.email}</dd>
              </div>
              <div>
                <dt className="text-sm text-slate-500">Temporary password</dt>
                <dd className="font-mono font-bold">{created.password}</dd>
              </div>
            </dl>
            <Text tone="muted">
              This password is shown only now. Ask them to keep it private.
            </Text>
            <div className="flex justify-end">
              <Button onClick={() => setOpen(false)}>Done</Button>
            </div>
          </div>
        ) : (
          <form className="space-y-4" onSubmit={submit}>
            {formError && (
              <Alert title="Could not create account" variant="error">
                {formError}
              </Alert>
            )}
            <Input
              required
              label="Full name"
              minLength={2}
              maxLength={120}
              value={form.full_name}
              onChange={(e) => setForm({ ...form, full_name: e.target.value })}
            />
            <Input
              required
              type="email"
              label="Work email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
            <Select
              label="Role"
              value={form.role}
              hint={roleHelp[form.role]}
              onChange={(e) =>
                setForm({
                  ...form,
                  role: e.target.value as StaffRole,
                  branch_id: '',
                })
              }
            >
              {(Object.keys(roleLabels) as StaffRole[]).map((role) => (
                <option key={role} value={role}>
                  {roleLabels[role]}
                </option>
              ))}
            </Select>
            {canPickBranch && (
              <Select
                label="Branch"
                required={needsBranch}
                value={form.branch_id}
                onChange={(e) =>
                  setForm({ ...form, branch_id: e.target.value })
                }
              >
                <option value="">
                  {needsBranch ? 'Choose a branch' : 'Any branch'}
                </option>
                {branches.map((branch) => (
                  <option key={branch.id} value={branch.id}>
                    {branch.name} · {branch.city}
                  </option>
                ))}
              </Select>
            )}
            <div className="flex items-end gap-3">
              <div className="min-w-0 flex-1">
                <Input
                  required
                  label="Temporary password"
                  minLength={8}
                  maxLength={72}
                  value={form.password}
                  hint="At least 8 characters. A strong one is filled in for you."
                  onChange={(e) =>
                    setForm({ ...form, password: e.target.value })
                  }
                />
              </div>
              <Button
                type="button"
                variant="secondary"
                className="mb-6"
                onClick={() =>
                  setForm({ ...form, password: generatePassword() })
                }
              >
                New
              </Button>
            </div>
            <div className="flex justify-end gap-3">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" loading={saving}>
                Create account
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  )
}
