import { useId, type TextareaHTMLAttributes } from 'react'
import { cn } from '../../utils/cn'
type Props = TextareaHTMLAttributes<HTMLTextAreaElement> & {
  label?: string
  error?: string
  hint?: string
}
export function Textarea({
  label,
  error,
  hint,
  id,
  className,
  'aria-describedby': describedBy,
  ...props
}: Props) {
  const generatedId = useId()
  const fieldId = id ?? generatedId
  const descriptionId = `${fieldId}-description`
  return (
    <div className="ds-field">
      {label && (
        <label htmlFor={fieldId}>
          {label}
          {props.required && <span aria-hidden="true"> *</span>}
        </label>
      )}
      <textarea
        {...props}
        id={fieldId}
        className={cn('ds-control', error && 'ds-control-invalid', className)}
        aria-invalid={error ? true : props['aria-invalid']}
        aria-describedby={
          [describedBy, error || hint ? descriptionId : undefined]
            .filter(Boolean)
            .join(' ') || undefined
        }
      />
      {(error || hint) && (
        <p
          id={descriptionId}
          className={error ? 'text-sm text-red-700' : 'text-sm text-slate-600'}
        >
          {error || hint}
        </p>
      )}
    </div>
  )
}
