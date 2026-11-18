type BrandConfig = {
  productName: string
  shortName: string
  suffix: string
  organizationName: string
  tagline: string
  marketPosition: string
  contactDomain: string
  navLabel: string
  browserTitle: string
  clientHeader: string
  contactEmail: string
  contactPhoneDisplay: string
  contactPhoneHref: string
}

const baseName = 'SL Gym'
const suffix = '/FIT'

export const brand: BrandConfig = {
  productName: `${baseName}${suffix}`,
  shortName: baseName,
  suffix,
  organizationName: baseName,
  tagline: 'Gym Commerce and Operations, Tuned for Nigeria',
  marketPosition: 'Premium Nigerian fitness operations platform',
  contactDomain: 'slgymfit.com',
  navLabel: baseName,
  browserTitle: baseName,
  clientHeader: `sl-gym-fit-frontend`,
  contactEmail: 'adeloyeoluwatomiwa@gmail.com',
  contactPhoneDisplay: '+2349138508336',
  contactPhoneHref: '+2349138508336',
}
