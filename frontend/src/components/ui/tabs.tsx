import type { ReactNode } from 'react'
import { cn } from '../../utils/cn'

export type TabItem<T extends string> = {
  value: T
  label: string
}

type TabsProps<T extends string> = {
  tabs: TabItem<T>[]
  value: T
  onChange: (value: T) => void
  children: ReactNode
}

export function Tabs<T extends string>({
  tabs,
  value,
  onChange,
  children,
}: TabsProps<T>) {
  return (
    <div>
      <div className="flex flex-wrap gap-2 rounded-2xl border border-slate-200 bg-white/90 p-2">
        {tabs.map((tab) => (
          <button
            className={cn(
              'rounded-xl px-3 py-2 text-sm font-medium transition',
              value === tab.value
                ? 'bg-[var(--brand-purple-700)] text-white'
                : 'text-slate-700 hover:bg-slate-100',
            )}
            key={tab.value}
            onClick={() => onChange(tab.value)}
            type="button"
          >
            {tab.label}
          </button>
        ))}
      </div>
      <div className="mt-4">{children}</div>
    </div>
  )
}
