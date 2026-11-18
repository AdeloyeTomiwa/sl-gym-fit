import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  Badge,
  Card,
  Grid,
  Heading,
  Input,
  Select,
  Text,
  EmptyState,
} from '../../components/ui'
import {
  BranchCard,
  PageIntro,
  PlanCard,
  PublicDataState,
} from '../../components/public/public-elements'
import { usePublicCatalog } from '../../hooks/use-public-catalog'
import { brand } from '../../config/branding'

const benefits = [
  'Friendly coaching without intimidation',
  'Flexible plans priced in naira',
  'Clean, well-equipped training spaces',
  'Classes that fit real schedules',
]
export function AboutPage() {
  return (
    <>
      <PageIntro
        eyebrow="About SL Gym/FIT"
        title="Fitness built around real life."
        image="/images/nigerian-gym-interior-v2.webp"
        imageAlt="Modern Lagos gym with strength equipment, timber finishes and tropical plants"
      >
        We are a Nigerian fitness community making coaching, gym equipment and
        consistent training easier to access.
      </PageIntro>
      <Grid className="editorial-benefit-grid">
        {benefits.map((item, index) => (
          <Card className="editorial-number-card" key={item}>
            <Text tone="eyebrow">0{index + 1}</Text>
            <Heading level={3} className="mt-4">
              {item}
            </Heading>
          </Card>
        ))}
      </Grid>
      <Card className="public-band editorial-story-band">
        <Heading level={2}>Progress feels better together.</Heading>
        <Text className="mt-3 max-w-2xl">
          Our teams help first-timers and experienced athletes build routines
          they can sustain. You bring the goal; we help shape the next step.
        </Text>
        <Link
          className="ds-link-button mt-6 bg-white text-violet-950"
          to="/plans"
        >
          Find your plan
        </Link>
      </Card>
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
        image="/images/nigerian-gym-reception-v2.webp"
        imageAlt="Black Nigerian gym team member welcoming a member at reception"
      >
        Search active branches, compare facilities and see what is happening
        nearby.
      </PageIntro>
      <div className="public-filter-panel grid gap-4 md:grid-cols-2">
        <Input
          label="Search branches"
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
          <Grid>
            {branches.map((item) => (
              <BranchCard key={item.id} branch={item} />
            ))}
          </Grid>
        ) : (
          <EmptyState
            title="No branches found"
            message="Change the city or search term and try again."
          />
        ))}
    </>
  )
}

export function BranchDetailPage() {
  const { id } = useParams()
  const { data, loading, error, reload } = usePublicCatalog()
  const branch = data?.branches.find((item) => item.id === Number(id))
  if (loading || error)
    return <PublicDataState loading={loading} error={error} onRetry={reload} />
  if (!branch)
    return (
      <PageIntro
        eyebrow="Branch unavailable"
        title="We could not find that location."
      >
        <Link to="/branches">Return to all branches</Link>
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
  return (
    <>
      <PageIntro
        eyebrow={branch.city}
        title={branch.name}
        image="/images/nigerian-gym-reception-v2.webp"
        imageAlt="Black Nigerian gym team member welcoming a member at a modern reception"
      >
        {branch.address ||
          'Visit us for a tour and a conversation about your goals.'}
      </PageIntro>
      <Grid>
        <Card>
          <Heading level={3}>Opening hours</Heading>
          {Object.entries(branch.opening_hours).length ? (
            Object.entries(branch.opening_hours).map(([day, hours]) => (
              <p className="mt-2 flex justify-between" key={day}>
                <span>{day}</span>
                <strong>{hours}</strong>
              </p>
            ))
          ) : (
            <Text tone="muted">Contact the branch for today’s hours.</Text>
          )}
        </Card>
        <Card>
          <Heading level={3}>Facilities</Heading>
          <div className="mt-4 flex flex-wrap gap-2">
            {branch.facilities.length ? (
              branch.facilities.map((item) => <Badge key={item}>{item}</Badge>)
            ) : (
              <Text tone="muted">Facilities will be confirmed shortly.</Text>
            )}
          </div>
          {branch.phone && (
            <a
              className="public-text-link mt-5 block"
              href={`tel:${branch.phone}`}
            >
              Call {branch.phone}
            </a>
          )}
        </Card>
      </Grid>
      <section>
        <Heading level={2}>Plans at this branch</Heading>
        <Grid className="mt-6">
          {plans.map((item, i) => (
            <PlanCard key={item.id} plan={item} featured={i === 1} />
          ))}
        </Grid>
      </section>
      <section>
        <Heading level={2}>Upcoming classes</Heading>
        <Grid className="mt-6">
          {classes.slice(0, 6).map((item) => (
            <Card className="editorial-class-card" key={item.id}>
              <Heading level={3}>{item.title}</Heading>
              <Text>{new Date(item.start_time).toLocaleString()}</Text>
              <Text tone="muted">with {item.trainer_name}</Text>
            </Card>
          ))}
        </Grid>
      </section>
      <section>
        <Heading level={2}>Meet the team</Heading>
        <Grid className="mt-6">
          {trainers.map((item) => (
            <Card className="editorial-trainer-card" key={item.id}>
              <Heading level={3}>{item.name}</Heading>
              <Text>{item.specialties.join(' · ')}</Text>
            </Card>
          ))}
        </Grid>
      </section>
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
        image="/images/nigerian-cardio-v2.webp"
        imageAlt="Black Nigerian members training on treadmills in a Lagos gym"
      >
        Transparent naira pricing and practical benefits. Payment amount is
        always calculated by the server.
      </PageIntro>
      <PublicDataState
        loading={state.loading}
        error={state.error}
        onRetry={state.reload}
      />
      {state.data && state.data.plans.length > 0 && (
        <Grid>
          {state.data.plans.map((item, index) => (
            <PlanCard key={item.id} plan={item} featured={index === 1} />
          ))}
        </Grid>
      )}
      {state.data && state.data.plans.length === 0 && (
        <EmptyState
          title="No memberships available"
          message="Membership options will appear here when they are published."
        />
      )}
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
        image="/images/nigerian-group-fitness-v2.webp"
        imageAlt="Black Nigerian members taking part in a group fitness class"
      >
        Browse the live class timetable. Sign in to book when you find your
        session.
      </PageIntro>
      <PublicDataState
        loading={state.loading}
        error={state.error}
        onRetry={state.reload}
      />
      {state.data && state.data.classes.length > 0 ? (
        <Grid>
          {state.data.classes.map((item) => (
            <Card className="editorial-class-card" key={item.id}>
              <Text tone="eyebrow">{item.branch_name}</Text>
              <Heading level={3} className="mt-3">
                {item.title}
              </Heading>
              <Text className="mt-3">
                {new Date(item.start_time).toLocaleString()}
              </Text>
              <Text tone="muted">
                Coach {item.trainer_name} · {item.capacity} spaces
              </Text>
              <Link className="public-text-link mt-5 block" to="/login">
                Sign in to book →
              </Link>
            </Card>
          ))}
        </Grid>
      ) : (
        state.data && (
          <EmptyState
            title="No classes scheduled"
            message="New group sessions will appear here when the timetable is published."
          />
        )
      )}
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
        image="/images/nigerian-trainer-portrait-v2.webp"
        imageAlt="Black Nigerian fitness coach resting after a training session"
      >
        Find trainers by specialty and home branch, then talk with us about
        personal training.
      </PageIntro>
      <PublicDataState
        loading={state.loading}
        error={state.error}
        onRetry={state.reload}
      />
      {state.data && state.data.trainers.length > 0 ? (
        <Grid>
          {state.data.trainers.map((item) => (
            <Card className="editorial-trainer-card" key={item.id}>
              <div className="public-avatar" aria-hidden="true">
                {item.name
                  .split(' ')
                  .map((word) => word[0])
                  .slice(0, 2)
                  .join('')}
              </div>
              <Heading level={3} className="mt-4">
                {item.name}
              </Heading>
              <Text tone="muted">
                {item.branch_name || 'Available across branches'}
              </Text>
              <Text className="mt-3">
                {item.bio ||
                  'Supportive coaching built around safe, steady progress.'}
              </Text>
              <div className="mt-4 flex flex-wrap gap-2">
                {item.specialties.map((tag) => (
                  <Badge key={tag}>{tag}</Badge>
                ))}
              </div>
              {(item.availability?.length ?? 0) > 0 && (
                <Text className="mt-4 text-sm" tone="muted">
                  Published availability: {item.availability?.length} weekly
                  slots
                </Text>
              )}
            </Card>
          ))}
        </Grid>
      ) : (
        state.data && (
          <EmptyState
            title="No trainer profiles available"
            message="Published trainer profiles will appear here."
          />
        )
      )}
    </>
  )
}

export function PersonalTrainingPage() {
  return (
    <>
      <PageIntro
        eyebrow="Personal training"
        title="A plan built around your goal."
        image="/images/nigerian-personal-training-v2.webp"
        imageAlt="Black Nigerian trainer supporting a member during a dumbbell workout"
      >
        One-to-one coaching for strength, confidence, performance and
        sustainable habits.
      </PageIntro>
      <Grid className="editorial-steps-grid">
        {[
          'Goal assessment',
          'Personal programme',
          'Technique coaching',
          'Progress reviews',
        ].map((item, i) => (
          <Card className="editorial-number-card" key={item}>
            <Text tone="eyebrow">Step {i + 1}</Text>
            <Heading level={3} className="mt-3">
              {item}
            </Heading>
          </Card>
        ))}
      </Grid>
      <Card className="public-band editorial-story-band">
        <Heading level={2}>Start with a conversation.</Heading>
        <Text className="mt-3">
          Tell us your goal and preferred branch. We will connect you with the
          right coach.
        </Text>
        <Link
          className="ds-link-button mt-6 bg-white text-violet-950"
          to="/personal-training/book"
        >
          Book personal training
        </Link>
      </Card>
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
        image="/images/nigerian-strength-v2.webp"
        imageAlt="Black Nigerian woman strength training with dumbbells in a modern gym"
      >
        Clear information for choosing a branch and membership.
      </PageIntro>
      <div className="editorial-faq-list space-y-3">
        {questions.map(([q, a]) => (
          <details className="public-faq" key={q}>
            <summary>{q}</summary>
            <Text>{a}</Text>
          </details>
        ))}
      </div>
    </>
  )
}

export function ContactPage() {
  return (
    <>
      <PageIntro
        eyebrow="Contact"
        title="Let’s find your next step."
        image="/images/nigerian-gym-reception-v2.webp"
        imageAlt="Black Nigerian gym team member welcoming a member at reception"
      >
        Choose a branch, ask about plans or arrange a tour.
      </PageIntro>
      <Grid className="editorial-contact-grid">
        <Card className="editorial-contact-card">
          <Heading level={3}>Email us</Heading>
          <a
            className="public-text-link mt-3 block"
            href={`mailto:${brand.contactEmail}`}
          >
            {brand.contactEmail}
          </a>
          <Text tone="muted" className="mt-2">
            We aim to reply within one business day.
          </Text>
        </Card>
        <Card className="editorial-contact-card">
          <Heading level={3}>Call us</Heading>
          <a
            className="public-text-link mt-3 block"
            href={`tel:${brand.contactPhoneHref}`}
          >
            {brand.contactPhoneDisplay}
          </a>
          <Text tone="muted" className="mt-2">
            Speak with the membership team during branch opening hours.
          </Text>
        </Card>
        <Card className="editorial-contact-card">
          <Heading level={3}>Visit a gym</Heading>
          <Text className="mt-3">
            See facilities, meet the team and discuss the plan that fits you.
          </Text>
          <Link className="public-text-link mt-4 block" to="/branches">
            Find a branch →
          </Link>
        </Card>
      </Grid>
    </>
  )
}
