import { Link } from 'react-router-dom'
import {
  ArrowLink,
  ClassList,
  PlanCard,
  PublicDataState,
  SectionHeader,
  SiteMessage,
} from '../../components/public/public-elements'
import {
  ArrowIcon,
  DumbbellIcon,
  PhoneAppIcon,
  PinIcon,
  SparkleIcon,
  UsersIcon,
  WalletIcon,
} from '../../components/public/site-icons'
import { usePublicCatalog } from '../../hooks/use-public-catalog'
import { formatNaira } from '../../utils/currency'

const programmes = [
  {
    title: 'Strength',
    description: 'Barbells, racks and structured sessions to build power.',
    image: '/images/program-strength.webp',
    focus: '50% 18%',
    imageAlt:
      'Woman in an orange vest holding a weighted bar across her shoulders',
    to: '/classes',
  },
  {
    title: 'Boxing & conditioning',
    description: 'Bag work and circuits that sharpen fitness and focus.',
    image: '/images/program-boxing.webp',
    focus: '80% 42%',
    imageAlt: 'Man striking a heavy punch bag in a bright gym',
    to: '/classes',
  },
  {
    title: 'Personal coaching',
    description: 'One-to-one guidance shaped around your current level.',
    image: '/images/program-coaching.webp',
    focus: '78% 18%',
    imageAlt: 'Coach encouraging a woman through a dumbbell exercise',
    to: '/personal-training',
  },
  {
    title: 'Cardio',
    description: 'Machines and sessions that build stamina week by week.',
    image: '/images/program-cardio.webp',
    focus: '86% 18%',
    imageAlt: 'Woman training on a cardio machine with a coach beside her',
    to: '/classes',
  },
]

const reasons = [
  {
    icon: UsersIcon,
    title: 'Coaching without intimidation',
    body: 'Friendly trainers help first-timers and regulars train safely.',
  },
  {
    icon: WalletIcon,
    title: 'Clear naira pricing',
    body: 'Compare current plans and benefits before you commit.',
  },
  {
    icon: DumbbellIcon,
    title: 'Train your way',
    body: 'Use the gym floor, join a class or book a personal coach.',
  },
  {
    icon: PhoneAppIcon,
    title: 'Everything online',
    body: 'Manage bookings, attendance and membership from your account.',
  },
]

const ticker = [
  'Strength',
  'Group classes',
  'Boxing',
  'Cardio',
  'Personal training',
  'Conditioning',
  'Mobility',
]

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
      <section className="hp-hero" aria-labelledby="hero-heading">
        <div className="site-wrap hp-hero-grid">
          <div className="hp-hero-copy">
            <p className="site-kicker">
              <SparkleIcon />
              Gym · Classes · Coaching
            </p>
            <h1 id="hero-heading">
              Train hard. <span className="hp-mark">Live strong.</span>
            </h1>
            <p className="hp-hero-lede">
              Flexible memberships, high-energy classes and coaches who help you
              build a routine that actually lasts.
            </p>
            <div className="hp-hero-actions">
              <Link className="site-btn site-btn-lg" to="/plans">
                Start your membership
                <ArrowIcon />
              </Link>
              <Link
                className="site-btn site-btn-outline site-btn-lg"
                to="/branches"
              >
                <PinIcon />
                Find a gym
              </Link>
            </div>
            {data && (
              <dl className="hp-hero-stats" aria-label="Current gym catalogue">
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

          <div className="hp-hero-visual">
            <figure className="hp-hero-figure">
              <img
                src="/images/hero-training-ground.webp"
                alt="Man holding a medicine ball in a deep squat on a large training floor"
                fetchPriority="high"
              />
            </figure>
            <SparkleIcon className="hp-hero-spark" />
            <p className="hp-hero-badge">
              <span aria-hidden="true" />
              Coach-led classes every week
            </p>
            {startingPlan && (
              <Link className="hp-hero-price" to="/plans">
                <span>Memberships from</span>
                <strong>{formatNaira(startingPlan.price_kobo / 100)}</strong>
                <em>
                  See all plans
                  <ArrowIcon />
                </em>
              </Link>
            )}
          </div>
        </div>
      </section>

      <div className="hp-ticker" aria-hidden="true">
        <div className="hp-ticker-track">
          {[...ticker, ...ticker, ...ticker, ...ticker].map((item, index) => (
            <span key={index}>
              {item}
              <SparkleIcon />
            </span>
          ))}
        </div>
      </div>

      <section className="site-section" aria-labelledby="programmes-heading">
        <div className="site-wrap">
          <SectionHeader
            kicker="Programmes"
            title="Find your way to train."
            id="programmes-heading"
            action={<ArrowLink to="/classes">View the timetable</ArrowLink>}
          >
            Four ways to get stronger, fitter and more confident. Mix them to
            suit your week.
          </SectionHeader>
          <div className="hp-programmes">
            {programmes.map((item, index) => (
              <Link
                className="hp-programme"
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
                <span className="hp-programme-index">0{index + 1}</span>
                <span className="hp-programme-body">
                  <strong>{item.title}</strong>
                  <small>{item.description}</small>
                  <em>
                    Explore
                    <ArrowIcon />
                  </em>
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="hp-why" aria-labelledby="why-heading">
        <div className="site-wrap hp-why-grid">
          <figure className="hp-why-figure" data-reveal>
            <img
              src="/images/why-conditioning.webp"
              alt="Woman and man skipping with ropes in front of a wall of kettlebells"
              loading="lazy"
            />
            <figcaption>
              <strong>Train together</strong>
              <span>Classes, coaching and open gym under one membership.</span>
            </figcaption>
          </figure>
          <div>
            <SectionHeader
              kicker="Why SL Gym/FIT"
              title="Built for people who show up."
              id="why-heading"
              tone="dark"
            >
              Whether it is your first week or your fifth year, everything here
              is designed to keep you moving forward.
            </SectionHeader>
            <ul className="hp-reasons">
              {reasons.map(({ icon: Icon, title, body }) => (
                <li key={title} data-reveal>
                  <span className="hp-reason-icon">
                    <Icon />
                  </span>
                  <strong>{title}</strong>
                  <p>{body}</p>
                </li>
              ))}
            </ul>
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
        <section
          className="site-section site-section-tint"
          aria-labelledby="plans-heading"
        >
          <div className="site-wrap">
            <SectionHeader
              kicker="Memberships"
              title="Pick a plan. Start today."
              id="plans-heading"
              align="center"
            >
              Straightforward naira pricing with the benefits listed up front.
            </SectionHeader>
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
              <ArrowLink to="/plans">Compare all memberships</ArrowLink>
            </p>
          </div>
        </section>
      )}

      <section className="hp-community" aria-labelledby="community-heading">
        <div className="site-wrap hp-community-grid">
          <img
            src="/images/community-energy.webp"
            alt="Smiling woman and man flexing their arms together in a gym"
            loading="lazy"
            data-reveal
          />
          <div className="hp-community-panel" data-reveal>
            <SparkleIcon />
            <h2 id="community-heading">Progress feels better together.</h2>
            <p>
              Push each other in class, celebrate the small wins and leave every
              session a little stronger than you arrived.
            </p>
            <Link className="site-btn site-btn-dark" to="/classes">
              Join a class
              <ArrowIcon />
            </Link>
          </div>
        </div>
      </section>

      {data && (
        <section className="site-section" aria-labelledby="classes-heading">
          <div className="site-wrap">
            <SectionHeader
              kicker="Timetable"
              title="Classes coming up."
              id="classes-heading"
              action={
                <ArrowLink to="/classes">Open the full timetable</ArrowLink>
              }
            />
            {data.classes.length > 0 ? (
              <ClassList classes={data.classes.slice(0, 4)} />
            ) : (
              <SiteMessage title="New class times are being prepared.">
                Check the timetable soon for the latest sessions.
              </SiteMessage>
            )}
          </div>
        </section>
      )}

      {data && (
        <section className="hp-locations" aria-labelledby="locations-heading">
          <div className="site-wrap hp-locations-grid">
            <div>
              <SectionHeader
                kicker="Locations"
                title="Find your training ground."
                id="locations-heading"
              >
                Compare locations, facilities and opening details, then choose
                the branch that fits your routine.
              </SectionHeader>
              {data.branches.length > 0 ? (
                <ul className="hp-branch-list">
                  {data.branches.slice(0, 4).map((branch) => (
                    <li key={branch.id} data-reveal>
                      <Link to={`/branches/${branch.id}`}>
                        <span className="hp-branch-pin">
                          <PinIcon />
                        </span>
                        <span>
                          <strong>{branch.name}</strong>
                          <small>{branch.address || branch.city}</small>
                        </span>
                        <ArrowIcon />
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <SiteMessage title="Locations are being updated.">
                  Contact us for the latest branch details.
                </SiteMessage>
              )}
              <Link className="site-btn" to="/branches">
                Explore all locations
                <ArrowIcon />
              </Link>
            </div>
            <figure className="hp-locations-figure" data-reveal>
              <img
                src="/images/location-floor.webp"
                alt="Members lifting on an open gym floor with racks and platforms"
                loading="lazy"
              />
            </figure>
          </div>
        </section>
      )}

      <section className="hp-final" aria-labelledby="final-heading">
        <div className="site-wrap hp-final-grid">
          <div>
            <p className="site-kicker site-kicker-ink">
              <SparkleIcon />
              Your next session starts here
            </p>
            <h2 id="final-heading">Make stronger part of your routine.</h2>
            <p>
              Choose your branch, review the current plans and create your
              member account in minutes.
            </p>
            <div className="hp-hero-actions">
              <Link className="site-btn site-btn-dark site-btn-lg" to="/plans">
                Explore memberships
                <ArrowIcon />
              </Link>
              <Link
                className="site-btn site-btn-outline-ink site-btn-lg"
                to="/register"
              >
                Create an account
              </Link>
            </div>
          </div>
          <figure className="hp-final-figure" data-reveal>
            <img
              src="/images/cta-athlete.webp"
              alt="Confident woman in training gear standing beside gym equipment"
              loading="lazy"
            />
          </figure>
        </div>
      </section>
    </>
  )
}
