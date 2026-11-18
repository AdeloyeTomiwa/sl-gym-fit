import { Link } from 'react-router-dom'
import { Heading, Text } from '../../components/ui'
import { brand } from '../../config/branding'

const updated = '12 November 2026'

function LegalPage({
  title,
  summary,
  children,
}: {
  title: string
  summary: string
  children: React.ReactNode
}) {
  return (
    <article className="legal-page">
      <header>
        <Text tone="eyebrow">Legal information</Text>
        <Heading level={1} className="mt-3">
          {title}
        </Heading>
        <Text className="mt-4 max-w-3xl text-lg text-slate-600">{summary}</Text>
        <p className="mt-3 text-sm text-slate-500">Last updated: {updated}</p>
      </header>
      <div className="legal-content">{children}</div>
    </article>
  )
}

function ContactDetails() {
  return (
    <span>
      Contact {brand.productName} at{' '}
      <a href={`mailto:${brand.contactEmail}`}>{brand.contactEmail}</a> or{' '}
      <a href={`tel:${brand.contactPhoneHref}`}>{brand.contactPhoneDisplay}</a>.
      Current operating locations and their details are listed on our{' '}
      <Link to="/branches">branches page</Link>.
    </span>
  )
}

export function PrivacyPolicyPage() {
  return (
    <LegalPage
      title="Privacy policy"
      summary="This policy explains what personal data SL Gym/FIT collects, why it is used, who receives it and the choices available to you."
    >
      <section>
        <h2>Who controls your data</h2>
        <p>
          SL Gym/FIT operates this Nigerian gym membership platform and is the
          controller of personal data processed for its membership and gym
          services. <ContactDetails />
        </p>
      </section>
      <section>
        <h2>Data we collect</h2>
        <ul>
          <li>
            Account identity and contact details, including name, email and
            phone.
          </li>
          <li>
            Member details needed to provide gym services, including date of
            birth, preferred branch, emergency contact, fitness goals and an
            optional profile photo.
          </li>
          <li>
            Membership, class, trainer, guest-pass, freeze and attendance
            records.
          </li>
          <li>
            Payment amount, status, provider reference and billing email. We do
            not receive or store your full payment-card details.
          </li>
          <li>
            Security and audit data such as IP address, browser/device
            description, login time and administrative actions.
          </li>
        </ul>
      </section>
      <section>
        <h2>Why we use it</h2>
        <p>
          We process data to create and secure accounts, perform membership
          contracts, take verified payments, manage bookings and attendance,
          respond to requests, keep required financial and audit records,
          prevent abuse and meet legal obligations. Optional communications that
          amount to direct marketing require a separate lawful basis and opt-out
          method.
        </p>
      </section>
      <section>
        <h2>Service providers and transfers</h2>
        <p>
          Necessary data may be shared with Paystack for payment processing, our
          email delivery provider, hosting/database providers and professional
          or public authorities where legally required. Providers may process
          data outside Nigeria; appropriate contractual and legal safeguards
          must be in place before production use.
        </p>
      </section>
      <section>
        <h2>Optional website analytics</h2>
        <p>
          If you accept analytics cookies, Google Analytics records page views,
          broad location, device and browser information, and how visitors
          reached the public website. We use these aggregated reports to
          understand website use and improve public information. Analytics
          remains disabled when you reject it, Google advertising features are
          disabled, and we do not send passwords, payment-card details or form
          contents to Google. You can change your choice using the Cookie
          settings button. See our <Link to="/cookies">Cookie policy</Link> for
          details.
        </p>
      </section>
      <section>
        <h2>Retention and security</h2>
        <p>
          We retain records only for as long as needed for the stated purpose,
          account administration, dispute handling, fraud prevention and
          applicable legal or financial record-keeping duties. Access controls,
          password hashing, protected session cookies, audit logs and
          server-side authorization reduce risk, but no online service can
          promise absolute security.
        </p>
      </section>
      <section>
        <h2>Your choices and rights</h2>
        <p>
          Subject to applicable law, you may request access, correction,
          deletion, restriction, objection, portability or withdrawal of
          consent. Contact us using the details above. You may also raise a
          concern with the Nigeria Data Protection Commission.
        </p>
      </section>
    </LegalPage>
  )
}

export function TermsPage() {
  return (
    <LegalPage
      title="Terms and conditions"
      summary="These terms govern accounts, memberships, bookings, payments and use of SL Gym/FIT facilities and digital services."
    >
      <section>
        <h2>Using the service</h2>
        <p>
          You must provide accurate information, keep your account secure and
          use the service lawfully. Memberships, prices, branch access, class
          limits, guest passes and freeze entitlements are those shown during
          purchase and stored in the selected plan. You may not share access
          credentials or entry codes.
        </p>
      </section>
      <section>
        <h2>Payments and activation</h2>
        <p>
          Prices are shown in Nigerian naira. A membership activates or renews
          only after the server verifies the transaction with the payment
          provider. Failed, abandoned or unverified payments do not create paid
          membership rights. Our <Link to="/refund-policy">refund policy</Link>{' '}
          forms part of these terms.
        </p>
      </section>
      <section>
        <h2>Bookings, cancellations and access</h2>
        <p>
          Class and training bookings remain subject to capacity, eligibility
          and published cancellation rules. We may refuse entry or suspend
          access when reasonably necessary for safety, security, non-payment,
          misuse or a material breach, while respecting applicable consumer law.
        </p>
      </section>
      <section>
        <h2>Health and conduct</h2>
        <p>
          Exercise carries risk. Follow staff instructions, use equipment as
          directed and seek appropriate medical advice where you have a health
          concern. Tell staff about relevant limitations or emergencies. Nothing
          in these terms excludes liability or consumer rights that cannot
          lawfully be excluded.
        </p>
      </section>
      <section>
        <h2>Changes and complaints</h2>
        <p>
          Material changes to plans or these terms should be communicated before
          they take effect. Contact us first about a complaint so we can
          investigate it. Applicable Nigerian consumer and data-protection
          rights continue to apply. <ContactDetails />
        </p>
      </section>
    </LegalPage>
  )
}

export function CookiePolicyPage() {
  return (
    <LegalPage
      title="Cookie policy"
      summary="SL Gym/FIT uses essential security cookies and, only with your permission, optional Google Analytics cookies."
    >
      <section>
        <h2>Cookies currently used</h2>
        <ul>
          <li>
            <strong>Access session cookie:</strong> keeps a signed-in user
            authenticated. It is HttpOnly so browser scripts cannot read it.
          </li>
          <li>
            <strong>CSRF cookie:</strong> helps confirm that account-changing
            requests came from the signed-in browser.
          </li>
        </ul>
        <p>
          These cookies are set for account security and core service delivery.
          Blocking them prevents login and other protected features from
          working.
        </p>
      </section>
      <section>
        <h2>Analytics and advertising</h2>
        <p>
          Google Analytics is optional and remains off until you select Accept
          analytics. When accepted, Google may set cookies such as{' '}
          <code>_ga</code> and a property-specific <code>_ga_*</code> cookie to
          distinguish visits and prepare aggregate usage reports. These cookies
          can normally remain for up to two years. Advertising storage,
          advertising personalisation and Google Signals are disabled. The site
          contains no third-party video or social-media embeds.
        </p>
        <p>
          Your analytics choice is saved in browser storage so the site can
          remember it. Select Cookie settings at any time to reject analytics or
          accept it later. Rejecting analytics does not affect membership,
          payment or account functions.
        </p>
      </section>
      <section>
        <h2>Managing cookies</h2>
        <p>
          Your browser can delete or block cookies. Doing so may sign you out or
          prevent protected account features. For questions, <ContactDetails />
        </p>
      </section>
    </LegalPage>
  )
}

export function RefundPolicyPage() {
  return (
    <LegalPage
      title="Refund and cancellation policy"
      summary="This policy explains how SL Gym/FIT handles failed payments, duplicate charges, cancellations and services that cannot be supplied."
    >
      <section>
        <h2>Failed or duplicate transactions</h2>
        <p>
          A failed or unverified transaction does not activate a membership. If
          you are debited without activation, or charged more than once, contact
          us with the payment reference and billing email. We will investigate
          with Paystack and correct confirmed payment errors.
        </p>
      </section>
      <section>
        <h2>Memberships and advance bookings</h2>
        <p>
          Requests to cancel a membership, class or personal-training booking
          are reviewed using the purchased plan, timing of the request, services
          already used and applicable Nigerian consumer law. Reasonable
          cancellation charges may apply to an advance booking where permitted
          and disclosed. This is not a blanket no-refund policy.
        </p>
      </section>
      <section>
        <h2>Service not supplied</h2>
        <p>
          Where SL Gym/FIT cancels or cannot supply a paid service, the member
          may be entitled to rescheduling, account credit or refund as required
          by law and the circumstances. Statutory rights for deficient or
          undelivered services are not limited by this policy.
        </p>
      </section>
      <section>
        <h2>Requesting a review</h2>
        <p>
          Contact us with your name, account email, payment reference, affected
          service and reason. Never send full card details, PINs or one-time
          passwords. Approved refund timing depends on the payment provider and
          your bank. <ContactDetails />
        </p>
      </section>
    </LegalPage>
  )
}
