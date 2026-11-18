import { brand } from '../config/branding'

export function BrandWordmark({ className = '' }: { className?: string }) {
  return (
    <strong className={`brand-wordmark ${className}`.trim()}>
      <span>{brand.shortName}</span>
      <span>{brand.suffix}</span>
    </strong>
  )
}
