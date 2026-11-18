import { Link } from 'react-router-dom'
import { Card, Grid, Heading, Text } from '../../components/ui'
import {
  BranchCard,
  PlanCard,
  PublicDataState,
} from '../../components/public/public-elements'
import { usePublicCatalog } from '../../hooks/use-public-catalog'
import { formatNaira } from '../../utils/currency'

const trainingPaths = [
  {
    title: 'Strength training',
    description: 'Build confidence with free weights and structured sessions.',
    image: '/images/nigerian-strength-v2.webp',
    imageAlt:
      'Black Nigerian woman strength training with dumbbells in a Lagos gym',
    to: '/classes',
  },
  {
    title: 'Group fitness',
    description: 'Train with others in energetic coach-led classes.',
    image: '/images/nigerian-group-fitness-v2.webp',
    imageAlt:
      'Black Nigerian members taking part in a coach-led group fitness class',
    to: '/classes',
  },
  {
    title: 'Personal coaching',
    description: 'Get focused guidance shaped around your current level.',
    image: '/images/nigerian-personal-training-v2.webp',
    imageAlt:
      'Black Nigerian trainer coaching a member through a dumbbell exercise',
    to: '/personal-training',
  },
  {
    title: 'Cardio training',
    description:
      'Build stamina with equipment and sessions that keep you moving.',
    image: '/images/nigerian-cardio-v2.webp',
    imageAlt:
      'Black Nigerian members completing a treadmill workout in a bright gym',
    to: '/classes',
  },
]

export function LandingPage() {
  const state = usePublicCatalog()
  const featuredClasses = state.data?.classes.slice(0, 3) ?? []
  const startingPlan = state.data?.plans[0]

  return (
    <>
      <section className="home-hero">
        <div className="home-hero-copy">
          <Text tone="eyebrow">Train with purpose</Text>
          <Heading level={1}>
            Stronger starts <span>with showing up.</span>
          </Heading>
          <Text className="home-hero-intro">
            Practical memberships, energising classes and coaches who help you
            build a routine that lasts.
          </Text>
          <div className="home-hero-actions">
            <Link className="home-primary-action" to="/plans">
              Start your membership <span aria-hidden="true">→</span>
            </Link>
            <Link className="home-secondary-action" to="/branches">
              Find your gym
            </Link>
          </div>
          <dl className="home-hero-points">
            <div>
              <dt>Flexible</dt>
              <dd>Plans for different routines</dd>
            </div>
            <div>
              <dt>Supported</dt>
              <dd>Classes and personal coaching</dd>
            </div>
          </dl>
        </div>
        <figure className="home-hero-visual">
          <img
            className="home-hero-athlete"
            src="/images/nigerian-strength-v2.webp"
            alt="Black Nigerian woman strength training with dumbbells in a modern Lagos gym"
            fetchPriority="high"
          />
          {startingPlan && (
            <figcaption className="home-plan-preview">
              <span>Memberships from</span>
              <strong>{formatNaira(startingPlan.price_kobo / 100)}</strong>
              <Link to="/plans">See current plans</Link>
            </figcaption>
          )}
        </figure>
      </section>

      <section className="home-approach" aria-labelledby="approach-heading">
        <div className="home-approach-heading">
          <Text tone="eyebrow">The SL Gym/FIT approach</Text>
          <Heading level={2} id="approach-heading">
            Everything you need to keep moving.
          </Heading>
        </div>
        <ol className="home-approach-list">
          {[
            [
              '01',
              'Train your way',
              'Use the gym floor, join a class or work with a coach.',
            ],
            [
              '02',
              'Build consistency',
              'Choose a branch and routine that work with your week.',
            ],
            [
              '03',
              'Know your plan',
              'Review current benefits and naira pricing before you join.',
            ],
            [
              '04',
              'Stay connected',
              'Manage bookings and membership details from your account.',
            ],
          ].map(([number, title, body]) => (
            <li key={number}>
              <span>{number}</span>
              <Heading level={3}>{title}</Heading>
              <Text>{body}</Text>
            </li>
          ))}
        </ol>
      </section>

      <section className="home-paths" aria-labelledby="paths-heading">
        <header className="home-section-header">
          <div>
            <Text tone="eyebrow">Choose your path</Text>
            <Heading level={2} id="paths-heading">
              Find the training style that fits you.
            </Heading>
          </div>
          <Link className="public-text-link" to="/classes">
            View all classes <span aria-hidden="true">→</span>
          </Link>
        </header>
        <div className="home-path-grid">
          {trainingPaths.map((path) => (
            <Link className="home-path-card" to={path.to} key={path.title}>
              <img src={path.image} alt={path.imageAlt} loading="lazy" />
              <span>
                <strong>{path.title}</strong>
                <small>{path.description}</small>
              </span>
            </Link>
          ))}
        </div>
      </section>

      <PublicDataState
        loading={state.loading}
        error={state.error}
        onRetry={state.reload}
      />

      {state.data && (
        <>
          <section
            className="home-live-stats"
            aria-label="Current gym catalogue"
          >
            <div>
              <span>{state.data.branches.length}</span>
              <p>Active locations</p>
            </div>
            <div>
              <span>{state.data.plans.length}</span>
              <p>Membership options</p>
            </div>
            <div>
              <span>{state.data.classes.length}</span>
              <p>Scheduled classes</p>
            </div>
            <div>
              <span>{state.data.trainers.length}</span>
              <p>Trainer profiles</p>
            </div>
          </section>

          <section className="public-section" aria-labelledby="plans-heading">
            <header className="home-section-header">
              <div>
                <Text tone="eyebrow">Memberships</Text>
                <Heading level={2} id="plans-heading">
                  Pick a plan. Build your routine.
                </Heading>
              </div>
              <Link className="public-text-link" to="/plans">
                Compare all plans <span aria-hidden="true">→</span>
              </Link>
            </header>
            <Grid>
              {state.data.plans.slice(0, 3).map((plan, index) => (
                <PlanCard key={plan.id} plan={plan} featured={index === 1} />
              ))}
            </Grid>
          </section>

          <section className="home-location-feature">
            <img
              src="/images/nigerian-gym-interior-v2.webp"
              alt="Modern Lagos gym interior with strength equipment, warm timber and tropical plants"
              loading="lazy"
            />
            <div>
              <Text tone="eyebrow">Train close to home</Text>
              <Heading level={2}>Find your training ground.</Heading>
              <Text>
                Compare current locations, facilities and contact details before
                choosing the branch that suits your routine.
              </Text>
              <Link className="home-primary-action" to="/branches">
                Explore all locations <span aria-hidden="true">→</span>
              </Link>
            </div>
          </section>

          <section
            className="public-section"
            aria-labelledby="branches-heading"
          >
            <header className="home-section-header">
              <div>
                <Text tone="eyebrow">Our locations</Text>
                <Heading level={2} id="branches-heading">
                  A branch for your week.
                </Heading>
              </div>
            </header>
            <Grid>
              {state.data.branches.slice(0, 3).map((branch) => (
                <BranchCard key={branch.id} branch={branch} />
              ))}
            </Grid>
          </section>

          <section className="public-section" aria-labelledby="classes-heading">
            <header className="home-section-header">
              <div>
                <Text tone="eyebrow">Move together</Text>
                <Heading level={2} id="classes-heading">
                  Current classes at a glance.
                </Heading>
              </div>
              <Link className="public-text-link" to="/classes">
                Open the timetable <span aria-hidden="true">→</span>
              </Link>
            </header>
            {featuredClasses.length > 0 ? (
              <Grid>
                {featuredClasses.map((item) => (
                  <Card className="public-class-card" key={item.id}>
                    <Text tone="eyebrow">{item.branch_name}</Text>
                    <Heading level={3} className="mt-3">
                      {item.title}
                    </Heading>
                    <Text tone="muted" className="mt-3">
                      Led by {item.trainer_name} · {item.capacity} places
                    </Text>
                  </Card>
                ))}
              </Grid>
            ) : (
              <Card>
                <Heading level={3}>New class times are being prepared.</Heading>
                <Text tone="muted" className="mt-3">
                  Check the timetable for the latest available sessions.
                </Text>
              </Card>
            )}
          </section>
        </>
      )}

      <section className="home-final-cta">
        <img
          src="/images/nigerian-trainer-portrait-v2.webp"
          alt="Black Nigerian fitness coach resting after a focused workout"
          loading="lazy"
        />
        <div>
          <Text tone="eyebrow">Your next session starts here</Text>
          <Heading level={2}>Make stronger part of your routine.</Heading>
          <Text>
            Choose your branch, review the current plans and create your member
            account when you are ready.
          </Text>
          <Link className="home-yellow-action" to="/plans">
            Explore memberships <span aria-hidden="true">→</span>
          </Link>
        </div>
      </section>
    </>
  )
}
