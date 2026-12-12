import type { ReactNode } from 'react'
import { Card } from './card'
type Props = { title: string; message: string; action?: ReactNode }
export function LoadingState({ title, message }: Props) {
  return (
    <Card role="status" aria-live="polite" aria-busy="true">
      <div className="ds-spinner mb-4" aria-hidden="true" />
      <h2 className="text-lg font-semibold">{title}</h2>
      <p className="mt-2 text-sm text-slate-600">{message}</p>
    </Card>
  )
}
export function EmptyState({ title, message, action }: Props) {
  return (
    <Card className="border-dashed text-center">
      <span
        aria-hidden="true"
        className="mx-auto mb-4 block h-1 w-10 rounded-full bg-[var(--amber)]"
      />
      <h2 className="text-lg font-semibold">{title}</h2>
      <p className="mt-2 text-sm text-slate-600">{message}</p>
      {action && <div className="mt-4">{action}</div>}
    </Card>
  )
}
export function ErrorState({ title, message, action }: Props) {
  return (
    <Card role="alert" className="bg-red-50">
      <h2 className="text-lg font-semibold text-red-900">{title}</h2>
      <p className="mt-2 text-sm text-red-700">{message}</p>
      {action && <div className="mt-4">{action}</div>}
    </Card>
  )
}
