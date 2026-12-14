import { useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { brand } from '../config/branding'

const siteUrl = (
  import.meta.env.VITE_SITE_URL || 'https://slgymfit.alwaysdata.net'
).replace(/\/$/, '')

type SeoEntry = { title: string; description: string; label: string }

const publicSeo: Record<string, SeoEntry> = {
  '/': {
    title: 'SL Gym/FIT | Gym Memberships and Classes in Nigeria',
    description:
      'Join SL Gym/FIT for flexible memberships, group classes and personal coaching across our Nigerian gym locations.',
    label: 'Home',
  },
  '/about': {
    title: 'About SL Gym/FIT | A Nigerian Fitness Community',
    description:
      'Meet the SL Gym/FIT community and discover our practical, supportive approach to stronger everyday living.',
    label: 'About',
  },
  '/branches': {
    title: 'Gym Locations in Nigeria | SL Gym/FIT Branches',
    description:
      'Find an SL Gym/FIT branch near you, compare facilities and view current opening information.',
    label: 'Branches',
  },
  '/plans': {
    title: 'Gym Membership Plans and Prices | SL Gym/FIT',
    description:
      'Compare live SL Gym/FIT membership plans, access benefits and transparent prices in naira.',
    label: 'Memberships',
  },
  '/classes': {
    title: 'Group Fitness Classes in Nigeria | SL Gym/FIT',
    description:
      'Explore the live SL Gym/FIT class timetable and find a group workout that fits your routine.',
    label: 'Classes',
  },
  '/trainers': {
    title: 'Meet Our Gym Trainers | SL Gym/FIT',
    description:
      'Discover SL Gym/FIT trainers, coaching specialties and the people ready to support your progress.',
    label: 'Trainers',
  },
  '/personal-training': {
    title: 'Personal Training in Nigeria | SL Gym/FIT',
    description:
      'Build a focused fitness plan with an SL Gym/FIT personal trainer and coaching shaped around your goals.',
    label: 'Personal training',
  },
  '/faq': {
    title: 'Gym Membership Questions | SL Gym/FIT FAQ',
    description:
      'Find answers about SL Gym/FIT memberships, payments, classes, branches and getting started.',
    label: 'FAQ',
  },
  '/contact': {
    title: 'Contact SL Gym/FIT | Visit or Speak With Our Team',
    description:
      'Contact SL Gym/FIT about memberships, branch visits, classes and personal training in Nigeria.',
    label: 'Contact',
  },
  '/join': {
    title: 'Join SL Gym/FIT | Start Your Membership',
    description:
      'Choose your preferred gym branch and membership plan, create your account and complete secure payment.',
    label: 'Join',
  },
  '/login': {
    title: 'Member Login | SL Gym/FIT',
    description: 'Sign in securely to your SL Gym/FIT member account.',
    label: 'Log in',
  },
  '/register': {
    title: 'Create Your Member Account | SL Gym/FIT',
    description:
      'Create your secure SL Gym/FIT member account and begin your membership journey.',
    label: 'Register',
  },
  '/privacy': {
    title: 'Privacy Policy | SL Gym/FIT',
    description:
      'Learn how SL Gym/FIT collects, uses, protects and shares personal data for memberships and gym services.',
    label: 'Privacy policy',
  },
  '/terms': {
    title: 'Terms and Conditions | SL Gym/FIT',
    description:
      'Read the terms governing SL Gym/FIT accounts, memberships, payments, bookings and facility use.',
    label: 'Terms and conditions',
  },
  '/cookies': {
    title: 'Cookie Policy | SL Gym/FIT',
    description:
      'Learn about the essential authentication and security cookies used by SL Gym/FIT.',
    label: 'Cookie policy',
  },
  '/refund-policy': {
    title: 'Refund and Cancellation Policy | SL Gym/FIT',
    description:
      'Learn how SL Gym/FIT handles failed payments, duplicate charges, cancellations and unavailable services.',
    label: 'Refund policy',
  },
}

const privateTitles: Record<string, string> = {
  '/admin/login': 'Admin Sign In',
  '/forgot-password': 'Password Recovery',
  '/reset-password': 'Reset Password',
  '/lead-registration': 'Lead Registration',
  '/payment/verify': 'Payment Verification',
  '/dashboard': 'Member Dashboard',
  '/profile': 'Profile Settings',
  '/membership': 'Membership',
  '/class-schedule': 'My Classes',
  '/attendance': 'My Attendance',
  '/personal-training/book': 'Book Personal Training',
  '/guest-passes': 'Guest Passes',
  '/trainer': 'Trainer Workspace',
  '/operations': 'Operations Overview',
  '/members': 'Member Administration',
  '/admin/branches': 'Branch Administration',
  '/admin/plans': 'Membership Plan Administration',
  '/admin/classes': 'Class Administration',
  '/admin/attendance': 'Attendance Administration',
  '/admin/guest-passes': 'Guest Pass Administration',
  '/admin/freeze-requests': 'Freeze Request Administration',
  '/admin/announcements': 'Admin Announcements',
  '/admin/audit-logs': 'Audit Logs',
  '/billing': 'Billing and Finance',
  '/reports': 'Operational Reports',
}

const upsertMeta = (selector: string, attributes: Record<string, string>) => {
  let element = document.head.querySelector<HTMLMetaElement>(selector)
  if (!element) {
    element = document.createElement('meta')
    document.head.appendChild(element)
  }
  Object.entries(attributes).forEach(([name, value]) =>
    element?.setAttribute(name, value),
  )
}

const upsertLink = (rel: string, href: string) => {
  let element = document.head.querySelector<HTMLLinkElement>(
    `link[rel="${rel}"]`,
  )
  if (!element) {
    element = document.createElement('link')
    element.rel = rel
    document.head.appendChild(element)
  }
  element.href = href
}

export function SeoManager() {
  const { pathname } = useLocation()
  useEffect(() => {
    const branchDetail = /^\/branches\/\d+$/.test(pathname)
    const entry = branchDetail
      ? {
          title: 'Gym Branch Details | SL Gym/FIT',
          description:
            'View facilities, membership plans, trainers and scheduled classes at this SL Gym/FIT location.',
          label: 'Branch details',
        }
      : publicSeo[pathname]
    const privateTitle = privateTitles[pathname]
    const title =
      entry?.title ??
      (privateTitle
        ? `${privateTitle} | ${brand.productName}`
        : `Page Not Found | ${brand.productName}`)
    const description =
      entry?.description ??
      `${privateTitle ?? 'Requested page'} in the secure ${brand.productName} workspace.`
    const canonical = `${siteUrl}${pathname === '/' ? '' : pathname}`
    const publicPage = Boolean(entry)

    document.title = title
    upsertMeta('meta[name="description"]', {
      name: 'description',
      content: description,
    })
    upsertMeta('meta[name="robots"]', {
      name: 'robots',
      content: publicPage
        ? 'index, follow, max-image-preview:large'
        : 'noindex, nofollow',
    })
    upsertMeta('meta[property="og:title"]', {
      property: 'og:title',
      content: title,
    })
    upsertMeta('meta[property="og:description"]', {
      property: 'og:description',
      content: description,
    })
    upsertMeta('meta[property="og:type"]', {
      property: 'og:type',
      content: 'website',
    })
    upsertMeta('meta[property="og:site_name"]', {
      property: 'og:site_name',
      content: brand.productName,
    })
    upsertMeta('meta[property="og:url"]', {
      property: 'og:url',
      content: canonical,
    })
    upsertMeta('meta[property="og:image"]', {
      property: 'og:image',
      content: `${siteUrl}/brand/sl-gym-social-share.png`,
    })
    upsertMeta('meta[name="twitter:card"]', {
      name: 'twitter:card',
      content: 'summary_large_image',
    })
    upsertMeta('meta[name="twitter:title"]', {
      name: 'twitter:title',
      content: title,
    })
    upsertMeta('meta[name="twitter:description"]', {
      name: 'twitter:description',
      content: description,
    })
    upsertMeta('meta[name="twitter:image"]', {
      name: 'twitter:image',
      content: `${siteUrl}/brand/sl-gym-social-share.png`,
    })
    upsertLink('canonical', canonical)

    const schemaId = 'sl-gym-structured-data'
    document.getElementById(schemaId)?.remove()
    if (publicPage) {
      const schema = document.createElement('script')
      schema.id = schemaId
      schema.type = 'application/ld+json'
      const localBusiness = {
        '@type': ['HealthClub', 'LocalBusiness'],
        '@id': `${siteUrl}/#health-club`,
        name: brand.productName,
        alternateName: ['SLGYMFIT', 'SL Gym Fit'],
        url: `${siteUrl}/`,
        logo: `${siteUrl}/brand/sl-gym-mark.png`,
        image: `${siteUrl}/brand/sl-gym-social-share.png`,
        description:
          'A Nigerian fitness community offering gym memberships, group classes and personal training.',
        areaServed: { '@type': 'Country', name: 'Nigeria' },
        priceRange: '₦₦',
      }
      const graph =
        pathname === '/'
          ? [
              {
                '@type': 'WebSite',
                '@id': `${siteUrl}/#website`,
                name: brand.productName,
                alternateName: [
                  'SLGYMFIT',
                  'SL Gym Fit',
                  'slgymfit.alwaysdata.net',
                ],
                url: `${siteUrl}/`,
              },
              localBusiness,
            ]
          : [localBusiness]
      schema.text = JSON.stringify({
        '@context': 'https://schema.org',
        '@graph': graph,
      })
      document.head.appendChild(schema)
    }
  }, [pathname])
  return null
}

export function PublicBreadcrumbs() {
  const { pathname } = useLocation()
  if (pathname === '/') return null
  const entry = /^\/branches\/\d+$/.test(pathname)
    ? { label: 'Branch details' }
    : publicSeo[pathname]
  if (!entry) return null
  return (
    <nav aria-label="Breadcrumb" className="public-breadcrumbs">
      <Link to="/">Home</Link>
      <span aria-hidden="true">/</span>
      <span aria-current="page">{entry.label}</span>
    </nav>
  )
}
