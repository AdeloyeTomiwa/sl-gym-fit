import type { ReactNode } from 'react'

type SidebarProps = {
  title: string
  subtitle?: string
  children: ReactNode
}

export function Sidebar({ title, subtitle, children }: SidebarProps) {
  return (
    <aside className="hidden lg:block lg:w-72">
      <div className="sticky top-6 rounded-3xl border border-slate-200 bg-white/85 p-5 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
        {subtitle ? (
          <p className="mt-1 text-sm text-slate-600">{subtitle}</p>
        ) : null}
        <div className="mt-4">{children}</div>
      </div>
    </aside>
  )
}
