# Dairy Farm Management System

Phase 1 MVP for a single village dairy farm. It records kg of milk sold and bought, payments, customer/supplier balances, and outstanding reports. It has no delivery scheduling or online payments.

## Requirements

- Node.js 20.9 or newer
- npm

## Setup

```powershell
Copy-Item .env.example .env
npm.cmd install
npm.cmd run db:setup
npm.cmd run dev
```

Open <http://localhost:3000>. Development uses SQLite. Prisma models are portable to PostgreSQL; switch the Prisma datasource provider and `DATABASE_URL` for a production PostgreSQL deployment.

## Seed logins

- Owner: `owner` / `owner12345`
- Staff: `staff` / `staff12345`

Change these passwords and set a random `SESSION_SECRET` before any non-local deployment. The seed creates ten customers, four suppliers and fourteen days of sales and purchases.

## Environment variables

| Name | Purpose | Default |
| --- | --- | --- |
| `DATABASE_URL` | Prisma connection string | `file:./dev.db` |
| `SESSION_SECRET` | Reserved deployment secret for session hardening | Set a random 32+ character value |
| `APP_TIMEZONE` | Farm business timezone | `Asia/Karachi` |

The app uses HttpOnly opaque session cookies. Currency is configurable in Settings. Quantity is stored as integer grams, rates and monetary amounts as integer minor units. Amounts are rounded to whole currency units according to Settings.

## Commands

- `npm.cmd run dev` — start local app
- `npm.cmd run db:setup` — apply Prisma schema and seed sample data
- `npm.cmd run db:seed` — re-run idempotent sample seed
- `npm.cmd run lint` — lint source
- `npm.cmd run typecheck` — TypeScript check
- `npm.cmd test` — Vitest unit tests
- `npm.cmd run build` — production build

## Role behavior

Owner can manage rate histories and soft delete records. Staff can create entries and can update today's sales and purchases only. All API mutations validate inputs, check roles server-side and write audit records. Customer and supplier balances are computed from openings and non-deleted ledger rows.

## Phase 1 boundaries

The app includes daily customer sales, walk-in sales, customer/supplier payments, purchases, ledgers, settings, dashboard, receivables and payables. Stock, expenses/profit, statements, exports, offline sync, quality pricing, sessions, and reminders are intentionally outside this MVP. See [DECISIONS.md](./DECISIONS.md) for implementation choices.
