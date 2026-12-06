# Dairy Farm Management System: Product Requirements Document (PRD)

**Version:** 1.0 | **Status:** Ready for build | **Unit of milk:** kilogram (kg) | **Currency:** PKR (configurable)

## 1. Overview

A mobile-friendly web application for a single dairy farm to (a) record milk sold to customers who pay daily, weekly, or monthly, (b) record milk bought from suppliers, and (c) always know who owes the farm, whom the farm owes, and the daily milk stock and profit.

**Out of scope:** delivery management (routes, riders, scheduling), online ordering, online payment gateways. All sales happen at the farm or shop.

## 2. Goals and Success Metrics

| Goal | Success measure |
| --- | --- |
| Replace paper register / notebook | 100% of daily sales and purchases entered in the app within 2 weeks of launch |
| Fast daily entry | Recording a day's sales for 50 customers takes under 3 minutes |
| Accurate balances | Every customer and supplier balance can be traced to dated records, with zero unexplained differences |
| Clear dues visibility | Owner can see total receivables and payables in one screen |

## 3. Users and Roles

| Role | Permissions |
| --- | --- |
| **Owner (Admin)** | Everything: prices, customers, suppliers, reports, user management, edit and delete with audit log, backups |
| **Staff** | Enter daily sales, purchases, and payments; view balances. Cannot change rates, delete records, or see profit reports |

## 4. Key Terms and Unit Rules

- **All quantities are in kg**, stored with up to 3 decimal places (for example, 1.250 kg), and displayed with up to 2.
- **All rates are per kg.**
- **Amount = quantity (kg) x rate per kg**, rounded to the nearest whole currency unit (rounding rule configurable).
- Optional setting **"Suppliers deliver in liters"**: if enabled, the purchase screen accepts liters and converts to kg using a configurable density (default 1.03 kg/L). The stored value is always kg.
- **Billing cycle:** daily, weekly, or monthly, set per customer.
- **Balance** = opening balance + total charges - total payments. A positive customer balance means the customer owes the farm. A negative one means the customer has paid in advance.

## 5. Functional Requirements

Priority: **P1** = MVP (must have), **P2** = important, **P3** = later.

### 5.1 Authentication and Users

| ID | Requirement | Priority |
| --- | --- | --- |
| AU-1 | Login with phone/username and password (or PIN) | P1 |
| AU-2 | Two roles: Owner and Staff, with permissions as in Section 3 | P1 |
| AU-3 | Owner can add, disable, and reset staff accounts | P2 |
| AU-4 | Session timeout and logout | P2 |

### 5.2 Customer Management

| ID | Requirement | Priority |
| --- | --- | --- |
| CU-1 | Create, edit, and deactivate customers: name, phone, address (optional), notes | P1 |
| CU-2 | Billing cycle per customer: daily, weekly, or monthly | P1 |
| CU-3 | Default daily quantity in kg (for example, 1.5) and default rate per kg | P1 |
| CU-4 | Custom rate per customer, overriding the farm's standard rate | P1 |
| CU-5 | Opening balance (amount owed or advance) for existing customers | P1 |
| CU-6 | Status: active, paused (temporarily no milk), stopped. Paused customers are skipped in daily entry | P2 |
| CU-7 | Search and filter customers by name, phone, cycle, and status | P1 |
| CU-8 | Customer detail page showing profile, current balance, and ledger (all sales and payments in date order) | P1 |
| CU-9 | Rate history: changing a rate applies from a chosen date forward and never alters past records | P1 |

### 5.3 Daily Sales Entry

| ID | Requirement | Priority |
| --- | --- | --- |
| SA-1 | Daily sheet lists all active customers pre-filled with their default kg for the selected date | P1 |
| SA-2 | Staff edits only exceptions: change kg, set to 0 (no milk), or mark as delivered/collected | P1 |
| SA-3 | Optional two sessions per day (morning and evening), enabled in settings | P2 |
| SA-4 | One-tap "Confirm day" saves all entries. Saved entries can be edited later (logged) | P1 |
| SA-5 | Walk-in / cash sale: record kg, rate, and amount paid immediately, without creating a customer | P1 |
| SA-6 | Add or edit entries for previous dates (backdating), logged in the audit trail | P1 |
| SA-7 | Copy yesterday's quantities as a quick start | P3 |

### 5.4 Billing and Customer Payments

| ID | Requirement | Priority |
| --- | --- | --- |
| BP-1 | Record a payment: date, amount, method (cash, bank transfer, mobile wallet), note | P1 |
| BP-2 | Support partial payments and advance payments (balance goes negative) | P1 |
| BP-3 | Daily-cycle customers: system flags any unpaid amount at end of day | P1 |
| BP-4 | Weekly-cycle customers: statement covers the selected week (configurable start day) | P1 |
| BP-5 | Monthly-cycle customers: statement covers the calendar month | P1 |
| BP-6 | Statement shows: opening balance, daily kg and amounts, payments, closing balance | P2 |
| BP-7 | Statement exportable as PDF and as WhatsApp-ready text (total kg, amount, paid, due) | P2 |
| BP-8 | Payment receipt (PDF or shareable text) | P3 |
| BP-9 | Due reminders by WhatsApp/SMS to customers with outstanding balances | P3 |

### 5.5 Supplier Management

| ID | Requirement | Priority |
| --- | --- | --- |
| SU-1 | Create, edit, and deactivate suppliers: name, phone, village/location, notes | P1 |
| SU-2 | Payment terms: daily, weekly, or monthly | P1 |
| SU-3 | Agreed rate per kg, either fixed or fat-based (see 5.6) | P1 |
| SU-4 | Opening balance (amount the farm owes the supplier, or advance given) | P1 |
| SU-5 | Supplier detail page with profile, balance, and ledger (purchases and payments) | P1 |
| SU-6 | Rate history with effective dates, same rule as CU-9 | P1 |

### 5.6 Milk Purchase Entry

| ID | Requirement | Priority |
| --- | --- | --- |
| PU-1 | Record per supplier per day (and session, if enabled): quantity in kg, rate per kg, and amount | P1 |
| PU-2 | Pre-fill rate from the supplier's current rate. Staff may override with a note | P1 |
| PU-3 | Optional quality fields: fat % and SNF %. Used only if the farm enables quality-based pricing | P2 |
| PU-4 | Fat-based rate: rate = base rate + (fat % - standard fat %) x rate per fat point. Parameters set by Owner in settings | P2 |
| PU-5 | Rejected milk: record rejected kg with a reason. Payable quantity = received - rejected | P2 |
| PU-6 | Backdated entries are allowed and logged | P1 |

### 5.7 Supplier Payments

| ID | Requirement | Priority |
| --- | --- | --- |
| SP-1 | Record a payment to a supplier: date, amount, method, note | P1 |
| SP-2 | Record advances and deductions (for example, loan recovery) as typed adjustments | P2 |
| SP-3 | Periodic supplier statement (daily, weekly, or monthly per terms), exportable as PDF | P2 |

### 5.8 Stock Tracking

| ID | Requirement | Priority |
| --- | --- | --- |
| ST-1 | Daily stock (kg) = opening stock + purchased + own production - sold - wastage | P2 |
| ST-2 | Entry screens for own farm production (kg) and wastage/spoilage (kg, with reason) | P2 |
| ST-3 | Closing stock carries forward as the next day's opening stock. Owner can correct it with a logged adjustment | P2 |
| ST-4 | Flag a mismatch when computed stock is negative or differs from the physical count by more than a configurable threshold (kg) | P3 |

### 5.9 Dashboard and Reports

| ID | Requirement | Priority |
| --- | --- | --- |
| RP-1 | Dashboard (today): kg bought, kg sold, cash received, cash paid, total receivables, total payables | P1 |
| RP-2 | Receivables report: all customers with a balance, sortable by amount and by age of the oldest unpaid day | P1 |
| RP-3 | Payables report: all suppliers with a balance | P1 |
| RP-4 | Daily sales report and daily purchase report (by date range) | P2 |
| RP-5 | Monthly profit summary: sales - purchases - recorded expenses, plus average buy rate and sell rate per kg and margin per kg (Owner only) | P2 |
| RP-6 | Optional expense entries (feed, labor, electricity, and so on) feeding the profit summary | P3 |
| RP-7 | Export any report to Excel/CSV and PDF | P2 |

### 5.9a Settings

| ID | Requirement | Priority |
| --- | --- | --- |
| SE-1 | Farm name, currency, and rounding rule | P1 |
| SE-2 | Standard sell rate per kg and standard buy rate per kg | P1 |
| SE-3 | Enable or disable: two sessions per day, quality-based pricing, liters-to-kg conversion | P2 |
| SE-4 | Week start day and statement format | P2 |

## 6. Business Rules

1. **Charges post to the ledger when the entry is saved.** Balance is never stored as an editable number. It is always calculated from the opening balance plus all sales or purchases minus all payments.
2. **Rates are time-effective.** Each sale or purchase stores the rate used on that date, so changing rates later never changes old amounts.
3. **Edits and deletions are soft.** A deleted record is marked deleted and hidden, never erased. The audit log records user, time, old value, and new value.
4. **Only Owner can delete** sales, purchases, and payments. Staff can only add, and can edit entries on the current day.
5. **No negative kg** on sales or purchases. Zero is allowed (it means no milk that day).
6. **Payments cannot be dated in the future.**
7. **A paused or stopped customer** is excluded from the daily sheet, but their ledger and balance remain.
8. **Daily backup** of all data, automatic, with a manual export available to the Owner.

## 7. Data Model

All tables include `created_at`, `updated_at`, `created_by`, and `is_deleted`.

| Table | Key fields |
| --- | --- |
| **users** | id, name, phone, password\_hash, role (owner/staff), is\_active |
| **customers** | id, name, phone, address, cycle (daily/weekly/monthly), default\_qty\_kg, status, opening\_balance, notes |
| **customer\_rates** | id, customer\_id, rate\_per\_kg, effective\_from |
| **sales** | id, date, session, customer\_id (nullable for walk-in), qty\_kg, rate\_per\_kg, amount, paid\_now, note |
| **customer\_payments** | id, date, customer\_id, amount, method, note |
| **suppliers** | id, name, phone, location, payment\_terms, pricing\_type (fixed/fat\_based), opening\_balance, notes |
| **supplier\_rates** | id, supplier\_id, rate\_per\_kg, base\_fat, rate\_per\_fat\_point, effective\_from |
| **purchases** | id, date, session, supplier\_id, qty\_kg, rejected\_kg, fat\_pct, snf\_pct, rate\_per\_kg, amount, note |
| **supplier\_payments** | id, date, supplier\_id, amount, type (payment/advance/deduction), method, note |
| **production** | id, date, qty\_kg |
| **wastage** | id, date, qty\_kg, reason |
| **stock\_adjustments** | id, date, qty\_kg (+/-), reason |
| **expenses** | id, date, category, amount, note |
| **settings** | key, value |
| **audit\_log** | id, user\_id, table\_name, record\_id, action, old\_value, new\_value, timestamp |

**Calculated values:**

- Customer balance = opening\_balance + SUM(sales.amount) - SUM(customer\_payments.amount) - SUM(sales.paid\_now)
- Supplier balance = opening\_balance + SUM(purchases.amount) - SUM(payments of type payment/advance) - SUM(deductions)

## 8. Screens (Mobile First)

1. **Login**
2. **Dashboard:** today's totals, receivables, payables, quick actions (Daily sales, Add purchase, Add payment)
3. **Daily Sales Sheet:** date picker, customer rows with kg field, confirm button
4. **Walk-in Sale**
5. **Customers list and detail/ledger**, with add/edit form
6. **Add Customer Payment**
7. **Suppliers list and detail/ledger**, with add/edit form
8. **Add Purchase** and **Add Supplier Payment**
9. **Stock:** daily stock view, production and wastage entry
10. **Statements:** choose customer or supplier and period, then preview, PDF, or share
11. **Reports:** receivables, payables, daily summary, monthly profit
12. **Settings and Users** (Owner only)
13. **Audit Log** (Owner only)

## 9. Non-Functional Requirements

| Area | Requirement |
| --- | --- |
| **Platform** | Responsive web app, optimized for phone screens. Installable as a PWA |
| **Connectivity** | Offline-capable daily entry with auto-sync, since village connectivity may be unreliable (P2) |
| **Performance** | Screens load in under 2 seconds on a mid-range phone with 4G. Daily sheet supports 300+ customers |
| **Data safety** | Automatic daily backups, HTTPS, hashed passwords, role-based access |
| **Language** | English at launch. Design text fields and labels for easy addition of Urdu (P3) |
| **Usability** | Large tap targets, numeric keypad for kg and amounts, minimal typing on the daily sheet |
| **Reliability** | No data loss on a failed save. Show clear success and error states |

## 10. Suggested Tech Stack (adjust as you prefer)

- **Frontend:** React or Next.js with Tailwind CSS (PWA enabled)
- **Backend:** Node.js (or Django/Laravel) with a REST API
- **Database:** PostgreSQL (or MySQL). SQLite is acceptable for a single-farm MVP
- **Hosting:** any small VPS or managed platform with automatic backups
- **PDF/Excel export:** server-side libraries for PDF generation and CSV/XLSX

## 11. Milestones

| Phase | Scope | Outcome |
| --- | --- | --- |
| **Phase 1: MVP** | Auth, settings, customers, rates, daily sales, walk-in sales, customer payments, suppliers, purchases, supplier payments, balances, dashboard, receivables and payables reports | Farm can stop using the paper register |
| **Phase 2** | Statements (PDF/WhatsApp text), stock tracking, quality-based pricing, rejected milk, daily/monthly reports, Excel export, offline mode | Full daily operations and billing |
| **Phase 3** | Audit log UI, expenses and profit report, reminders, stock mismatch alerts, Urdu | Polish and automation |

## 12. Acceptance Criteria (MVP)

- [ ] A customer with a default of 1.5 kg at 220 PKR/kg shows 330 PKR per day on the daily sheet without manual entry.
- [ ] Changing the daily kg to 2.25 kg recalculates the amount correctly.
- [ ] A rate change effective from a future date does not alter any earlier sale amount.
- [ ] A partial payment reduces the balance correctly, and an overpayment shows as an advance (negative balance).
- [ ] Customer ledger and supplier ledger each reconcile to their balances (opening + charges - payments).
- [ ] Dashboard receivables equals the sum of all positive customer balances.
- [ ] Staff cannot delete records or change rates. Owner can.
- [ ] All entries can be backdated, and the change is traceable.
- [ ] Paused customers do not appear on the daily sheet.

## 13. Open Questions

1. **Pricing:** Do you pay suppliers a fixed rate per kg, or does it depend on fat/SNF? (Decides whether PU-3 and PU-4 move into the MVP.)
2. **Sessions:** Do you buy and sell milk once a day, or morning and evening separately?
3. **Customer volume:** Roughly how many customers and suppliers do you have? (Sizing and daily sheet layout.)
4. **Staff:** Will anyone besides you enter data?
5. **Reminders:** Do you want WhatsApp-ready text only, or automatic messages later?
6. **Rate structure:** Is the sell rate the same for everyone, or does it vary by customer?
7. **Language:** Should the app be in English only, or also Urdu?
