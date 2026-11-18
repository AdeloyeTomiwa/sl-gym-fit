# Legal, privacy and accessibility review

Reviewed 20 October 2026. This is an implementation and launch-risk record, not a substitute for advice from a qualified Nigerian lawyer or data-protection professional.

## Implemented disclosures

- `/privacy` describes the data the application actually handles, purposes, service providers, retention approach, security measures and data-subject requests.
- `/terms` covers account use, plan-controlled entitlements, server-verified payments, bookings, conduct, health considerations and non-excludable consumer rights.
- `/cookies` identifies the essential JWT session and CSRF cookies. Source scans found no analytics, advertising pixels, local-storage profiling, iframes or social/video embeds.
- `/refund-policy` avoids a blanket no-refund term and explains failed/duplicate payments, cancellations and unavailable services.
- All policies are linked from the public footer, sitemap, breadcrumbs and route-specific metadata.
- Account creation requires explicit Terms acceptance and acknowledgement of the Privacy policy. The API rejects missing/false acceptance and stores the policy versions, timestamp and request context in the registration audit record. Enquiry consent is separate from account terms.

## Cookie-consent decision

The current site has no optional analytics, advertising or preference cookies. Authentication and CSRF cookies are necessary for the requested signed-in service and are disclosed beside login and in the Cookie policy. An optional-cookie banner has therefore not been added. Before adding analytics, remarketing, social embeds or preference storage, implement a prior opt-in control with equally clear accept/decline choices and prevent those technologies from loading before consent.

## Data minimisation and third parties

The application collects identity/contact information, member date of birth, emergency contact, fitness goals, optional profile image, operational attendance/booking records, transaction references and status, and security/audit context. Full card data is not collected by this application. Paystack receives payment data; the configured SMTP provider receives recipient email and message content; deployment hosting/database providers process application records. Production contracts, transfer safeguards, retention periods and deletion procedures still need owner review.

## Accessibility findings

- Shared skip links, semantic landmarks, one primary heading per public page, visible labels, native controls, keyboard-submit behavior, focus-visible outlines and live status/error regions are present.
- Meaningful photographs have descriptive alternative text. Brand marks beside visible brand text and profile images inside a named avatar container use empty alternative text to prevent duplicate announcements.
- Core text/background pairs use dark slate or purple text on white/light surfaces and light text on dark purple surfaces. The reviewed pairs exceed the WCAG AA 4.5:1 normal-text target; status colors use text as well as color.
- Policy links open separately during account creation so typed form values are not lost. Buttons use action labels such as “Create account and continue”, “Retry verification” and “Confirm email and continue”.
- Automated component tests cover labels, headings, links, consent and status behavior. A manual screen-reader, browser zoom, high-contrast mode and complete keyboard walkthrough is still required before launch because no controllable browser session was available.

## Claims, reviews and image rights

Source scans found no testimonials, star ratings or customer reviews. Claims such as “expert coaching” and “safer technique” were replaced with factual service descriptions. Pricing and availability remain database-backed. Image provenance is recorded in `ASSET_SOURCES.md`; the seven gym photographs are attributed to their Pexels source pages under the Pexels licence. The SL logo and social-share artwork still require the owner to confirm authorship or a transferable commercial licence.

## Nigerian-law launch risks

- The Nigeria Data Protection Act 2023 applies to organizations operating in Nigeria or processing Nigerian data. Confirm whether the business must register with the Nigeria Data Protection Commission, appoint a Data Protection Officer or conduct a data-protection impact assessment.
- The business must establish request handling, retention/deletion schedules, incident response, processor agreements and lawful international-transfer safeguards in operations, not only website copy.
- The Federal Competition and Consumer Protection Act protects cancellation/refund rights for advance bookings and prohibits misleading service claims. Final plan cancellation charges and refund handling must be reviewed and disclosed before sale.
- Replace the trading name with the exact registered legal entity name, registration number and service address when available. The user supplied `adeloyeoluwatomiwa@gmail.com` and `+2349138508336` as the business contacts on 20 October 2026; operational ownership has not been independently verified. Current source material does not establish a registered entity, physical service address or trademark ownership.
- Confirm trainer qualifications, facility descriptions, prices, opening times and branch records before production publication.
- Obtain explicit consent and appropriate safeguards before processing minors’ data or sensitive health information. The current registration flow does not implement a verified age/guardian workflow, so it should not be marketed to minors.

## Primary regulatory references

- Nigeria Data Protection Commission: https://ndpc.gov.ng/download/nigeria-data-protection-act-2023
- NDPC privacy principles and data-subject rights: https://ndpc.gov.ng/our-data-privacy-policy/
- Federal Competition and Consumer Protection Commission consumer rights: https://fccpc.gov.ng/consumers/consumer-rights-responsibilities/rights-responsibilities/
- Federal Competition and Consumer Protection Act 2018: https://fccpc.gov.ng/wp-content/uploads/2022/07/FCCPA-2018.pdf
