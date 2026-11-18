import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Alert, Button, Card, Heading, Text } from '../../components/ui'
import {
  PlanCard,
  PublicDataState,
} from '../../components/public/public-elements'
import { usePublicCatalog } from '../../hooks/use-public-catalog'
import { fetchJson } from '../../lib/http-client'
import { formatNaira } from '../../utils/currency'

type Payment = {
  paystack_reference: string
  authorization_url: string
  amount_kobo: number
}
export function PurchasePage() {
  const [params] = useSearchParams()
  const state = usePublicCatalog()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const plan = state.data?.plans.find(
    (item) => item.id === Number(params.get('plan')),
  )
  async function pay() {
    if (!plan) return
    setBusy(true)
    setError('')
    try {
      const payment = await fetchJson<Payment>('/payments', {
        method: 'POST',
        body: JSON.stringify({ plan_id: plan.id }),
      })
      if (payment.authorization_url)
        window.location.assign(payment.authorization_url)
      else
        setError(
          `Payment ${payment.paystack_reference} was created but no checkout URL was returned.`,
        )
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : 'Payment could not be started.',
      )
    } finally {
      setBusy(false)
    }
  }
  if (state.loading || state.error)
    return (
      <PublicDataState
        loading={state.loading}
        error={state.error}
        onRetry={state.reload}
      />
    )
  if (!plan)
    return (
      <Card>
        <Heading level={2}>Choose a membership first</Heading>
        <Link className="public-text-link mt-4 block" to="/plans">
          View membership plans →
        </Link>
      </Card>
    )
  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_0.8fr]">
      <PlanCard plan={plan} />
      <Card>
        <Text tone="eyebrow">Order review</Text>
        <Heading level={2} className="mt-3">
          Ready to join?
        </Heading>
        <div className="my-6 space-y-3 border-y border-slate-200 py-5">
          <p className="flex justify-between">
            <span>{plan.name}</span>
            <strong>{formatNaira(plan.price_kobo / 100)}</strong>
          </p>
          {plan.joining_fee_kobo > 0 && (
            <p className="flex justify-between">
              <span>Joining fee</span>
              <strong>{formatNaira(plan.joining_fee_kobo / 100)}</strong>
            </p>
          )}
        </div>
        <Text tone="muted">
          You will continue to the secure payment provider. SL Gym/FIT activates
          membership only after server verification.
        </Text>
        {error && (
          <Alert className="mt-4" variant="error" title="Payment unavailable">
            {error}
          </Alert>
        )}
        <Button
          className="mt-6"
          size="lg"
          fullWidth
          loading={busy}
          onClick={() => void pay()}
        >
          Continue to secure payment
        </Button>
      </Card>
    </div>
  )
}
