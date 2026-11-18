import type { HTMLAttributes } from 'react'
import { cn } from '../../utils/cn'

export function Heading({
  level = 2,
  className,
  ...props
}: HTMLAttributes<HTMLHeadingElement> & { level?: 1 | 2 | 3 | 4 }) {
  const Tag = `h${level}` as 'h1' | 'h2' | 'h3' | 'h4'
  return (
    <Tag
      className={cn('ds-heading', `ds-heading-${level}`, className)}
      {...props}
    />
  )
}
export function Text({
  tone = 'default',
  className,
  ...props
}: HTMLAttributes<HTMLParagraphElement> & {
  tone?: 'default' | 'muted' | 'eyebrow'
}) {
  return (
    <p className={cn('ds-text', `ds-text-${tone}`, className)} {...props} />
  )
}
