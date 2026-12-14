import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  PlanCard,
  PublicDataState,
  SiteMessage,
} from '../../components/public/public-elements'
import {
  ArrowIcon,
  ChevronIcon,
  ClockIcon,
  DumbbellIcon,
  PhoneAppIcon,
  PinIcon,
  UsersIcon,
  WalletIcon,
} from '../../components/public/site-icons'
import { usePublicCatalog } from '../../hooks/use-public-catalog'
import type { PublicBranch, PublicClass } from '../../types/public-catalog'
import { formatNaira } from '../../utils/currency'

const SLIDE_MS = 7000

const slides = [
  {
    image: '/images/hero-training-ground.webp',
    imageAlt:
      'Man holding a medicine ball in a deep squat on a large training floor',
    focus: '60% 40%',
    kicker: 'Gym · Classes · Coaching',
    title: (
      <>
        Train hard. <span>Live strong.</span>
      </>
    ),
    lede: 'Flexible memberships, high-energy classes and coaches who help you build a routine that actually lasts.',
    primary: { to: '/plans', label: 'Start your membership' },
    secondary: { to: '/branches', label: 'Find a gym' },
  },
  {
    image: '/images/why-conditioning.webp',
    imageAlt:
      'Woman and man skipping with ropes in front of a wall of kettlebells',
    focus: '45% 35%',
    kicker: 'Group classes',
    title: (
      <>
        Sweat it out <span>together.</span>
      </>
    ),
    lede: 'Coach-led strength, HIIT and mobility sessions on the timetable every week.',
    primary: { to: '/classes', label: 'See the timetable' },
    secondary: { to: '/plans', label: 'Compare plans' },
  },
  {
    image: '/images/location-floor.webp',
    imageAlt: 'Members lifting on an open gym floor with racks and platforms',
    focus: '50% 58%',
    kicker: 'Personal training',
    title: (
      <>
        Coaching that <span>meets you there.</span>
      </>
    ),
    lede: 'Work one-to-one with a coach who plans every session around your goal and your level.',
    primary: { to: '/personal-training', label: 'Book a coach' },
    secondary: { to: '/trainers', label: 'Meet the trainers' },
  },
]

const programmes = [
  {
    title: 'Strength',
    image: '/images/program-strength.webp',
    focus: '50% 18%',
    imageAlt:
      'Woman in an orange vest holding a weighted bar across her shoulders',
    to: '/classes',
  },
  {
    title: 'Boxing',
    image: '/images/program-boxing.webp',
    focus: '80% 42%',
    imageAlt: 'Man striking a heavy punch bag in a bright gym',
    to: '/classes',
  },
  {
    title: 'Personal coaching',
    image: '/images/program-coaching.webp',
    focus: '78% 18%',
    imageAlt: 'Coach encouraging a woman through a dumbbell exercise',
    to: '/personal-training',
  },
  {
    title: 'Cardio',
    image: '/images/program-cardio.webp',
    focus: '86% 18%',
    imageAlt: 'Woman training on a cardio machine with a coach beside her',
    to: '/classes',
  },
]

const benefits = [
  {
    icon: UsersIcon,
    title: 'Friendly coaching',
    body: 'Trainers who help first-timers and regulars train safely.',
  },
  {
    icon: WalletIcon,
    title: 'Clear naira pricing',
    body: 'Every plan and benefit listed before you commit.',
  },
  {
    icon: DumbbellIcon,
    title: 'Train your way',
    body: 'Gym floor, group classes or a personal coach.',
  },
  {
    icon: PhoneAppIcon,
    title: 'Everything online',
    body: 'Bookings, visits and membership in your account.',
  },
]

function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

function HeroSlider() {
  const [active, setActive] = useState(0)
  const [paused, setPaused] = useState(false)
  const [still] = useState(prefersReducedMotion)
  const count = slides.length
  const go = (index: number) => setActive((index + count) % count)

  useEffect(() => {
    if (paused || still) return
    const timer = window.setTimeout(
      () => setActive((current) => (current + 1) % count),
      SLIDE_MS,
    )
    return () => window.clearTimeout(timer)
  }, [active, paused, still, count])

  return (
    <section
      className="hp-slider"
      aria-roledescription="carousel"
      aria-label="Welcome to SL Gym/FIT"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      {slides.map((slide, index) => {
        const current = index === active
        const Heading = index === 0 ? 'h1' : 'h2'
        return (
          <div
            key={slide.image}
            className={`hp-slide ${current ? 'is-active' : ''}`}
            role="group"
            aria-roledescription="slide"
            aria-label={`${index + 1} of ${count}`}
            aria-hidden={!current}
            inert={!current}
          >
            <img
              src={slide.image}
              alt={slide.imageAlt}
              style={{ objectPosition: slide.focus }}
              fetchPriority={index === 0 ? 'high' : 'low'}
              loading={index === 0 ? 'eager' : 'lazy'}
            />
            <div className="site-wrap hp-slide-copy">
              <p className="hp-slide-kicker">{slide.kicker}</p>
              <Heading id={index === 0 ? 'hero-heading' : undefined}>
                {slide.title}
              </Heading>
              <p className="hp-slide-lede">{slide.lede}</p>
              <div className="hp-slide-actions">
                <Link className="site-btn site-btn-lg" to={slide.primary.to}>
                  {slide.primary.label}
                  <ArrowIcon />
                </Link>
                <Link
                  className="site-btn site-btn-ghost site-btn-lg"
                  to={slide.secondary.to}
                >
                  {index === 0 && <PinIcon />}
                  {slide.secondary.label}
                </Link>
              </div>
            </div>
          </div>
        )
      })}

      <div className="hp-slider-ui">
        <div className="site-wrap">
          <button
            className="hp-slider-arrow"
            type="button"
            aria-label="Previous slide"
            onClick={() => go(active - 1)}
          >
            <ChevronIcon direction="left" />
          </button>
          <div className="hp-slider-dots">
            {slides.map((slide, index) => (
              <button
                key={slide.image}
                type="button"
                aria-label={`Show slide ${index + 1}`}
                aria-current={index === active}
                className={index === active ? 'is-active' : ''}
                onClick={() => go(index)}
              />
            ))}
          </div>
          <button
            className="hp-slider-arrow"
            type="button"
            aria-label="Next slide"
            onClick={() => go(active + 1)}
          >
            <ChevronIcon direction="right" />
          </button>
        </div>
      </div>
      {!still && (
        <span
          key={active}
          className={`hp-slider-progress ${paused ? 'is-paused' : ''}`}
          style={{ animationDuration: `${SLIDE_MS}ms` }}
          aria-hidden="true"
        />
      )}
    </section>
  )
}

function groupByCity(branches: PublicBranch[]) {
  const cities = new Map<string, PublicBranch[]>()
  branches.forEach((branch) => {
    // Group by state so neighbourhood branches (Lekki, Surulere) sit under Lagos.
    const state = branch.state?.trim()
    const city = (state === 'FCT' ? 'Abuja' : state) || branch.city || 'Other'
    cities.set(city, [...(cities.get(city) ?? []), branch])
  })
  return [...cities.entries()].sort(([a], [b]) => a.localeCompare(b))
}

function BranchFinder({ branches }: { branches: PublicBranch[] }) {
  const [openCity, setOpenCity] = useState<string | null>(null)
  const ref = useRef<HTMLDivElement>(null)
  const cities = groupByCity(branches)

  useEffect(() => {
    if (!openCity) return
    const onPointer = (event: PointerEvent) => {
      if (!ref.current?.contains(event.target as Node)) setOpenCity(null)
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpenCity(null)
    }
    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [openCity])

  return (
    <div className="hp-finder-cities" ref={ref}>
      {cities.map(([city, list]) => {
        const open = openCity === city
        const menuId = `finder-${city.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`
        return (
          <div className="hp-finder-city" key={city}>
            <button
              type="button"
              aria-expanded={open}
              aria-controls={menuId}
              onClick={() => setOpenCity(open ? null : city)}
            >
              {city}
              <ChevronIcon />
            </button>
            <ul id={menuId} hidden={!open}>
              {list.map((branch) => (
                <li key={branch.id}>
                  <Link to={`/branches/${branch.id}`}>
                    <strong>{branch.name}</strong>
                    <small>{branch.address || branch.city}</small>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )
      })}
      <Link className="hp-finder-all" to="/branches">
        All locations
        <ArrowIcon />
      </Link>
    </div>
  )
}

const cardDate = new Intl.DateTimeFormat('en-NG', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  timeZone: 'Africa/Lagos',
})
const cardTime = new Intl.DateTimeFormat('en-NG', {
  hour: 'numeric',
  minute: '2-digit',
  timeZone: 'Africa/Lagos',
})

function ClassCard({ item }: { item: PublicClass }) {
  const start = new Date(item.start_time)
  const valid = !Number.isNaN(start.getTime())
  return (
    <li className="hp-class-card" data-reveal>
      <span className="hp-class-tag">Class</span>
      {valid && (
        <time dateTime={item.start_time}>
          {cardDate.format(start)} · {cardTime.format(start)}
        </time>
      )}
      <h3>{item.title}</h3>
      <p>
        <span>Led by {item.trainer_name}</span>
        <span>{item.branch_name}</span>
      </p>
      <div className="hp-class-foot">
        <span>{item.capacity} places</span>
        <Link to="/login" aria-label={`Sign in to book ${item.title}`}>
          Book
          <ArrowIcon />
        </Link>
      </div>
    </li>
  )
}

export function LandingPage() {
  const state = usePublicCatalog()
  const data = state.data
  const startingPlan = data?.plans.length
    ? data.plans.reduce((low, plan) =>
        plan.price_kobo < low.price_kobo ? plan : low,
      )
    : undefined

  return (
    <>
      <HeroSlider />

      <section className="hp-finder" aria-labelledby="finder-heading">
        <div className="site-wrap">
          <div className="hp-finder-panel">
            <div className="hp-finder-head">
              <h2 id="finder-heading">Find a gym close to you</h2>
              {data && (
                <dl
                  className="hp-finder-stats"
                  aria-label="Current gym catalogue"
                >
                  <div>
                    <dt>Locations</dt>
                    <dd>{data.branches.length}</dd>
                  </div>
                  <div>
                    <dt>Membership plans</dt>
                    <dd>{data.plans.length}</dd>
                  </div>
                  <div>
                    <dt>Scheduled classes</dt>
                    <dd>{data.classes.length}</dd>
                  </div>
                </dl>
              )}
            </div>
            {data && data.branches.length > 0 ? (
              <BranchFinder branches={data.branches} />
            ) : (
              <div className="hp-finder-cities">
                <Link className="hp-finder-all" to="/branches">
                  View our locations
                  <ArrowIcon />
                </Link>
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="hp-section" aria-labelledby="programmes-heading">
        <div className="site-wrap">
          <div className="hp-head">
            <h2 id="programmes-heading">
              Find your <span>way to train</span>
            </h2>
            <p>
              Four ways to get stronger, fitter and more confident. Mix them to
              suit your week.
            </p>
          </div>
          <div className="hp-tiles">
            {programmes.map((item) => (
              <Link
                className="hp-tile"
                to={item.to}
                key={item.title}
                data-reveal
              >
                <img
                  src={item.image}
                  alt={item.imageAlt}
                  loading="lazy"
                  style={{ objectPosition: item.focus }}
                />
                <strong>{item.title}</strong>
                <span className="hp-tile-go" aria-hidden="true">
                  <ChevronIcon direction="right" />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {(state.loading || state.error) && (
        <div className="site-wrap site-state-wrap">
          <PublicDataState
            loading={state.loading}
            error={state.error}
            onRetry={state.reload}
          />
        </div>
      )}

      {data && data.plans.length > 0 && (
        <section className="hp-plans" aria-labelledby="plans-heading">
          <div className="site-wrap">
            <div className="hp-plans-head">
              <h2 id="plans-heading">
                Your <span>strongest</span> self starts today
              </h2>
              {startingPlan && (
                <p>
                  <span>Memberships from</span>{' '}
                  <strong>{formatNaira(startingPlan.price_kobo / 100)}</strong>.
                  Straightforward naira pricing with the benefits listed up
                  front.
                </p>
              )}
            </div>
            <div className="site-plan-grid">
              {data.plans.slice(0, 3).map((plan, index) => (
                <PlanCard
                  key={plan.id}
                  plan={plan}
                  featured={data.plans.length > 2 && index === 1}
                />
              ))}
            </div>
            <p className="site-center">
              <Link className="site-btn site-btn-dark" to="/plans">
                Compare all memberships
                <ArrowIcon />
              </Link>
            </p>
          </div>
        </section>
      )}

      <section className="hp-section" aria-labelledby="benefits-heading">
        <div className="site-wrap">
          <div className="hp-benefits" data-reveal>
            <div className="hp-benefits-intro">
              <p className="hp-benefits-badge">Members</p>
              <h2 id="benefits-heading">Member benefits</h2>
              <p>
                More than a gym membership. Every plan comes with the support,
                flexibility and tools to keep you showing up.
              </p>
              <Link className="site-btn" to="/plans">
                Explore memberships
                <ArrowIcon />
              </Link>
            </div>
            <ul className="hp-benefits-list">
              {benefits.map(({ icon: Icon, title, body }) => (
                <li key={title}>
                  <Icon />
                  <strong>{title}</strong>
                  <p>{body}</p>
                </li>
              ))}
            </ul>
            <img
              className="hp-benefits-photo"
              src="/images/cta-athlete.webp"
              alt="Confident woman in training gear standing beside gym equipment"
              loading="lazy"
            />
          </div>
        </div>
      </section>

      {data && (
        <section
          className="hp-section hp-section-tint"
          aria-labelledby="classes-heading"
        >
          <div className="site-wrap">
            <div className="hp-head hp-head-split">
              <div>
                <h2 id="classes-heading">
                  Classes <span>coming up</span>
                </h2>
                <p>Reserve your place after signing in to your account.</p>
              </div>
              <Link className="site-btn site-btn-dark" to="/classes">
                <ClockIcon />
                Full timetable
              </Link>
            </div>
            {data.classes.length > 0 ? (
              <ol className="hp-class-grid">
                {data.classes.slice(0, 4).map((item) => (
                  <ClassCard item={item} key={item.id} />
                ))}
              </ol>
            ) : (
              <SiteMessage title="New class times are being prepared.">
                Check the timetable soon for the latest sessions.
              </SiteMessage>
            )}
          </div>
        </section>
      )}
    </>
  )
}
