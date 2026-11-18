// Client-side feedback only. Persisted input must also be validated by Flask.
export type RegistrationInput = {
  fullName: string
  email: string
  phone: string
  preferredBranch: string
  membershipTier: string
  consentToTerms: boolean
}

export function validateRegistration(values: RegistrationInput) {
  const errors: Partial<Record<keyof RegistrationInput, string>> = {}
  if (values.fullName.trim().length < 2)
    errors.fullName = 'Full name must have at least 2 characters'
  else if (values.fullName.length > 80)
    errors.fullName = 'Full name must be 80 characters or fewer'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email))
    errors.email = 'Please enter a valid email'
  if (!/^\+234\d{10}$/.test(values.phone))
    errors.phone = 'Use format +2348012345678'
  if (!['Lekki', 'Surulere', 'Abuja CBD'].includes(values.preferredBranch))
    errors.preferredBranch = 'Choose a valid branch'
  if (!['Core', 'Pro', 'Elite'].includes(values.membershipTier))
    errors.membershipTier = 'Choose a valid tier'
  if (!values.consentToTerms)
    errors.consentToTerms = 'You must accept terms before submitting'
  return errors
}
