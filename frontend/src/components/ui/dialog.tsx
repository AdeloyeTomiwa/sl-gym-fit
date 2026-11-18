import type { ReactNode } from 'react'
import { Button } from './button'
import { Modal } from './modal'

type ConfirmationDialogProps = {
  open: boolean
  title: string
  message: string
  confirmText?: string
  cancelText?: string
  onConfirm: () => void
  onCancel: () => void
  tone?: 'danger' | 'primary'
  extra?: ReactNode
}

export function ConfirmationDialog({
  open,
  title,
  message,
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  onConfirm,
  onCancel,
  tone = 'primary',
  extra,
}: ConfirmationDialogProps) {
  return (
    <Modal open={open} title={title} onClose={onCancel}>
      <p className="text-sm text-slate-700">{message}</p>
      {extra ? <div className="mt-3">{extra}</div> : null}
      <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button onClick={onCancel} variant="secondary">
          {cancelText}
        </Button>
        <Button
          onClick={onConfirm}
          variant={tone === 'danger' ? 'danger' : 'primary'}
        >
          {confirmText}
        </Button>
      </div>
    </Modal>
  )
}
