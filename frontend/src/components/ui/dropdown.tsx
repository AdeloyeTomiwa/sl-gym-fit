import type { ReactNode } from 'react'

type DropdownProps = {
  triggerLabel: string
  children: ReactNode
}

export function Dropdown({ triggerLabel, children }: DropdownProps) {
  return (
    <details className="group relative">
      <summary className="list-none rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-800 cursor-pointer">
        {triggerLabel}
      </summary>
      <div className="absolute right-0 z-40 mt-2 min-w-52 rounded-xl border border-slate-200 bg-white p-2 shadow-lg">
        {children}
      </div>
    </details>
  )
}
