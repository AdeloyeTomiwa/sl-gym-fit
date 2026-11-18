import { Link } from 'react-router-dom'
import type { ReactNode } from 'react'
import { Badge, Card, Heading, Text } from '../ui'
import type { PublicBranch, PublicPlan } from '../../types/public-catalog'
import { formatNaira } from '../../utils/currency'

export function PageIntro({
  eyebrow,
  title,
  children,
  image,
  imageAlt,
}: {
  eyebrow: string
  title: string
  children: ReactNode
  image?: string
  imageAlt?: string
}) {
  return (
    <header
      className={
        image ? 'public-intro public-intro-with-image' : 'public-intro'
      }
    >
      <div className="public-intro-copy">
        <Text tone="eyebrow">{eyebrow}</Text>
        <Heading level={1} className="mt-3">
          {title}
        </Heading>
        <Text className="mt-4 max-w-2xl text-lg text-slate-600">
          {children}
        </Text>
      </div>
      {image && (
        <img
          className="public-intro-image"
          src={image}
          alt={imageAlt ?? ''}
          loading="eager"
        />
      )}
    </header>
  )
}

export function BranchCard({ branch }: { branch: PublicBranch }) {
  return (
    <Card className="public-card branch-card flex h-full flex-col">
      <Text tone="eyebrow">{branch.city}</Text>
      <Heading level={3} className="mt-3">
        {branch.name}
      </Heading>
      <Text tone="muted" className="mt-3">
        {branch.address || 'Address available from our front desk.'}
      </Text>
      <div className="mt-4 flex flex-wrap gap-2">
        {branch.facilities.slice(0, 4).map((item) => (
          <Badge key={item}>{item}</Badge>
        ))}
      </div>
      <Link
        className="public-text-link mt-auto pt-6"
        to={`/branches/${branch.id}`}
      >
        Explore this branch <span aria-hidden="true">→</span>
      </Link>
    </Card>
  )
}

export function PlanCard({
  plan,
  featured = false,
}: {
  plan: PublicPlan
  featured?: boolean
}) {
  return (
    <Card
      className={`public-card plan-card flex h-full flex-col ${featured ? 'plan-card-featured' : ''}`}
    >
      {featured && (
        <span className="plan-featured-label">
          <span aria-hidden="true" />
          Most popular
        </span>
      )}
      <Heading level={3} className="mt-3">
        {plan.name}
      </Heading>
      <p className="mt-4">
        <strong className="text-3xl">
          {formatNaira(plan.price_kobo / 100)}
        </strong>
        <span className="text-slate-500"> / {plan.duration_days} days</span>
      </p>
      <ul className="public-checks">
        <li>
          {plan.all_day_access ? 'All-day gym access' : 'Scheduled access'}
        </li>
        <li>
          {plan.class_access ? 'Group classes included' : 'Gym floor access'}
        </li>
        <li>{plan.booking_limit_per_week} class bookings weekly</li>
        <li>{plan.guest_passes_per_month} guest passes monthly</li>
        {plan.freeze_enabled && <li>Membership freeze available</li>}
      </ul>
      <Link
        className="ds-link-button mt-auto bg-[var(--brand-purple-700)] text-white"
        to={`/join?plan=${plan.id}`}
      >
        Choose {plan.name}
      </Link>
    </Card>
  )
}

export function PublicDataState({
  loading,
  error,
  onRetry,
}: {
  loading: boolean
  error: string
  onRetry: () => void
}) {
  if (loading)
    return <Card role="status">Loading the latest gym information…</Card>
  if (error)
    return (
      <Card role="alert">
        <Heading level={3}>Something went wrong</Heading>
        <Text>{error}</Text>
        <button className="public-text-link mt-3" onClick={onRetry}>
          Try again
        </button>
      </Card>
    )
  return null
}
