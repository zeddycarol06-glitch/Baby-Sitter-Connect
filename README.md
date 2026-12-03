# BabySitter Connect

An on-demand, two-sided childcare marketplace. Parents search and book trusted local babysitters; sitters manage requests, availability, earnings, and verification; admins keep the marketplace safe and healthy.

The frontend is a production-shaped **Next.js App Router** application with a fully typed REST layer, a realistic in-browser **Mock Service Worker (MSW)** backend for exploring every flow without a server, and an optional **Prisma + PostgreSQL + Stripe** backend for running it live.

## Highlights

- **Three role experiences** — parent, babysitter, and admin, each with its own guarded workspace and navigation.
- **End-to-end booking lifecycle** — request → parent pays → sitter accepts → parent confirms → care completed → parent reviews.
- **Trust & safety** — sitter verification uploads, an admin review queue, disputes, refunds, and account suspension.
- **Realistic states everywhere** — loading skeletons, empty states, error boundaries, and retry actions on every data screen.
- **Accessible, mobile-first UI** — keyboard-friendly controls, labelled form fields, visible focus, skip link, and light/dark themes.
- **Mock-first, API-ready** — swap one environment variable to point the same typed client at a real backend.

## Tech stack

| Concern | Choice |
| --- | --- |
| Framework | Next.js 16 (App Router, TypeScript strict) |
| UI | Tailwind CSS v4 + shadcn/ui (Radix primitives) |
| Data fetching | TanStack Query v5 |
| Forms | React Hook Form + Zod |
| Client state | Zustand |
| HTTP | Typed `fetch` wrapper in `src/lib/api` (axios is installed for future use) |
| Mocks | MSW v2 with a mutable in-memory database |
| Database | Prisma 6 + PostgreSQL (live mode) |
| Auth | Email/password with bcrypt + signed JWT session cookie (`jose`) |
| Payments | Stripe Checkout + signed webhooks (live mode) |
| Icons / motion | lucide-react, tw-animate-css |
| Dates / money | date-fns, `Intl.NumberFormat` |
| Quality | ESLint, Prettier, `tsc --noEmit` |

## Getting started

```bash
npm install
cp .env.example .env.local   # Windows: copy .env.example .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

> Node 20+ is recommended. The MSW worker is already checked into `public/mockServiceWorker.js`.

### Demo accounts

All demo users share the password **`password123`**.

| Role | Email |
| --- | --- |
| Parent | `parent@example.com` |
| Babysitter | `maya@example.com` |
| Admin | `admin@example.com` |

The sign-in screen also includes one-click demo buttons. New parent/sitter accounts can be registered from `/register`; registered users live in memory only. New sitters are taken to `/onboarding/sitter-profile` first, where they complete their photo, base location, language, experience, DOB, certifications, and introduction before moving on to verification. Existing sitters can reopen the same guide from **Profile → Setup guide**.

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the dev server (Turbopack) |
| `npm run build` | Production build |
| `npm run start` | Serve the production build |
| `npm run lint` | ESLint across the repo |
| `npm run lint:fix` | Auto-fix lint issues |
| `npm run typecheck` | TypeScript without emitting |
| `npm test` | Run the Vitest suite once |
| `npm run test:watch` | Run Vitest in watch mode |
| `npm run format` | Prettier write |
| `npm run format:check` | Prettier check |
| `npm run msw:init` | Re-generate the MSW worker in `public/` |
| `npm run db:generate` | Generate the Prisma client |
| `npm run db:migrate` | Create/apply a migration in development |
| `npm run db:deploy` | Apply committed migrations in production |
| `npm run db:seed` | Load the demo dataset into PostgreSQL |
| `npm run db:studio` | Open Prisma Studio |

## Environment variables

Mock mode is the default and needs no extra configuration. `.env.example` documents everything:

```env
# Client
NEXT_PUBLIC_API_URL=/api
NEXT_PUBLIC_USE_MOCKS=true          # set "false" for the live backend
NEXT_PUBLIC_APP_URL=http://localhost:3000

# Live mode only
DATABASE_URL=postgresql://USER:PASSWORD@HOST:5432/babysitter_connect?schema=public
AUTH_SECRET=                        # 32+ random characters
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
```

Restart the dev server after changing them.

### Running the live backend

1. Provision PostgreSQL and set `DATABASE_URL`.
2. Set `AUTH_SECRET` to at least 32 random characters. The app refuses to start in production without it.
3. Set `NEXT_PUBLIC_USE_MOCKS=false` and `NEXT_PUBLIC_API_URL=/api`.
4. Apply the schema and seed the demo data:
   ```bash
   npm run db:deploy
   npm run db:seed
   ```
   For local schema changes use `npm run db:migrate` instead of `db:deploy`.
5. Add Stripe test keys and forward webhooks while developing:
   ```bash
   stripe listen --forward-to localhost:3000/api/payments/webhook
   ```
   Put the printed `whsec_...` value in `STRIPE_WEBHOOK_SECRET`.
6. In production, point a Stripe webhook endpoint at `https://your-domain/api/payments/webhook` for
   `checkout.session.completed`, `checkout.session.async_payment_succeeded`,
   `checkout.session.async_payment_failed`, and `checkout.session.expired`.

`GET /api/health` reports app/database status and the active mode. The client sends JSON and expects
JSON; errors use `{ "message": string, "fieldErrors"?: Record<string, string[]> }`.

Endpoints live under `/api` in both modes (MSW intercepts them in mock mode):

- **Auth**: `POST /auth/login`, `POST /auth/register`, `GET /auth/session`, `POST /auth/logout`
- **Sitters**: `GET /sitters`, `GET /sitters/featured`, `GET /sitters/:id`, `GET /sitters/:id/reviews`, `GET /sitters/:id/availability`, `PATCH /sitters/:id/availability`, `GET /sitter/profile`, `PATCH /sitter/profile`, `GET /sitter/summary`
- **Bookings**: `GET /bookings`, `POST /bookings`, `GET /bookings/:id`, `PATCH /bookings/:id/status`, `POST /bookings/:id/confirm`, `POST /bookings/:id/agreement`, `GET /bookings/:id/contact`
- **Payments**: `POST /payments/checkout`, `POST /payments/checkout/confirm`, `POST /payments/webhook`, `GET /payments`, `POST /payments/:id/refund`, `GET /payouts`
- **Parent**: `GET/PATCH /parent/profile`, `GET /parent/summary`, `GET/POST /children`, `PATCH/DELETE /children/:id`
- **Reviews / messages**: `GET/POST /reviews`, `POST /reviews/:id/response`, `GET /conversations`, `GET/POST /conversations/:id/messages`, `POST /conversations/:id/read`
- **Verification**: `GET/POST /verification/documents`, `GET /admin/verification`, `POST /admin/verification/:id/review`
- **Disputes**: `GET/POST /disputes`, `POST /admin/disputes/:id/resolve`
- **Notifications**: `GET /notifications`, `GET /notifications/unread-count`, `PATCH /notifications/:id/read`, `POST /notifications/read-all`
- **Admin**: `GET /admin/overview`, `GET /admin/users`, `PATCH /admin/users/:id/status`, `GET /admin/bookings`, `GET /admin/payments`, `GET /admin/reports`, `GET/PUT /admin/settings`
- **Health**: `GET /health`

## Project structure

```
src/
├─ app/
│  ├─ (public)/            # Marketing, auth, search, public sitter profiles
│  ├─ (parent)/parent/     # Parent workspace (dashboard, bookings, children, …)
│  ├─ (sitter)/sitter/     # Sitter workspace (requests, schedule, earnings, …)
│  ├─ (admin)/admin/       # Admin console (verification, users, disputes, …)
│  ├─ api/auth/            # Mock httpOnly-cookie auth route handlers
│  ├─ layout.tsx           # Fonts, metadata, providers
│  ├─ error.tsx            # Route error boundary
│  ├─ global-error.tsx     # Last-resort error boundary
│  └─ not-found.tsx        # 404
├─ components/
│  ├─ admin/ auth/ bookings/ forms/ layout/ messages/ parent/ search/ sitter/ ui/
│  └─ shared/              # Data table, states, skeletons, badges, dialogs
├─ hooks/                  # TanStack Query hooks per domain
├─ lib/
│  ├─ api/                 # Typed endpoint modules + fetch client
│  ├─ auth/                # Demo users and session helpers
│  ├─ format.ts            # Dates, money, durations
│  └─ navigation.ts        # Role-specific navigation
├─ mocks/                  # MSW handlers, seed data, mutable in-memory DB
├─ schemas/                # Zod schemas for every form
├─ server/                 # Prisma client, auth guards, Stripe, settings, mappers
├─ store/                  # Zustand auth + UI stores
├─ types/                  # Shared domain and API types
└─ proxy.ts                # Auth + role-based routing guard (Next 16 middleware)

prisma/
├─ schema.prisma           # Data model
├─ migrations/             # SQL migrations
└─ seed.ts                 # Demo dataset loaded with `npm run db:seed`
```

## How it works

### Authentication

- `POST /api/auth/login` verifies credentials with bcrypt against PostgreSQL in live mode, or against demo/in-memory users in mock mode.
- Successful sign-in sets a signed, httpOnly `bs_session` JWT cookie (`jose`, 7-day expiry). Passwords are never stored in the cookie.
- `src/proxy.ts` redirects unauthenticated visitors away from role workspaces, blocks cross-role access, and sends signed-in users from auth pages to their dashboard.
- The client `AuthProvider` hydrates the Zustand store from `/api/auth/session`; `RoleGuard` protects client-rendered workspaces and shows a friendly loading state while auth resolves.
- In mock mode the MSW handlers read `x-user-*` headers so every request is scoped to the current actor. Those headers are never sent in live mode; live APIs use the session cookie.

### Booking lifecycle

1. Parent picks a sitter, date, time, children, and address. The booking is created as `pending` with a `pending` payment.
2. **Payment** — in live mode the parent continues to Stripe Checkout, which collects the booking total. A signed webhook (and the return-page reconciliation) marks the payment `paid`, sets `commissionCollectedAt`, creates the conversation, and notifies both parties. In mock mode the test card is charged immediately with the same result. Unpaid bookings stay hidden from sitters.
3. Commission unlocks the confidentiality agreement and the other party's email/phone on the booking detail. Parent and sitter each e-sign; the endpoint rejects signatures before commission is collected.
4. Sitter accepts or declines from their request detail.
5. Once `accepted`, the parent confirms the booking → status `paid`. Confirmation uses the payment already collected, not a new charge.
6. Sitter marks the booking `completed` after care.
7. Parent leaves a 1–5 star review; the sitter can publish one public reply.

Pricing uses the sitter hourly rate × hours, plus an 8% parent service fee. Platform commission (15% default, configurable by admins) is deducted from the sitter subtotal and held with the request payment. Cancelling refunds the collected payment.

### Mock data

`src/mocks/seed.ts` contains 8 sitters, 4 families, children, bookings across every status, payments, payouts, reviews, conversations, verification documents, disputes, and notifications. `src/mocks/db.ts` mutates an in-memory copy, so changes persist while the tab is open and reset on a full reload.

Useful details while exploring:

- Maya Thompson (`maya@example.com`) is fully verified with approved documents.
- Noah Williams has two pending documents in the admin queue.
- Jordan Lee has a rejected government ID with a reviewer note.
- The admin dashboard has an open cancellation-fee dispute and a booking-time dispute.

### Conventions

- Server components render shells/marketing pages; interactive data screens are client components using TanStack Query.
- Live data polls only while the tab is visible: notifications every 10s, booking detail every 15s, and booking lists every 20s. New notifications appear as toasts, update the bell badge, and invalidate the related booking caches.
- Every query surface handles `isPending`, `isError`, and empty results.
- Forms use Zod schemas from `src/schemas` and React Hook Form; server errors are surfaced inline.
- No secrets or API keys are committed. Only `NEXT_PUBLIC_*` variables are used in the browser.
- Money is stored in USD as numbers and formatted through `src/lib/format.ts`.

## Quality checks

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

The project is expected to pass all four before merging. Tests cover pricing and commission math, agreement/contact gating, the agreement and contact cards, and notification live helpers. For a quick manual smoke test (mock mode):

1. Sign in as the parent → browse `/search`, open a sitter, create a booking with the test card, sign the confidentiality agreement, wait for the sitter to accept, confirm the booking, then leave a review.
2. Sign in as the sitter → sign the confidentiality agreement, accept the request, mark it completed, reply to a review, upload a verification document. Contact details appear only after commission is collected.
3. Sign in as the admin → approve the pending document, resolve a dispute, refund a payment, change commission, export a report.

## License

Private demo project. All names, documents, and payment details are fictional.
