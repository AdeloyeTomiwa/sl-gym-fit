# Frontend

React + Vite + TypeScript, Tailwind CSS, React Router, React hooks, and native fetch. Forms use controlled inputs and plain validation. See [bootcamp scope](../BOOTCAMP_ALIGNMENT.md).
See the [root README](../README.md) for full setup and verification.

From this directory:

```sh
npm ci
npm run dev
npm run build
npm run lint
npm run format:check
```

The development server uses http://localhost:5173 with strict port selection.
Requests under `/api` proxy to http://127.0.0.1:5000. The API client defaults to
`/api/v1`; copy `.env.example` to `.env` only if a local override is needed.

The administration overview, member roster and billing trend use the live Flask/MySQL reporting API. Legacy lead registration remains local-only. Starting the Vite shell does not require Flask, MySQL, or Redis, but integrated screens need the backend and its services; see `../PROJECT_STATUS.md`.

## Shared UI

Public pages use `/` and `/register`; the account dashboard is `/dashboard` and the super-admin administration dashboard is `/operations`. Login and recovery screens call the real authentication API. Reusable UI components remain internal implementation modules and are covered by the frontend component tests.
