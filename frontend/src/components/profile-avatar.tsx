import { useState } from 'react'
import { cn } from '../utils/cn'

type ProfileAvatarProps = {
  fullName?: string | null
  photoUrl?: string | null
  className?: string
}

const initials = (fullName?: string | null) => {
  const parts = (fullName ?? '').trim().split(/\s+/).filter(Boolean)
  if (!parts.length) return 'SL'
  return `${parts[0][0]}${parts.length > 1 ? parts.at(-1)?.[0] : ''}`.toUpperCase()
}

export function ProfileAvatar({
  fullName,
  photoUrl,
  className,
}: ProfileAvatarProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null)
  const showPhoto = Boolean(photoUrl && failedUrl !== photoUrl)
  return (
    <span
      className={cn('profile-avatar', className)}
      aria-label={`${fullName ?? 'Member'} profile picture`}
    >
      {showPhoto ? (
        <img
          alt=""
          src={photoUrl ?? ''}
          onError={() => setFailedUrl(photoUrl ?? null)}
        />
      ) : (
        <span aria-hidden="true">{initials(fullName)}</span>
      )}
    </span>
  )
}
