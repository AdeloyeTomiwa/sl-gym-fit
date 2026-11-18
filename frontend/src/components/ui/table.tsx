import type { HTMLAttributes, TableHTMLAttributes } from 'react'
import { cn } from '../../utils/cn'

export function TableContainer({
  className,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      tabIndex={0}
      role="region"
      aria-label="Scrollable table"
      className={cn(
        'max-w-full overflow-x-auto rounded-2xl border border-slate-200 bg-white',
        className,
      )}
      {...props}
    />
  )
}

export function Table({
  className,
  ...props
}: TableHTMLAttributes<HTMLTableElement>) {
  return (
    <table
      className={cn(
        'min-w-full divide-y divide-slate-200 text-left text-sm',
        className,
      )}
      {...props}
    />
  )
}
