# Authenticated dashboards

The authenticated member and staff workspaces use one responsive application shell while preserving role-specific navigation and backend authorization.

## Shared shell

- Desktop uses a fixed SL Gym&Fit sidebar, compact account identity, role-filtered navigation and a sticky workspace header.
- Tablet and mobile use an off-canvas menu with an overlay and explicit open/close controls.
- The live-data indicator describes the API-backed workspace. It does not replace error or loading states on individual screens.
- Purple and gold follow the product logo. Content surfaces remain light for readability and operational work.

## Administrator dashboard

`/operations` reads `/api/v1/reports/overview` and presents:

- an operational attention summary derived from pending freeze requests and failed payments;
- member, active-membership, monthly-revenue and attendance KPIs;
- the existing six-month verified-revenue chart;
- database-backed branch attendance and performance;
- upcoming class capacity and waitlist information;
- links to the member, branch and reporting workspaces.

No metric is invented in React. Empty datasets show explicit empty states.

## Member dashboard

`/dashboard` reads `/api/v1/members/me/dashboard` and presents:

- membership, attendance, upcoming-class and unread-notification summary cards;
- the digital membership card and backend-calculated status/dates;
- attendance history summary;
- upcoming bookings and payment history;
- interactive notifications with read/delete controls;
- links to check-in, class booking, personal training and guest-pass journeys.

Payment and membership status remain display-only API results. The browser does not activate memberships or calculate authoritative access.

## Member profile

The sidebar identity card and top-right avatar open `/profile` for members. This dedicated screen owns JPEG, PNG and WebP upload/replacement and deletion, keeping those controls out of the activity dashboard. After a mutation, the authenticated session refreshes so the current image appears in the sidebar, top bar and profile preview. All three surfaces use initials when no image exists or an image fails to load.

## Responsive behavior

Dashboard grids collapse to one column on small screens, two columns where space permits and denser operational layouts on wide screens. Tables retain horizontal scrolling rather than compressing columns. Navigation targets remain at least 44 pixels high.
