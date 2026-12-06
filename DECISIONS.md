# Decisions

- Use the required Next.js App Router, TypeScript, Tailwind, Prisma and SQLite stack; keep schema types compatible with PostgreSQL and avoid SQLite-only business logic.
- Store currency as integer minor units (PKR paisa by default), with configured display currency. Amount rounding occurs to a whole currency unit per the PRD's explicit rounding statement, then is represented in minor units. Provide nearest, floor and ceiling rounding settings.
- Store kg as integer grams for exact 3-decimal quantities; accept decimal kg at the UI/API boundary and reject negative quantities.
- Use a single daily session because two sessions are P2. Uniqueness is one customer sale per date and one supplier purchase per date for Phase 1.
- Do not implement liters conversion, quality pricing, rejected milk, stock, expenses, statements, exports, reminders, offline sync, or audit UI; these are outside Phase 1.
- Use owner/staff seed credentials documented in README; require password change operationally before deployment.
- For walk-in cash sales, persist a sale with no customer and paid_now equal to its amount, so it is included in sales totals but not customer receivables.
- Customer/supplier opening balances are integer minor units and are adjusted only through Owner-managed profile edits; such edits are audited.
- Supplier deductions reduce payable balances; advances and payments also reduce them, per PRD.
- Daily unpaid flag means the daily customer's dated sale has a positive amount remaining after paid_now and customer payments recorded on that same date.
- Oldest unpaid day is the earliest dated customer charge with a remaining positive unpaid amount; payment allocation is FIFO by date for this report metric only.
- All timestamps are UTC; business dates are calendar dates in the farm's configured timezone (default Asia/Karachi).
- Authentication uses bcrypt password hashes and opaque random session tokens stored hashed in the database; session cookies are HttpOnly, SameSite=Lax, and secure in production.
- Audit log records JSON snapshots for creates, updates, and soft deletes, including actor and timestamp. No hard delete endpoint is exposed.
- The PRD requests a PWA; provide manifest and install metadata, without offline data synchronization (P2).
- Because the project directory is empty apart from the PRD, initialize a new app rather than adapting an existing codebase.
- Dependency installation could not complete in this environment: the approved npm install stalled on registry metadata retrieval, before producing package-lock.json or local binaries. Runtime validation must be completed when the registry is responsive.
