import { useState, type HTMLAttributes } from 'react'
import { createPortal } from 'react-dom'
import { cn } from '../../utils/cn'

type AlertVariant = 'info' | 'success' | 'warning' | 'error'

type AlertProps = HTMLAttributes<HTMLDivElement> & {
  variant?: AlertVariant
  title?: string
  dismissLabel?: string
  onDismiss?: () => void
  portal?: boolean
}

const variantClasses: Record<AlertVariant, string> = {
  info: 'border-blue-200 bg-blue-50 text-blue-950',
  success: 'border-violet-200 bg-violet-50 text-violet-950',
  warning: 'border-amber-200 bg-amber-50 text-amber-950',
  error: 'border-red-200 bg-red-50 text-red-950',
}

function toastViewport() {
  let viewport = document.getElementById('toast-viewport')
  if (!viewport) {
    viewport = document.createElement('div')
    viewport.id = 'toast-viewport'
    viewport.className =
      'pointer-events-none fixed inset-x-0 top-0 z-[100] flex max-h-screen flex-col items-center gap-3 overflow-y-auto px-4 py-4 sm:px-6'
    viewport.setAttribute('aria-label', 'Notifications')
    document.body.appendChild(viewport)
  }
  return viewport
}

export function Alert({
  variant = 'info',
  title,
  dismissLabel = 'Dismiss notification',
  onDismiss,
  portal = true,
  className,
  children,
  ...props
}: AlertProps) {
  const signature = `${title ?? ''}:${typeof children === 'string' ? children : ''}`
  const [dismissedSignature, setDismissedSignature] = useState<string>()

  if (dismissedSignature === signature) return null

  const alert = (
    <div
      className={cn(
        'pointer-events-auto w-full max-w-xl rounded-2xl px-4 py-3 text-sm shadow-xl ring-1 ring-black/5 sm:px-5',
        variantClasses[variant],
        className,
      )}
      role={variant === 'error' || variant === 'warning' ? 'alert' : 'status'}
      {...props}
    >
      <div className="flex items-start gap-4">
        <div className="min-w-0 flex-1">
          {title ? <p className="font-semibold">{title}</p> : null}
          {children ? (
            <div className={cn(title ? 'mt-1' : '')}>{children}</div>
          ) : null}
        </div>
        <button
          aria-label={dismissLabel}
          className="-mr-1 -mt-1 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xl leading-none transition hover:bg-black/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-current"
          onClick={() => {
            setDismissedSignature(signature)
            onDismiss?.()
          }}
          type="button"
        >
          <span aria-hidden="true">×</span>
        </button>
      </div>
    </div>
  )
  return portal ? createPortal(alert, toastViewport()) : alert
}
