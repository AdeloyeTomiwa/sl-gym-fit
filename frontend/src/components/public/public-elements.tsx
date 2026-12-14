import { Link } from 'react-router-dom'
import type { ReactNode } from 'react'
import type {
  PublicBranch,
  PublicClass,
  PublicPlan,
  PublicTrainer,
} from '../../types/public-catalog'
import { formatNaira } from '../../utils/currency'
import { PublicBreadcrumbs } from '../seo'
import { ArrowIcon, CheckIcon, PinIcon, SparkleIcon } from './site-icons'

/** Purple page header used by every inner page of the public website. */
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
    <header className={image ? 'pg-hero pg-hero-image' : 'pg-hero'}>
      <div className="site-wrap pg-hero-grid">
        <div className="pg-hero-copy">
          <PublicBreadcrumbs />
          <p className="site-kicker site-kicker-dark">
            <SparkleIcon />
            {eyebrow}
          </p>
          <h1>{title}</h1>
          <div className="pg-hero-text">{children}</div>
        </div>
        {image && (
          <figure className="pg-hero-figure">
            <img src={image} alt={imageAlt ?? ''} fetchPriority="high" />
            <SparkleIcon className="pg-hero-spark" />
          </figure>
        )}
      </div>
    </header>
  )
}

/** Consistent section heading: kicker, title and optional supporting copy. */
export function SectionHeader({
  kicker,
  title,
  id,
  children,
  action,
  align = 'split',
  tone = 'light',
}: {
  kicker: string
  title: string
  id?: string
  children?: ReactNode
  action?: ReactNode
  align?: 'split' | 'center'
  tone?: 'light' | 'dark'
}) {
  return (
    <header
      className={`site-section-head site-section-head-${align} ${tone === 'dark' ? 'is-dark' : ''}`}
    >
      <div>
        <p
          className={`site-kicker ${tone === 'dark' ? 'site-kicker-dark' : ''}`}
        >
          <SparkleIcon />
          {kicker}
        </p>
        <h2 id={id}>{title}</h2>
        {children && <p className="site-section-lede">{children}</p>}
      </div>
      {action}
    </header>
  )
}

export function ArrowLink({
  to,
  children,
  className = '',
}: {
  to: string
  children: ReactNode
  className?: string
}) {
  return (
    <Link className={`site-arrow-link ${className}`.trim()} to={to}>
      {children}
      <ArrowIcon />
    </Link>
  )
}

export function BranchCard({ branch }: { branch: PublicBranch }) {
  return (
    <article className="site-branch-card" data-reveal>
      <span className="site-chip">
        <PinIcon />
        {branch.city}
        {branch.state ? `, ${branch.state}` : ''}
      </span>
      <h3>{branch.name}</h3>
      <p>{branch.address || 'Address available from our front desk.'}</p>
      {branch.facilities.length > 0 && (
        <ul className="site-tag-list" aria-label="Facilities">
          {branch.facilities.slice(0, 4).map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      )}
      <ArrowLink className="site-card-link" to={`/branches/${branch.id}`}>
        Explore this branch
      </ArrowLink>
    </article>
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
    <article
      className={`site-plan-card ${featured ? 'is-featured' : ''}`}
      data-reveal
    >
      {featured && <span className="site-plan-flag">Most popular</span>}
      <h3>{plan.name}</h3>
      <p className="site-plan-price">
        <strong>{formatNaira(plan.price_kobo / 100)}</strong>
        <span>/ {plan.duration_days} days</span>
      </p>
      {plan.joining_fee_kobo > 0 && (
        <p className="site-plan-note">
          + {formatNaira(plan.joining_fee_kobo / 100)} joining fee
        </p>
      )}
      <ul className="site-plan-list">
        <li>
          <CheckIcon />
          {plan.all_day_access ? 'All-day gym access' : 'Scheduled access'}
        </li>
        <li>
          <CheckIcon />
          {plan.class_access ? 'Group classes included' : 'Gym floor access'}
        </li>
        <li>
          <CheckIcon />
          {plan.booking_limit_per_week} class bookings weekly
        </li>
        <li>
          <CheckIcon />
          {plan.guest_passes_per_month === 0
            ? 'No guest passes'
            : plan.guest_passes_per_month === 1
              ? '1 guest pass monthly'
              : `${plan.guest_passes_per_month} guest passes monthly`}
        </li>
        {plan.freeze_enabled && (
          <li>
            <CheckIcon />
            Membership freeze available
          </li>
        )}
      </ul>
      <Link className="site-btn site-plan-action" to={`/join?plan=${plan.id}`}>
        Choose {plan.name}
      </Link>
    </article>
  )
}

const dayFormat = new Intl.DateTimeFormat('en-NG', {
  day: '2-digit',
  timeZone: 'Africa/Lagos',
})
const monthFormat = new Intl.DateTimeFormat('en-NG', {
  month: 'short',
  timeZone: 'Africa/Lagos',
})
const whenFormat = new Intl.DateTimeFormat('en-NG', {
  weekday: 'long',
  hour: 'numeric',
  minute: '2-digit',
  timeZone: 'Africa/Lagos',
})

/** One line of the public class timetable. */
export function ClassRow({ item }: { item: PublicClass }) {
  const start = new Date(item.start_time)
  const valid = !Number.isNaN(start.getTime())
  return (
    <li className="site-class-row" data-reveal>
      <time className="site-class-date" dateTime={item.start_time}>
        <strong>{valid ? dayFormat.format(start) : '--'}</strong>
        <span>{valid ? monthFormat.format(start) : ''}</span>
      </time>
      <div className="site-class-main">
        <h3>{item.title}</h3>
        <p>
          {valid && <span>{whenFormat.format(start)}</span>}
          <span>Led by {item.trainer_name}</span>
          <span>{item.branch_name}</span>
        </p>
      </div>
      <span className="site-class-spaces">{item.capacity} places</span>
      <Link
        className="site-class-book"
        to="/login"
        aria-label={`Sign in to book ${item.title}`}
      >
        Book
        <ArrowIcon />
      </Link>
    </li>
  )
}

export function ClassList({ classes }: { classes: PublicClass[] }) {
  return (
    <ol className="site-class-list">
      {classes.map((item) => (
        <ClassRow item={item} key={item.id} />
      ))}
    </ol>
  )
}

export function TrainerCard({ trainer }: { trainer: PublicTrainer }) {
  const initials = trainer.name
    .split(' ')
    .map((word) => word[0])
    .slice(0, 2)
    .join('')
  return (
    <article className="site-trainer-card" data-reveal>
      <span className="site-trainer-avatar" aria-hidden="true">
        {initials}
      </span>
      <h3>{trainer.name}</h3>
      <p className="site-trainer-branch">
        {trainer.branch_name || 'Available across branches'}
      </p>
      <p>
        {trainer.bio ||
          'Supportive coaching built around safe, steady progress.'}
      </p>
      {trainer.specialties.length > 0 && (
        <ul className="site-tag-list" aria-label="Specialties">
          {trainer.specialties.map((tag) => (
            <li key={tag}>{tag}</li>
          ))}
        </ul>
      )}
      {(trainer.availability?.length ?? 0) > 0 && (
        <p className="site-trainer-slots">
          {trainer.availability.length} weekly coaching slots published
        </p>
      )}
    </article>
  )
}

/** Deep purple call-to-action band used at the end of inner pages. */
export function CtaBand({
  title,
  children,
  to,
  action,
}: {
  title: string
  children: ReactNode
  to: string
  action: string
}) {
  return (
    <section className="site-cta-band" data-reveal>
      <SparkleIcon className="site-cta-spark" />
      <div>
        <h2>{title}</h2>
        <p>{children}</p>
      </div>
      <Link className="site-btn" to={to}>
        {action}
        <ArrowIcon />
      </Link>
    </section>
  )
}

export function SiteMessage({
  title,
  children,
}: {
  title: string
  children: ReactNode
}) {
  return (
    <div className="site-message">
      <SparkleIcon />
      <h3>{title}</h3>
      <p>{children}</p>
    </div>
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
    return (
      <div className="site-message" role="status">
        <span className="ds-spinner" aria-hidden="true" />
        <p>Loading the latest gym information…</p>
      </div>
    )
  if (error)
    return (
      <div className="site-message is-error" role="alert">
        <h3>Something went wrong</h3>
        <p>{error}</p>
        <button className="site-btn site-btn-sm" onClick={onRetry}>
          Try again
        </button>
      </div>
    )
  return null
}
