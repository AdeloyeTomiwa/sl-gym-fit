type MetricPillProps = {
  label: string
  value: string
}

export function MetricPill({ label, value }: MetricPillProps) {
  return (
    <article className="elevated-surface rounded-2xl bg-white p-5">
      <p className="text-xs uppercase tracking-[0.14em] text-slate-500">
        {label}
      </p>
      <p className="mt-2 text-2xl font-semibold text-[var(--brand-purple-800)]">
        {value}
      </p>
    </article>
  )
}
