import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Input, Select } from '../../components/ui'
import {
  ArrowLink,
  BranchCard,
  ClassList,
  CtaBand,
  PageIntro,
  PlanCard,
  PublicDataState,
  SectionHeader,
  SiteMessage,
  TrainerCard,
} from '../../components/public/public-elements'
import {
  ArrowIcon,
  ClockIcon,
  MailIcon,
  PhoneIcon,
  PinIcon,
  SparkleIcon,
} from '../../components/public/site-icons'
import { usePublicCatalog } from '../../hooks/use-public-catalog'
import { brand } from '../../config/branding'

const values = [
  {
    title: 'Friendly coaching',
    body: 'Trainers who explain, encourage and never make you feel out of place.',
  },
  {
    title: 'Fair naira pricing',
    body: 'Plans with clear benefits so you know exactly what you are paying for.',
  },
  {
    title: 'Well-kept spaces',
    body: 'Clean, well-equipped training floors that are ready when you arrive.',
  },
  {
    title: 'Real schedules',
    body: 'Classes and access options that fit around work, school and family.',
  },
]

export function AboutPage() {
  return (
    <>
      <PageIntro
        eyebrow="About SL Gym/FIT"
        title="Fitness built around real life."
        image="/images/about-coach.webp"
        imageAlt="Coach reaching out a hand to help a woman up from a training mat"
      >
        We are a Nigerian fitness community making coaching, quality equipment
        and consistent training easier to access.
      </PageIntro>

      <section className="site-section">
        <div className="site-wrap pg-story">
          <p className="pg-story-quote" data-reveal>
            You bring the goal. <span>We help shape the next step.</span>
          </p>
          <div data-reveal>
            <p>
              SL Gym/FIT started with a simple idea: training should feel
              welcoming, organised and worth showing up for. Our teams support
              first-timers and experienced athletes alike, helping each member
              build a routine they can sustain.
            </p>
            <p>
              From the gym floor to group classes and one-to-one coaching,
              everything is set up so you can focus on the work and enjoy the
              progress.
            </p>
          </div>
        </div>
      </section>

      <section
        className="site-section site-section-tint"
        aria-labelledby="values-heading"
      >
        <div className="site-wrap">
          <SectionHeader
            kicker="What we stand for"
            title="Four promises to every member."
            id="values-heading"
            align="center"
          />
          <ol className="pg-values">
            {values.map((item, index) => (
              <li key={item.title} data-reveal>
                <span>0{index + 1}</span>
                <h3>{item.title}</h3>
                <p>{item.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <div className="site-wrap site-section">
        <CtaBand
          title="Find the plan that fits you."
          to="/plans"
          action="See memberships"
        >
          Compare current memberships and start training at the branch closest
          to you.
        </CtaBand>
      </div>
    </>
  )
}

export function BranchDirectoryPage() {
  const { data, loading, error, reload } = usePublicCatalog()
  const [query, setQuery] = useState('')
  const [city, setCity] = useState('')
  const cities = [...new Set(data?.branches.map((item) => item.city) ?? [])]
  const branches = useMemo(
    () =>
      data?.branches.filter(
        (item) =>
          (!city || item.city === city) &&
          `${item.name} ${item.city} ${item.address ?? ''}`
            .toLowerCase()
            .includes(query.toLowerCase()),
      ) ?? [],
    [data, city, query],
  )
  return (
    <>
      <PageIntro
        eyebrow="Find your gym"
        title="A stronger routine, close to home."
        image="/images/branches-airbike.webp"
        imageAlt="Two people training on air bikes in a dim conditioning gym"
      >
        Search our locations, compare facilities and see what is happening
        nearby.
      </PageIntro>
      <section className="site-section">
        <div className="site-wrap">
          <div className="pg-filter">
            <Input
              label="Search locations"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              hint="Search by branch name, city or area."
            />
            <Select
              label="City"
              value={city}
              onChange={(e) => setCity(e.target.value)}
            >
              <option value="">All cities</option>
              {cities.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </Select>
          </div>
          <PublicDataState loading={loading} error={error} onRetry={reload} />
          {!loading &&
            !error &&
            (branches.length > 0 ? (
              <div className="site-card-grid">
                {branches.map((item) => (
                  <BranchCard key={item.id} branch={item} />
                ))}
              </div>
            ) : (
              <SiteMessage title="No locations found">
                Change the city or search term and try again.
              </SiteMessage>
            ))}
        </div>
      </section>
    </>
  )
}

export function BranchDetailPage() {
  const { id } = useParams()
  const { data, loading, error, reload } = usePublicCatalog()
  const branch = data?.branches.find((item) => item.id === Number(id))
  if (loading || error)
    return (
      <div className="site-wrap site-section">
        <PublicDataState loading={loading} error={error} onRetry={reload} />
      </div>
    )
  if (!branch)
    return (
      <PageIntro
        eyebrow="Location unavailable"
        title="We could not find that location."
      >
        <ArrowLink to="/branches">Return to all locations</ArrowLink>
      </PageIntro>
    )
  const classes =
    data?.classes.filter((item) => item.branch_id === branch.id) ?? []
  const trainers =
    data?.trainers.filter((item) => item.branch_id === branch.id) ?? []
  const plans =
    data?.plans.filter(
      (item) =>
        item.branch_scope === 'all' || item.branch_ids.includes(branch.id),
    ) ?? []
  const hours = Object.entries(branch.opening_hours)
  return (
    <>
      <PageIntro
        eyebrow={branch.city}
        title={branch.name}
        image="/images/branch-rack.webp"
        imageAlt="Athlete seen from behind, training at a cable machine"
      >
        {branch.address ||
          'Visit us for a tour and a conversation about your goals.'}
      </PageIntro>

      <section className="site-section">
        <div className="site-wrap pg-info-grid">
          <article className="pg-info-card" data-reveal>
            <span className="pg-info-icon">
              <ClockIcon />
            </span>
            <h2>Opening hours</h2>
            {hours.length ? (
              <dl className="pg-hours">
                {hours.map(([day, value]) => (
                  <div key={day}>
                    <dt>{day}</dt>
                    <dd>{value}</dd>
                  </div>
                ))}
              </dl>
            ) : (
              <p>Contact the branch for today’s hours.</p>
            )}
          </article>
          <article className="pg-info-card" data-reveal>
            <span className="pg-info-icon">
              <PinIcon />
            </span>
            <h2>Facilities</h2>
            {branch.facilities.length ? (
              <ul className="site-tag-list">
                {branch.facilities.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            ) : (
              <p>Facilities will be confirmed shortly.</p>
            )}
            {branch.phone && (
              <a className="site-btn site-btn-sm" href={`tel:${branch.phone}`}>
                <PhoneIcon />
                Call {branch.phone}
              </a>
            )}
          </article>
        </div>
      </section>

      {plans.length > 0 && (
        <section
          className="site-section site-section-tint"
          aria-labelledby="branch-plans"
        >
          <div className="site-wrap">
            <SectionHeader
              kicker="Memberships"
              title="Plans at this location."
              id="branch-plans"
            />
            <div className="site-plan-grid">
              {plans.map((item, i) => (
                <PlanCard
                  key={item.id}
                  plan={item}
                  featured={plans.length > 2 && i === 1}
                />
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="site-section" aria-labelledby="branch-classes">
        <div className="site-wrap">
          <SectionHeader
            kicker="Timetable"
            title="Upcoming classes."
            id="branch-classes"
          />
          {classes.length > 0 ? (
            <ClassList classes={classes.slice(0, 6)} />
          ) : (
            <SiteMessage title="No classes published yet">
              New sessions for this location will appear here.
            </SiteMessage>
          )}
        </div>
      </section>

      {trainers.length > 0 && (
        <section className="site-section" aria-labelledby="branch-team">
          <div className="site-wrap">
            <SectionHeader
              kicker="Coaching team"
              title="Meet the team."
              id="branch-team"
            />
            <div className="site-card-grid">
              {trainers.map((item) => (
                <TrainerCard key={item.id} trainer={item} />
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  )
}

export function PlansPage() {
  const state = usePublicCatalog()
  return (
    <>
      <PageIntro
        eyebrow="Memberships"
        title="Choose the pace that works for you."
        image="/images/plans-treadmill.webp"
        imageAlt="Man running on a treadmill in a gym with punch bags behind him"
      >
        Transparent naira pricing and practical benefits. Your payment amount is
        always calculated securely by our server.
      </PageIntro>
      <section className="site-section">
        <div className="site-wrap">
          <PublicDataState
            loading={state.loading}
            error={state.error}
            onRetry={state.reload}
          />
          {state.data && state.data.plans.length > 0 && (
            <div className="site-plan-grid">
              {state.data.plans.map((item, index) => (
                <PlanCard
                  key={item.id}
                  plan={item}
                  featured={state.data!.plans.length > 2 && index === 1}
                />
              ))}
            </div>
          )}
          {state.data && state.data.plans.length === 0 && (
            <SiteMessage title="No memberships available">
              Membership options will appear here when they are published.
            </SiteMessage>
          )}
        </div>
      </section>
      <div className="site-wrap site-section site-section-flush">
        <CtaBand
          title="Questions before you join?"
          to="/faq"
          action="Read the FAQ"
        >
          Find out about freezing, guest passes, branch access and payments.
        </CtaBand>
      </div>
    </>
  )
}

export function ClassesPage() {
  const state = usePublicCatalog()
  return (
    <>
      <PageIntro
        eyebrow="Group fitness"
        title="Move with energy. Leave stronger."
        image="/images/classes-squat.webp"
        imageAlt="Group of women doing squats together in a bright brick-walled studio"
      >
        Browse the live class timetable, then sign in to book your spot.
      </PageIntro>
      <section className="site-section">
        <div className="site-wrap">
          <PublicDataState
            loading={state.loading}
            error={state.error}
            onRetry={state.reload}
          />
          {state.data &&
            (state.data.classes.length > 0 ? (
              <ClassList classes={state.data.classes} />
            ) : (
              <SiteMessage title="No classes scheduled">
                New group sessions will appear here when the timetable is
                published.
              </SiteMessage>
            ))}
        </div>
      </section>
    </>
  )
}

export function TrainersPage() {
  const state = usePublicCatalog()
  return (
    <>
      <PageIntro
        eyebrow="Expert support"
        title="Coaches who meet you where you are."
        image="/images/trainers-coach.webp"
        imageAlt="Trainer seated on a bench in a busy, modern gym"
      >
        Find trainers by specialty and home branch, then talk to us about
        personal training.
      </PageIntro>
      <section className="site-section">
        <div className="site-wrap">
          <PublicDataState
            loading={state.loading}
            error={state.error}
            onRetry={state.reload}
          />
          {state.data &&
            (state.data.trainers.length > 0 ? (
              <div className="site-card-grid">
                {state.data.trainers.map((item) => (
                  <TrainerCard key={item.id} trainer={item} />
                ))}
              </div>
            ) : (
              <SiteMessage title="No trainer profiles yet">
                Published trainer profiles will appear here.
              </SiteMessage>
            ))}
        </div>
      </section>
      <div className="site-wrap site-section site-section-flush">
        <CtaBand
          title="Want one-to-one coaching?"
          to="/personal-training"
          action="Personal training"
        >
          Get a programme built around your goal, with a coach checking every
          rep.
        </CtaBand>
      </div>
    </>
  )
}

const steps = [
  ['Goal assessment', 'We talk through your goals, history and schedule.'],
  ['Personal programme', 'Your coach builds a plan around your level.'],
  ['Technique coaching', 'Every session focuses on safe, confident movement.'],
  ['Progress reviews', 'Regular check-ins keep your plan moving forward.'],
]

export function PersonalTrainingPage() {
  return (
    <>
      <PageIntro
        eyebrow="Personal training"
        title="A plan built around your goal."
        image="/images/pt-session.webp"
        imageAlt="Trainer coaching a woman through a seated exercise in a gym"
      >
        One-to-one coaching for strength, confidence, performance and
        sustainable habits.
      </PageIntro>
      <section className="site-section" aria-labelledby="pt-steps">
        <div className="site-wrap">
          <SectionHeader
            kicker="How it works"
            title="Four steps to stronger."
            id="pt-steps"
          />
          <ol className="pg-steps">
            {steps.map(([title, body], i) => (
              <li key={title} data-reveal>
                <span>{i + 1}</span>
                <h3>{title}</h3>
                <p>{body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>
      <div className="site-wrap site-section site-section-flush">
        <CtaBand
          title="Start with a conversation."
          to="/personal-training/book"
          action="Book personal training"
        >
          Tell us your goal and preferred branch and we will connect you with
          the right coach.
        </CtaBand>
      </div>
    </>
  )
}

const questions = [
  [
    'Can I visit before joining?',
    'Yes. Contact your preferred branch to arrange a tour.',
  ],
  [
    'Can I use more than one branch?',
    'It depends on the access scope of your selected plan.',
  ],
  [
    'Are group classes included?',
    'Plans clearly show class access and weekly booking limits.',
  ],
  [
    'Can I freeze my membership?',
    'Eligible plans can submit dated freeze requests from the member portal for branch review.',
  ],
  [
    'How are online payments confirmed?',
    'The server verifies the amount, currency and payment reference before activating a membership.',
  ],
]

export function FaqPage() {
  return (
    <>
      <PageIntro
        eyebrow="Questions, answered"
        title="Everything you need before your first visit."
        image="/images/faq-stretch.webp"
        imageAlt="Woman resting against a gym ball on a studio floor"
      >
        Clear information for choosing a branch and membership.
      </PageIntro>
      <section className="site-section">
        <div className="site-wrap pg-faq-grid">
          <div className="pg-faq-list">
            {questions.map(([q, a]) => (
              <details className="pg-faq" key={q}>
                <summary>
                  {q}
                  <span aria-hidden="true" />
                </summary>
                <p>{a}</p>
              </details>
            ))}
          </div>
          <aside className="pg-faq-aside" data-reveal>
            <SparkleIcon />
            <h2>Still have a question?</h2>
            <p>Our membership team is happy to help.</p>
            <Link className="site-btn" to="/contact">
              Contact us
              <ArrowIcon />
            </Link>
          </aside>
        </div>
      </section>
    </>
  )
}

export function ContactPage() {
  return (
    <>
      <PageIntro
        eyebrow="Contact"
        title="Let’s find your next step."
        image="/images/contact-member.webp"
        imageAlt="Man in training clothes standing on a bright gym floor"
      >
        Choose a branch, ask about plans or arrange a tour.
      </PageIntro>
      <section className="site-section">
        <div className="site-wrap pg-contact-grid">
          <article className="pg-contact-card" data-reveal>
            <span className="pg-info-icon">
              <MailIcon />
            </span>
            <h2>Email us</h2>
            <a href={`mailto:${brand.contactEmail}`}>{brand.contactEmail}</a>
            <p>We aim to reply within one business day.</p>
          </article>
          <article className="pg-contact-card" data-reveal>
            <span className="pg-info-icon">
              <PhoneIcon />
            </span>
            <h2>Call us</h2>
            <a href={`tel:${brand.contactPhoneHref}`}>
              {brand.contactPhoneDisplay}
            </a>
            <p>Speak with the membership team during opening hours.</p>
          </article>
          <article className="pg-contact-card" data-reveal>
            <span className="pg-info-icon">
              <PinIcon />
            </span>
            <h2>Visit a gym</h2>
            <Link to="/branches">Find a location</Link>
            <p>See the facilities, meet the team and discuss your plan.</p>
          </article>
        </div>
      </section>
    </>
  )
}
