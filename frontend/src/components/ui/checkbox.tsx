import { useId, type InputHTMLAttributes, type ReactNode } from 'react'
export function Checkbox({
  label,
  error,
  id,
  ...props
}: Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> & {
  label: ReactNode
  error?: string
}) {
  const generatedId = useId()
  const fieldId = id ?? generatedId
  return (
    <div className="ds-field">
      <label className="flex items-start gap-3" htmlFor={fieldId}>
        <input
          {...props}
          className="mt-1 size-4 accent-[var(--brand-purple-700)]"
          id={fieldId}
          type="checkbox"
          aria-invalid={!!error}
          aria-describedby={
            error ? `${fieldId}-error` : props['aria-describedby']
          }
        />
        {label}
      </label>
      {error && (
        <p className="text-sm text-red-700" id={`${fieldId}-error`}>
          {error}
        </p>
      )}
    </div>
  )
}
