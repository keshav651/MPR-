# MSME Technology Centre, Sitarganj — MPR Management Portal

Production web application replacing manual Excel entry for the Monthly Progress Report (MPR), built with Next.js App Router, React, TypeScript, Tailwind CSS, PostgreSQL, Prisma ORM, ExcelJS, decimal.js, and Zod.

## Credentials (Single-User Official Portal)

- **Username:** `admin` (configurable via `.env` `ADMIN_USERNAME`)
- **Password:** `MprAdmin@2026` (configurable via `.env` `ADMIN_PASSWORD`)

Re-run `npm run db:seed` after changing `.env` credentials.

## Quick Start

1. Ensure PostgreSQL is running (configured in `.env` `DATABASE_URL`):
   - Portable PostgreSQL 16 data cluster is initialized at `C:\Users\CAD4\.postgres16\data`.
   - Or run `powershell -ExecutionPolicy Bypass -File .\start-portal.ps1` to start PostgreSQL + the Next.js production server on `http://localhost:3000`.
2. Push schema & seed database (already executed during setup):
   ```bash
   npx prisma db push
   npm run db:seed
   ```
3. Run development or production server:
   ```bash
   npm run build
   npm run start
   ```
4. Run unit & export tests:
   ```bash
   npm test
   ```

## Calculation Engine & Template Corrections

All formulas are centralized in `src/lib/mpr/calculator.ts` using `decimal.js` and `src/lib/mpr/schemas.ts`:

1. **No Hardcoded Cumulatives:** `Cumulative = Previous Month Closing + During the Month`. April automatically resets cumulative balances to `0` for the new Financial Year (April–March).
2. **Production Double-Counting Fixed:** `Production` (Cash & Accrual) aggregates `(a) Tooling + (b) Other Job Work` automatically, and `Total Income` sums `Training + Production + Consultancy + Misc + Testing` without double-counting child rows.
3. **Accrual Total Fixed:** Includes `Testing/Calibration/Services` (omitted in original template formula `F20`).
4. **Excess Income & % Recovery Fixed:** Calculated dynamically (`Total Income - Expenditure` and `(Total Income / Expenditure) * 100`), fixing the hardcoded `-18.18` error in `F23` (correct: `-18.10` for `7.99 - 26.09`).
5. **Financial & Physical `% w.r.t. Target` Populated:** Safely handles `target = 0` without `#DIV/0!`.
6. **Training & Bifurcations Reconciled:** `Total(a+b+c) No. of trainees` includes Long Term + Short Term + Others; Education bifurcation sums all 10 qualification rows including PG Non-Tech, PG Tech, and Ph.D./M.Phil.
7. **Budget Totals Fixed:** Calculates Total Budget Amount, Utilization (During & Cumulative), and Balance (`Amount - Cumulative Utilization`).
8. **Excel Export Cleanliness:** Uses `templates/mpr-template.xlsx` preserving layout, borders, merges, widths, and heights while removing all scratch/helper columns (`J–U`) and fixing duplicated section labels/typos.
