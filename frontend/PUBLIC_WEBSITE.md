# Public website

Phase 5 implements the visitor journey with semantic React pages, responsive Tailwind/CSS layouts, React Router and native fetch. Public catalog data comes from MySQL through Flask; pricing and payment initialization remain server controlled.

## Routes

| Route                 | Purpose                                                               |
| --------------------- | --------------------------------------------------------------------- |
| `/`                   | Conversion home with memberships, locations, coaching and FAQ prompts |
| `/about`              | Brand story and benefits                                              |
| `/branches`           | Searchable, city-filtered active branch directory                     |
| `/branches/:id`       | Address, hours, facilities, eligible plans, classes and trainers      |
| `/plans`              | Active membership comparison and join calls to action                 |
| `/classes`            | Scheduled public timetable                                            |
| `/trainers`           | Active trainer profiles and specialties                               |
| `/personal-training`  | Coaching proposition and contact journey                              |
| `/faq`                | Accessible disclosure questions                                       |
| `/contact`            | Clickable email, phone and branch-directory contact choices           |
| `/privacy`            | Privacy notice, processing purposes and data-subject rights           |
| `/terms`              | Website, account, membership and acceptable-use terms                 |
| `/cookies`            | Essential-cookie inventory and optional-tracking position             |
| `/refund-policy`      | Cancellation and refund request process                               |
| `/login`, `/register` | Real account access                                                   |
| `/join?plan=:id`      | Protected order review and server-priced payment initialization       |

Visitors selecting a plan are sent to login when needed, then returned to the same order. Checkout posts only the plan ID. Flask looks up the active plan and calculates plan price plus joining fee; browser-supplied prices are ignored. The payment provider URL is used only when returned by the server. Real Paystack credentials/connectivity remain a deployment integration.

The public API is `GET /api/v1/public/catalog` and `GET /api/v1/public/branches/:id`. It exposes active branches/plans/trainers and scheduled classes without authentication. Admin branch preview moved to `/admin/branches` to keep the public URL canonical.

## Demonstration content

After migrations, create or refresh non-personal demonstration records:

```powershell
python -m flask --app backend/manage.py seed-public-demo
```

The command is idempotent by stable names/emails and creates three branches, plans, trainers and classes. Trainer addresses use the reserved `.invalid` domain and random unknown passwords. It preserves unrelated records. The seeded content appears in phpMyAdmin and must be reviewed before the final SQL export.

## Verification limits

API tests cover public visibility filtering, branch details, inactive-plan rejection and server-side joining fees. Component tests cover live branch filtering, plan selection/login protection and branch detail composition. TypeScript build, lint and formatting pass. HTTP checks confirm SPA routes and the proxied catalog endpoint. Browser discovery returned no available browser, so desktop/mobile visual and touch-menu acceptance remains pending.

The shared header provides an accessible collapsible menu below the desktop breakpoint. Shared layout rules constrain media and controls to their containers and clip document-level horizontal overflow, while data tables retain local horizontal scrolling where their columns require it. The logo links home in both the header and footer. Footer and contact support details use `tel:` and `mailto:` links, and the copyright year is calculated at runtime. Registration requires explicit agreement to the Terms and Privacy Policy. The site currently uses only authentication and CSRF security cookies and has no analytics, advertising trackers or third-party embeds, so it does not show an unnecessary optional-cookie banner; adding optional tracking requires a consent-management update before release.

Public catalogue screens show explicit loading, error, retry and empty states. Form examples are presented as hints where needed rather than placeholder values that disappear during input. The primary brand mark is stored as an optimized 256-pixel PNG for its actual interface use.
