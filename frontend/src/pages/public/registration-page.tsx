import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Alert,
  Button,
  Card,
  CardDescription,
  Checkbox,
  ConfirmationDialog,
  Input,
  Select,
} from '../../components/ui'
import {
  validateRegistration,
  type RegistrationInput,
} from '../../schemas/registration'

export function RegistrationPage() {
  const [submissionState, setSubmissionState] = useState<string>('')
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [pendingSubmission, setPendingSubmission] =
    useState<RegistrationInput | null>(null)
  const initialValues: RegistrationInput = {
    fullName: '',
    email: '',
    phone: '',
    preferredBranch: 'Lekki',
    membershipTier: 'Pro',
    consentToTerms: false,
  }
  const [values, setValues] = useState(initialValues)
  const [errors, setErrors] = useState<
    Partial<Record<keyof RegistrationInput, string>>
  >({})
  const field = (name: Exclude<keyof RegistrationInput, 'consentToTerms'>) => ({
    name,
    value: values[name],
    onChange: (
      event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>,
    ) => {
      setValues((current) => ({ ...current, [name]: event.target.value }))
    },
  })

  const onSubmit = (event: React.FormEvent<HTMLFormElement>): void => {
    event.preventDefault()
    const validationErrors = validateRegistration(values)
    setErrors(validationErrors)
    if (Object.keys(validationErrors).length) return
    setPendingSubmission({ ...values })
    setConfirmOpen(true)
  }

  const confirmSubmission = (): void => {
    if (!pendingSubmission) return

    setSubmissionState(
      `${pendingSubmission.fullName} is pre-registered for ${pendingSubmission.membershipTier} at ${pendingSubmission.preferredBranch}.`,
    )
    setPendingSubmission(null)
    setConfirmOpen(false)
    setValues(initialValues)
    setErrors({})
  }

  return (
    <Card>
      <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
        Lead Registration
      </h1>
      <CardDescription>
        Capture and qualify prospects before they walk into a branch.
      </CardDescription>

      <form className="mt-5 grid gap-4 md:grid-cols-2" onSubmit={onSubmit}>
        <Input
          error={errors.fullName ?? ''}
          label="Full name"
          {...field('fullName')}
        />

        <Input error={errors.email ?? ''} label="Email" {...field('email')} />

        <Input
          error={errors.phone ?? ''}
          label="Phone number"
          {...field('phone')}
        />

        <Select label="Preferred branch" {...field('preferredBranch')}>
          <option>Lekki</option>
          <option>Surulere</option>
          <option>Abuja CBD</option>
        </Select>

        <Select label="Membership tier" {...field('membershipTier')}>
          <option>Core</option>
          <option>Pro</option>
          <option>Elite</option>
        </Select>

        <div className="md:col-span-2">
          <Checkbox
            label={
              <span>
                I agree to the <Link to="/terms">Terms and conditions</Link>,
                have read the <Link to="/privacy">Privacy policy</Link>, and
                consent to being contacted about this enquiry.
              </span>
            }
            error={errors.consentToTerms}
            checked={values.consentToTerms}
            onChange={(event) =>
              setValues((current) => ({
                ...current,
                consentToTerms: event.target.checked,
              }))
            }
          />
        </div>
        <Button className="md:col-span-2" type="submit">
          Register lead
        </Button>
      </form>

      {submissionState ? (
        <Alert title="Lead registered" variant="success">
          {submissionState}
        </Alert>
      ) : null}

      <ConfirmationDialog
        cancelText="Review"
        confirmText="Confirm Registration"
        message={
          pendingSubmission
            ? `Register ${pendingSubmission.fullName} for the ${pendingSubmission.membershipTier} plan at ${pendingSubmission.preferredBranch}?`
            : 'Confirm this registration.'
        }
        onCancel={() => setConfirmOpen(false)}
        onConfirm={confirmSubmission}
        open={confirmOpen}
        title="Confirm lead registration"
      />
    </Card>
  )
}
