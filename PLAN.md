# Dairy Farm Management System — MVP Plan

## Initial structure

- `app/`: Next.js App Router pages and API route adapters
- `components/`: mobile-first shared UI
- `lib/`: Prisma client, auth, validation, services, utilities
- `prisma/`: SQLite schema and deterministic seed
- `tests/`: Vitest service/unit tests
- Root configuration: TypeScript, Tailwind, lint, Vitest, PWA assets, README and decisions

## Implementation sequence

1. Schema and seed: model users, settings, customers/rate history, sales, customer payments, suppliers/rate history, purchases, supplier payments and audit records. Seed owner/staff, ten customers, four suppliers and fourteen days of activity.
2. Auth and roles: hashed credentials, signed session cookie, server-side authorization helpers.
3. Settings: farm name, currency, rounding, standard sell/buy rates.
4. Customers and rates: CRUD, filters/search, ledger, effective-dated rates.
5. Suppliers and rates: CRUD, ledger, effective-dated rates.
6. Balance service and tests: integer minor-unit calculations, rate lookup and rounding behavior.
7. Daily sales: date selection, active customer defaults, exception steppers/no-milk, confirm day, walk-in sale.
8. Payments: customer and supplier payment recording with validation and audit; unpaid daily flag.
9. Purchases: dated quantity/rate entry and optional override note.
10. Dashboard: daily totals and computed receivables/payables.
11. Reports: sortable receivables/oldest unpaid date and payables.
12. Documentation and final review: setup, env, seed, test instructions, limitations and acceptance coverage.

## Verification and commits

At each step run lint, type-check and unit tests, repair failures before proceeding, then commit the completed step with a clear message. Finish with the acceptance scenarios and a clean working tree. This plan was written before implementation began; framework tooling, dependency availability and migration behavior may adjust details while preserving the sequence and Phase 1 boundaries.
