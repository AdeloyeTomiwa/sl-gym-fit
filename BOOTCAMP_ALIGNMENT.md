# Bootcamp implementation scope

Reviewed 2026-09-23 against the [Moat Academy course outline](https://moatacademy.com/pages/courses) and [official programme page](https://moatacademy.com/). This is the user's requested scope amendment to the original PRD and technical plans. It governs future bricks where those documents conflict.

The public outline is a curriculum, not a project marking rubric. Absence of a library does not establish that it is prohibited. Cohort-specific instructor requirements, if supplied, take precedence. The submission scope below is our project decision, not an Academy-issued feature list.

## Curriculum mapping

| Published topic | Gym application evidence / intended work |
| --- | --- |
| Semantic HTML, CSS layout, accessibility, responsive design, Tailwind | Existing reusable UI and public/member/admin layouts; browser acceptance pending |
| JavaScript modules, events, async/await, fetch | Plain validation functions, form event handlers and native API request helper |
| React components, hooks, routing, state and API integration | React Router and useState/useEffect; replace demo data with Flask requests in the next feature bricks |
| Python OOP, Flask, MVC and REST | Flask controllers/routes, model layer and cohesive business services; API under /api/v1 |
| SQL design, normalization, backend integration | Existing MySQL schema, foreign keys and migrations; explain joins and constraints in submission documentation |
| Git/GitHub, deployment, quality assurance, Agile | Incremental tested bricks, setup/deployment instructions and milestone log; Git initialization still pending |

MySQL is also named on the official programme page. Python/Flask is our backend track; we do not need to implement PHP/Laravel or add MongoDB simply because the course presents them too.

## Corrections applied

- Replaced TanStack Query with React state/effect loading. There is no global query provider or query cache requirement. Each mounted overview loads its data; cross-screen caching is intentionally deferred.
- Replaced the unused Axios client with native fetch, including failed-response handling, request headers and a default timeout. Overview now uses the implemented database-backed reporting API; the obsolete mock overview path was removed.
- Replaced React Hook Form/Zod with React controlled inputs and ordinary JavaScript validation. Validation feedback and confirmation remain tested. This lead form still does not save an account.
- Removed these five library dependencies and updated the npm lockfile.
- Paused the broad production roadmap in favour of the submission sequence below. Previously implemented schema and data are preserved.

## Supporting tools versus taught requirements

React, Tailwind, Flask and SQL remain the core. Existing TypeScript, Vite, React Router, SQLAlchemy/Alembic, JWT/password hashing, pytest/Vitest, linting and formatting are implementation/support choices, not claims about named syllabus lessons. TypeScript was expressly requested in the original foundation phase and remains for existing type checks; avoid advanced type machinery and explain runtime logic in ordinary JavaScript terms. Do not introduce more frameworks or infrastructure without a concrete submission need.

Docker is an optional local setup convenience; MySQL can run locally without it. Redis/RQ, background jobs and cache optimisation are outside the required submission path. Existing Redis integration is retained, but do not add new core workflow dependencies on it. A missing Redis service must not become a reason to postpone ordinary CRUD development. Existing legacy Next.js code in apps/web is reference only; do not extend it or present it as the submitted application.

## Submission sequence

The instructor's Python packaging requirements supplied on 2026-09-23 are recorded in `SUBMISSION.md`: use phpMyAdmin for MySQL administration and the final SQL export; package the project and dump in a folder named after the student, include current requirements, omit virtual environments and email credentials, then ZIP for Google Drive delivery. Follow these concrete requirements over earlier inferred submission guidance.

1. Secure registration/login/logout, member/admin access and server-side ownership checks. Fix public privileged-role selection and payment reference access before presenting protected flows.
2. Branches, membership plans and member records: validated CRUD, MySQL persistence, React forms, loading/error/empty states.
3. Membership enrolment and member dashboard with actual API data. Demonstrate joins between users, plans and memberships.
4. Simple class bookings and attendance if core membership journeys are working. Prevent duplicates and validate capacity/status in Flask.
5. Payment records and receipts. Treat live gateway integration as an extension; existing gateway code is retained and must continue server-side verification if used. Never fabricate paid status from browser input.
6. Submission polish: responsive browser verification, negative-path tests, seed/demo instructions, ER diagram, API documentation, Git history and deployment/demo walkthrough.

Personal training scheduling, guest passes, membership freezes, advanced permission administration, automated notifications, promotions, multi-branch access rules and advanced analytics are deferred extensions. Their existing database tables are not evidence that their workflows are complete. Preserve them without expanding them ahead of the core submission journey.

## Rules for every future brick

- State the curriculum topic and visible user outcome before implementation.
- Prefer components, hooks, ordinary functions, fetch and clear Flask/SQL code over additional abstractions.
- Keep validation, authorization, pricing and business rules on the backend; client validation is feedback only.
- Implement one understandable end-to-end journey, test it, document how it works, and update PROJECT_STATUS.md with actual evidence.
- Distinguish mock screens, implemented APIs and verified integrations. Do not describe the app as submission-ready until its real core journeys and browser checks pass.
