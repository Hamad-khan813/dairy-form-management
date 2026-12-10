# Dairy Farm Management System

Phase 1 MVP for a single village dairy farm. It records kg of milk sold and bought, payments, customer/supplier balances, and outstanding reports. It has no delivery scheduling or online payments.

## Requirements

- Node.js 20.9 or newer
- npm

## Setup

```powershell
Copy-Item .env.example .env
npm.cmd install
npm.cmd run db:push
npm.cmd run db:seed
npm.cmd run dev
```

Open <http://localhost:3000>. The app uses the Supabase PostgreSQL database through Prisma. Set `DATABASE_URL` to the Supabase transaction-pooler URL (port `6543`) and `DIRECT_URL` to the session-pooler URL (port `5432`) before running database commands. Get both connection strings from Supabase's Connect dialog and keep them in the ignored `.env` file. The direct database endpoint may be IPv6-only and unreachable from IPv4-only networks. The project URL and publishable API key are not PostgreSQL credentials and are not used by Prisma.

### Migrate existing SQLite data

The original local database is `prisma/dev.db`. To preserve its users, settings, customers, suppliers, ledger records, and audit history:

1. Keep that file in place and set `LEGACY_DATABASE_URL="file:../dev.db"` in `.env`.
2. Set the Supabase `DATABASE_URL` and `DIRECT_URL` values in `.env`.
3. Run `npm.cmd run db:push`, then `npm.cmd run db:migrate:sqlite`.

Stop the app while migrating. The migration refuses to write if any of the app's tables in Supabase already contain records. It preserves record IDs and invalidates existing login sessions, so users must sign in again. For a new, empty farm instead, run `npm.cmd run db:setup` to create the schema and seed sample records.

## Seed logins

- Owner: `owner` / `owner12345`
- Staff: `staff` / `staff12345`

Change these passwords and set a random `SESSION_SECRET` before any non-local deployment. The seed creates ten customers, four suppliers and fourteen days of sales and purchases.

## Environment variables

| Name | Purpose | Default |
| --- | --- | --- |
| `DATABASE_URL` | Supabase PostgreSQL transaction-pooler URL for Prisma | Set in `.env` |
| `DIRECT_URL` | Supabase session-pooler URL for Prisma schema commands | Set in `.env` |
| `LEGACY_DATABASE_URL` | SQLite source used by the one-time migration | `file:../dev.db` |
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
