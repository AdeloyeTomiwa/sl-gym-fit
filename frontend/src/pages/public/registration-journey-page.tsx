import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import {
  Alert,
  Button,
  Card,
  Checkbox,
  Heading,
  Input,
  LoadingState,
  Textarea,
  Text,
} from '../../components/ui'
import { useAuth } from '../../features/auth/auth-context'
import { usePublicCatalog } from '../../hooks/use-public-catalog'
import { ApiError, fetchJson } from '../../lib/http-client'
import { formatNaira } from '../../utils/currency'

type Step = 'branch' | 'plan' | 'account' | 'profile' | 'review'
type Payment = { paystack_reference: string; authorization_url: string }

export function RegistrationJourneyPage() {
  const catalog = usePublicCatalog()
  const { user, login, logout } = useAuth()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [branchId, setBranchId] = useState(Number(params.get('branch')) || 0)
  const [planId, setPlanId] = useState(Number(params.get('plan')) || 0)
  const [step, setStep] = useState<Step>(
    branchId && planId ? 'account' : 'branch',
  )
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [billingEmail, setBillingEmail] = useState('')
  const branch = catalog.data?.branches.find((item) => item.id === branchId)
  const plan = catalog.data?.plans.find((item) => item.id === planId)
  const eligiblePlans =
    catalog.data?.plans.filter(
      (item) =>
        item.branch_scope === 'all' || item.branch_ids.includes(branchId),
    ) ?? []

  useEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect -- Populate the editable receipt email when session restoration finishes.
    if (user?.email && !billingEmail) setBillingEmail(user.email)
  }, [user, billingEmail])

  function next(nextStep: Step) {
    setError('')
    setStep(nextStep)
  }

  async function createAccount(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    setError('')
    const data = new FormData(event.currentTarget)
    const email = String(data.get('email'))
    const password = String(data.get('password'))
    try {
      await fetchJson('/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          full_name: data.get('full_name'),
          email,
          password,
          terms_accepted: data.get('terms_accepted') === 'on',
        }),
      })
      await login(email, password)
      setBillingEmail(email)
      next('profile')
    } catch (caught) {
      setError(
        caught instanceof ApiError
          ? caught.message
          : 'Could not create your account.',
      )
    } finally {
      setBusy(false)
    }
  }

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    setError('')
    const data = new FormData(event.currentTarget)
    try {
      await fetchJson('/members/me/profile', {
        method: 'PUT',
        body: JSON.stringify({
          phone: data.get('phone'),
          date_of_birth: data.get('date_of_birth'),
          emergency_contact_name: data.get('emergency_contact_name'),
          emergency_contact_phone: data.get('emergency_contact_phone'),
          fitness_goals: data.get('fitness_goals'),
          preferred_branch_id: branchId,
        }),
      })
      next('review')
    } catch (caught) {
      setError(
        caught instanceof ApiError
          ? caught.message
          : 'Could not save your member information.',
      )
    } finally {
      setBusy(false)
    }
  }

  async function pay() {
    if (!plan || !branch) return
    setBusy(true)
    setError('')
    try {
      const payment = await fetchJson<Payment>('/payments', {
        method: 'POST',
        body: JSON.stringify({
          plan_id: plan.id,
          branch_id: branch.id,
          billing_email: billingEmail,
        }),
      })
      if (!payment.authorization_url)
        throw new Error(
          `Payment ${payment.paystack_reference} has no checkout URL.`,
        )
      window.location.assign(payment.authorization_url)
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : 'Payment could not be started.',
      )
    } finally {
      setBusy(false)
    }
  }

  if (catalog.loading)
    return (
      <LoadingState
        title="Preparing registration"
        message="Loading branches and memberships…"
      />
    )
  if (!catalog.data)
    return (
      <Alert title="Registration unavailable" variant="error">
        {catalog.error || 'The membership catalogue is unavailable.'}
      </Alert>
    )

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <Text tone="eyebrow">Join SL Gym/FIT · {step}</Text>
        <Heading level={1} className="mt-2">
          Complete your membership
        </Heading>
        <Text className="mt-2" tone="muted">
          Choose a location and plan, create your member record, then review
          before payment.
        </Text>
      </div>
      {error && (
        <Alert title="Unable to continue" variant="error">
          {error}
        </Alert>
      )}
      {step === 'branch' && (
        <div className="grid gap-4 md:grid-cols-2">
          {catalog.data.branches.map((item) => (
            <Card key={item.id}>
              <Heading level={3}>{item.name}</Heading>
              <Text>
                {item.city}, {item.state}
              </Text>
              <Text tone="muted">{item.address}</Text>
              <Button
                className="mt-4"
                onClick={() => {
                  setBranchId(item.id)
                  next('plan')
                }}
              >
                Choose {item.name}
              </Button>
            </Card>
          ))}
        </div>
      )}
      {step === 'plan' && (
        <>
          <Button variant="ghost" onClick={() => next('branch')}>
            ← Change branch
          </Button>
          <div className="grid gap-4 md:grid-cols-2">
            {eligiblePlans.map((item) => (
              <Card key={item.id}>
                <Heading level={3}>{item.name}</Heading>
                <Text className="mt-2">
                  {formatNaira(item.price_kobo / 100)} · {item.duration_days}{' '}
                  days
                </Text>
                <Text tone="muted">
                  {item.booking_limit_per_week} classes weekly ·{' '}
                  {item.guest_passes_per_month}{' '}
                  {item.guest_passes_per_month === 1
                    ? 'guest pass'
                    : 'guest passes'}
                </Text>
                <Button
                  className="mt-4"
                  onClick={() => {
                    setPlanId(item.id)
                    next('account')
                  }}
                >
                  Choose {item.name}
                </Button>
              </Card>
            ))}
          </div>
        </>
      )}
      {step === 'account' && (
        <Card>
          {user ? (
            <>
              <Heading level={2}>Confirm payment email</Heading>
              <Text className="mt-3" tone="muted">
                Paystack will use the email on your signed-in account.
              </Text>
              <Input
                className="mt-5"
                required
                type="email"
                label="Paystack receipt email"
                value={billingEmail}
                onChange={(event) => setBillingEmail(event.target.value)}
                hint="You can change this without changing your login email."
              />
              <div className="mt-5 flex flex-wrap gap-3">
                <Button onClick={() => next('profile')}>
                  Confirm email and continue
                </Button>
                <Button
                  variant="secondary"
                  onClick={async () => {
                    await logout()
                    navigate('/login', {
                      state: {
                        from: `/join?branch=${branchId}&plan=${planId}`,
                      },
                    })
                  }}
                >
                  Use another account
                </Button>
              </div>
            </>
          ) : (
            <>
              <Heading level={2}>Create your account</Heading>
              <Text className="mt-2" tone="muted">
                This email will appear on your Paystack checkout and receipt.
              </Text>
              <form className="mt-5 space-y-4" onSubmit={createAccount}>
                <Input
                  required
                  minLength={2}
                  maxLength={120}
                  name="full_name"
                  label="Full name"
                  autoComplete="name"
                />
                <Checkbox
                  required
                  name="terms_accepted"
                  label={
                    <span>
                      I agree to the{' '}
                      <Link to="/terms" target="_blank" rel="noreferrer">
                        Terms and conditions
                      </Link>{' '}
                      and have read the{' '}
                      <Link to="/privacy" target="_blank" rel="noreferrer">
                        Privacy policy
                      </Link>
                      .
                    </span>
                  }
                />
                <Input
                  required
                  type="email"
                  name="email"
                  label="Email"
                  autoComplete="email"
                />
                <Input
                  required
                  minLength={8}
                  maxLength={128}
                  type="password"
                  name="password"
                  label="Password"
                  autoComplete="new-password"
                  hint="Use 8 or more characters."
                />
                <Button loading={busy} type="submit">
                  Create account and continue
                </Button>
              </form>
            </>
          )}
        </Card>
      )}
      {step === 'profile' && (
        <Card>
          <Heading level={2}>Member information</Heading>
          <Text className="mt-2" tone="muted">
            Your selected home branch is {branch?.name}.
          </Text>
          <form className="mt-5 space-y-4" onSubmit={saveProfile}>
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                required
                pattern="\+234[0-9]{10}"
                name="phone"
                label="Phone"
              />
              <Input
                required
                type="date"
                name="date_of_birth"
                label="Date of birth"
              />
              <Input
                required
                minLength={2}
                name="emergency_contact_name"
                label="Emergency contact name"
              />
              <Input
                required
                pattern="\+234[0-9]{10}"
                name="emergency_contact_phone"
                label="Emergency contact phone"
              />
            </div>
            <Textarea
              required
              minLength={2}
              name="fitness_goals"
              label="Fitness goals"
            />
            <Button loading={busy} type="submit">
              Review order
            </Button>
          </form>
        </Card>
      )}
      {step === 'review' && branch && plan && (
        <Card>
          <Text tone="eyebrow">Order review</Text>
          <Heading level={2} className="mt-2">
            {plan.name}
          </Heading>
          <div className="my-5 space-y-2 border-y border-slate-200 py-5">
            <p className="flex justify-between">
              <span>Payment email</span>
              <strong>{billingEmail}</strong>
            </p>
            <p className="flex justify-between">
              <span>Home branch</span>
              <strong>{branch.name}</strong>
            </p>
            <p className="flex justify-between">
              <span>Membership</span>
              <strong>{formatNaira(plan.price_kobo / 100)}</strong>
            </p>
            <p className="flex justify-between">
              <span>Joining fee</span>
              <strong>{formatNaira(plan.joining_fee_kobo / 100)}</strong>
            </p>
            <p className="flex justify-between">
              <span>Total</span>
              <strong>
                {formatNaira((plan.price_kobo + plan.joining_fee_kobo) / 100)}
              </strong>
            </p>
          </div>
          <Text tone="muted">
            Membership activates only after Paystack verification succeeds.
          </Text>
          <Button
            className="mt-5"
            fullWidth
            size="lg"
            loading={busy}
            onClick={() => void pay()}
          >
            Continue to secure payment
          </Button>
        </Card>
      )}
    </div>
  )
}

export function PaymentVerificationPage() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const [status, setStatus] = useState<'busy' | 'error'>('busy')
  const [message, setMessage] = useState('')
  async function verify() {
    const reference = params.get('reference') || params.get('trxref')
    if (!reference) {
      setStatus('error')
      setMessage('Payment reference is missing.')
      return
    }
    setStatus('busy')
    try {
      const payment = await fetchJson<{ status: string }>(
        `/payments/${encodeURIComponent(reference)}/verify`,
        {
          method: 'POST',
        },
      )
      if (payment.status !== 'paid') {
        throw new Error(
          payment.status === 'pending'
            ? 'Your payment is still pending. Please wait a moment and retry verification.'
            : `Payment was ${payment.status}. Your membership was not activated.`,
        )
      }
      navigate('/dashboard', {
        replace: true,
        state: { paymentSuccess: true },
      })
    } catch (caught) {
      setStatus('error')
      setMessage(
        caught instanceof Error
          ? caught.message
          : 'Payment verification failed.',
      )
    }
  }
  useEffect(() => {
    // Verify the Paystack reference immediately after the redirect.
    void verify()
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- Query reference is stable for this mounted callback.
  }, [])
  return (
    <Card className="mx-auto max-w-lg">
      <Heading level={1}>Verify your payment</Heading>
      <Text className="mt-3" tone="muted">
        SL Gym/FIT checks the transaction with Paystack before activating
        membership.
      </Text>
      {message && (
        <Alert className="mt-4" title="Verification failed" variant="error">
          {message}
        </Alert>
      )}
      {status === 'busy' ? (
        <Text className="mt-5">Verifying transaction…</Text>
      ) : (
        <Button className="mt-5" onClick={() => void verify()}>
          Retry verification
        </Button>
      )}
    </Card>
  )
}
