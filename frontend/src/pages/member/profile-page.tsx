import { useState } from 'react'
import { Alert, Button, Card, CardTitle, Text } from '../../components/ui'
import { ProfileAvatar } from '../../components/profile-avatar'
import { useAuth } from '../../features/auth/auth-context'
import { fetchJson } from '../../lib/http-client'

export function MemberProfilePage() {
  const { user, reload } = useAuth()
  const [photoFile, setPhotoFile] = useState<File>()
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const uploadPhoto = async () => {
    setError('')
    setMessage('')
    if (!photoFile) {
      setError('Choose a JPEG, PNG or WebP image first.')
      return
    }
    if (photoFile.size > 1024 * 1024) {
      setError('Profile photos must be 1 MB or smaller.')
      return
    }
    const form = new FormData()
    form.append('photo', photoFile)
    setBusy(true)
    try {
      await fetchJson('/members/me/profile-photo', {
        method: 'POST',
        body: form,
      })
      await reload()
      setPhotoFile(undefined)
      setMessage('Your profile picture has been updated.')
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : 'Could not upload your profile picture.',
      )
    } finally {
      setBusy(false)
    }
  }

  const deletePhoto = async () => {
    setBusy(true)
    setError('')
    setMessage('')
    try {
      await fetchJson('/members/me/profile-photo', { method: 'DELETE' })
      await reload()
      setPhotoFile(undefined)
      setMessage(
        'Profile picture removed. Your initials icon is now displayed.',
      )
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : 'Could not remove your profile picture.',
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-8">
      <header className="dashboard-page-heading">
        <div>
          <Text tone="eyebrow">Member profile</Text>
          <h1>Profile settings</h1>
          <p>Manage the picture shown across your member workspace.</p>
        </div>
      </header>

      {message && (
        <Alert title="Profile updated" variant="success">
          {message}
        </Alert>
      )}
      {error && (
        <Alert title="Unable to update profile" variant="error">
          {error}
        </Alert>
      )}

      <Card className="dashboard-panel">
        <div className="grid gap-6 md:grid-cols-[auto_1fr] md:items-center">
          <ProfileAvatar
            className="profile-avatar-large"
            fullName={user?.full_name}
            photoUrl={user?.photo_url}
          />
          <div>
            <CardTitle>{user?.full_name ?? 'Member'}</CardTitle>
            <p className="mt-1 text-sm text-slate-500">{user?.email}</p>
            <p className="mt-3 text-sm leading-6 text-slate-600">
              Upload a JPEG, PNG or WebP image up to 1 MB. If you remove it,
              your initials icon remains visible.
            </p>
          </div>
        </div>

        <div className="mt-7 grid gap-3 border-t border-slate-200 pt-6 sm:grid-cols-2">
          <label className="sm:col-span-2">
            <span className="mb-2 block text-sm font-semibold text-slate-700">
              Choose a new profile picture
            </span>
            <input
              accept="image/jpeg,image/png,image/webp"
              className="block w-full rounded-xl border border-slate-200 p-2 text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-[var(--amber)] file:px-3 file:py-2 file:font-semibold file:text-[var(--amber-ink)]"
              disabled={busy}
              key={photoFile ? photoFile.name : 'empty-photo'}
              type="file"
              onChange={(event) => setPhotoFile(event.target.files?.[0])}
            />
          </label>
          <Button
            disabled={busy || !photoFile}
            onClick={() => void uploadPhoto()}
          >
            {busy ? 'Saving...' : 'Upload picture'}
          </Button>
          <Button
            disabled={busy || !user?.photo_url}
            variant="danger"
            onClick={() => void deletePhoto()}
          >
            Delete picture
          </Button>
        </div>
      </Card>
    </div>
  )
}
