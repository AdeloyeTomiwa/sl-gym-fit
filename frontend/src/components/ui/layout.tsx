import type { HTMLAttributes } from 'react'
import { cn } from '../../utils/cn'
export function Container({
  className,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('ds-container', className)} {...props} />
}
export function Stack({
  gap = 'md',
  className,
  ...props
}: HTMLAttributes<HTMLDivElement> & { gap?: 'sm' | 'md' | 'lg' }) {
  return (
    <div className={cn('ds-stack', `ds-gap-${gap}`, className)} {...props} />
  )
}
export function Grid({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('ds-grid', className)} {...props} />
}
