# ProgrACE Functional Testing Audit

Audit date: 2026-11-09 (Asia/Jakarta)

Repository baseline: `08b0a2d feat(training): add remaining schedule revisions`

Mode: read-only functional evidence audit

## Executive summary

The audit identified 26 functional scenarios from the implemented ProgrACE repository. Twenty-one scenarios had current automated execution evidence: 19 passed and 2 failed. One live Strava scenario was blocked because no isolated external-provider environment was available, and four scenarios had no current end-to-end or manual black-box execution evidence. No historical pass was assigned because the repository contains no durable prior execution log or CI record that can be independently verified.

The automated TypeScript run executed 258 tests: 257 passed and one failed. The local PostgreSQL pgTAP run executed 716 assertions across 27 passing files; one additional file failed during fixture setup before its 12 planned assertions ran. TypeScript compilation and ESLint both passed. These automated test counts are not equivalent to the 26 functional scenarios: multiple low-level assertions support one functional scenario, while a complete browser journey may span several modules and is not demonstrated by unit or database tests alone.

## Audit boundaries and repository state

- No production data was accessed or modified.
- No business logic, application behavior, authentication credential, or schema was changed.
- No deployment, live Strava OAuth operation, push delivery, or research-survey submission was performed.
- Database tests targeted the running local Supabase instance and every SQL test file uses `BEGIN` and `ROLLBACK`.
- A pre-existing uncommitted modification to `supabase/migrations/20261026160000_training_schedule_revision.sql` was present before this audit and was not changed by the audit.
- Only the four requested research evidence files were added.

## Application architecture summary

ProgrACE is a Next.js App Router PWA using TypeScript and React. Supabase provides authentication and PostgreSQL persistence. Database authorization and lifecycle enforcement are implemented using Row Level Security, grants, constraints, triggers, and narrowly scoped RPC functions. Application business rules are organized under `src/features/`; route pages and handlers are under `app/`. Cloudflare/OpenNext is the production runtime, but no production build or deployment was executed during this audit.

The primary persisted workflow is:

```text
Training Prescription
        ↓
Activity Evidence
        ↓
Training Claim
        ↓
Rule-Based Validation
        ↓
Coach Review
        ↓
Athlete Feedback / Training Progress
```

Repository discovery found 32 page routes and 6 route handlers. The central authenticated surfaces include Athlete activities, race goals, training programs, claims, progress, Coach athlete management and validation, Admin user/survey management, Strava integration, reports, and schedule revision.

## Implemented feature inventory

### Implemented and covered by current automated evidence

- Authentication input rules, forced password change, session-route gating, and password administration.
- Role-based and record-scoped authorization through RLS/RPC tests.
- Race goals and race results.
- Training program creation and lifecycle rules.
- Weekly planning, prescriptions, components, publication, and date boundaries.
- XLSX template parsing, full import, and weekly import validation.
- Manual Activity evidence and Activity ownership.
- Claim draft creation, multi-Activity evidence, submission, and immutability.
- Automatic validation, explainable checks, ambiguous-evidence handling, and Coach review.
- Evaluation states, adoption/cancellation boundaries, and dashboard projections.
- Program copy and cancellation workflows.
- Notification, push-domain, survey, PWA policy, and schedule-revision parser/diff rules.

### Implemented but not fully demonstrated end-to-end in this audit

- Real login/registration and callback behavior in a browser.
- Athlete-visible Coach feedback rendering as a complete browser interaction.
- Installed PWA behavior on an actual mobile device.
- Schedule-revision preview persistence and atomic application through the database.
- The complete Prescription-to-feedback workflow in one continuous browser session.

### Environment-dependent or unavailable by design

- Live Strava OAuth and provider synchronization were not executed. Tests use controlled transports and local database fixtures.
- Email confirmation behavior requires environment-specific manual verification.
- Public `/program` and `/calendar` routes are legacy placeholders, not authenticated workflow implementations.
- Automatic inference of Race Results from Strava and a proprietary readiness/compliance score are intentionally unavailable.

## Existing testing infrastructure

| Test layer | Framework/tool | Location | Current inventory | Safe in audit | Current evidence |
|---|---|---|---:|---|---|
| TypeScript unit/domain/component characterization | Node.js `node:test` executed through `tsx` | `src/**/*.test.ts`, `src/**/*.test.tsx` | 62 files, 258 tests | Yes; tests use pure data, fixtures, mocked transports, or source characterization | Executed: 257 pass, 1 fail |
| PostgreSQL integration, RLS, RPC, lifecycle | pgTAP through Supabase CLI | `supabase/tests/database/*.test.sql` | 28 files | Yes; local Supabase only and all files roll back | Executed: 27 files pass; 1 fixture setup failure; 716 assertions pass |
| Demo database hardening | pgTAP/Supabase CLI | `supabase/demo/tests/` | 1 file | Not run; separate demo provisioning state not established | No current execution evidence |
| Static type verification | TypeScript compiler | Whole TypeScript repository | One command | Yes | Passed |
| Lint verification | ESLint | Whole repository | One command | Yes | Passed |
| Browser end-to-end | Playwright/Cypress | Not found | 0 suites | Not available | No evidence |
| CI workflow | GitHub Actions or equivalent repository workflow | `.github/` not found | 0 workflows | Not applicable | No durable CI evidence found |
| Manual black-box evidence | Screenshot plans/manual source | `docs/copyright/` | Planning material only | Not executed in this audit | Not accepted as pass evidence |

## Commands and execution evidence

### EXEC-TS-2026-11-09 — all TypeScript tests

```bash
find src -type f \( -name '*.test.ts' -o -name '*.test.tsx' \) | sort > /tmp/prograce-tests.txt
xargs npx tsx --test < /tmp/prograce-tests.txt
```

Result:

- Tests: 258
- Passed: 257
- Failed: 1
- Duration: approximately 2.96 seconds
- Failed test: `src/lib/build/production-env.test.ts`, “development does not use the production build guard or overwrite .env.local”.
- Cause observed: the test still expects the removed source pattern `!process.argv.includes("lint")`; current `next.config.ts` gates validation using `PHASE_PRODUCTION_BUILD`.

This failure is a characterization-test/configuration-contract mismatch. It was not repaired because the task forbids fixes.

### EXEC-DB-2026-11-09 — local PostgreSQL pgTAP suite

```bash
npx supabase test db supabase/tests/database
```

Result:

- Files discovered/executed: 28
- Passing files: 27
- Failing files: 1
- Executed pgTAP assertions reported: 716
- Failing file: `supabase/tests/database/milestone_13_running_analytics.test.sql`
- Twelve planned assertions in that file did not run.

The failure occurs during fixture creation at line 66. The fixture defines the week as `date_trunc('week', current_date)` through `current_date`, then inserts a Prescription dated `current_date - 1`. On a Monday, that Prescription falls before the week start and correctly triggers the production invariant: `Training prescription date must be within its training week`. The result is a date-dependent fixture defect; it prevents current database-level evidence for the integrated running-analytics scenario.

### EXEC-TSC-2026-11-09 — TypeScript compiler

```bash
npm run typecheck
```

Result: PASS, exit code 0.

### EXEC-LINT-2026-11-09 — ESLint

```bash
npm run lint
```

Result: PASS, exit code 0.

### Commands intentionally not executed

- Production or Cloudflare builds: not required to establish the functional evidence and may require production-specific environment configuration.
- Deployment/upload commands: explicitly prohibited.
- Live Strava OAuth/synchronization: no isolated provider account/environment was established.
- Demo provisioning and survey submission: would create or mutate application data and were outside the audit scope.

## Functional result totals

| Classification | Scenarios |
|---|---:|
| PASS | 19 |
| FAIL | 2 |
| BLOCKED | 1 |
| NOT TESTED | 4 |
| HISTORICAL PASS | 0 |
| **Total identified** | **26** |
| **Actually executed (PASS + FAIL)** | **21** |

The detailed mapping is maintained in `functional-testing-matrix.md` and `functional-testing-summary.csv`.

## Major findings

1. The central Claim and Validation workflow has strong current database evidence. Claim submission, evidence immutability, automatic validation outcomes, explainable validation checks, Coach scoping, review provenance, idempotent review, and RLS controls all passed locally.
2. Automated validation explicitly preserves uncertainty. Interval, tempo, composite, missing, and incompatible evidence is represented as `NEEDS_REVIEW`, `NOT_EVALUABLE`, or partial evidence rather than fabricated certainty.
3. Authorization is tested at both domain and database boundaries, including cross-athlete and cross-Coach isolation.
4. The TypeScript running-analytics domain tests passed, but the corresponding database integration file failed before its assertions because of a weekday-dependent fixture. Training Progress therefore remains FAIL at the integrated scenario level for this audit.
5. No browser E2E suite exists. Successful unit and pgTAP evidence does not demonstrate that an entire user-facing workflow renders and submits correctly in a real browser.
6. No verifiable historical CI/test log was found. Prior statements that the application was tested were not converted into `HISTORICAL PASS` classifications.

## Evidence gaps and limitations

- Mocked Strava transport tests verify request construction, normalization, error handling, token security, rate/concurrency rules, and local database contracts; they do not establish that the live Strava service accepted a real OAuth connection or returned Activities during this audit.
- Browser-specific PWA install, service-worker update, standalone zoom lock, mobile layout, notification permission, and push delivery require real-device/manual testing.
- Athlete-visible feedback is supported by schema/query implementation, but no current browser test proves the final rendered feedback journey.
- The schedule-revision parser/diff unit tests passed, but no dedicated pgTAP integration file was found for preview creation and apply operations.
- The working tree contained a pre-existing migration edit. It was excluded from the audit changes and is not evidence of a deployed schema state.
- The failed production-build characterization test means the repository's intended development/build guard contract must be reconciled before claiming a fully passing automated suite.

## Recommended follow-up actions

1. Repair the date-dependent M13 fixture using a date guaranteed to remain inside the generated week, then rerun the full local pgTAP suite.
2. Reconcile the build-guard characterization test with the current `PHASE_PRODUCTION_BUILD` implementation, without weakening secret/environment protections.
3. Propose a separate Playwright suite for the central Athlete–Coach browser journey before implementation: login, published Prescription, Activity selection, Claim submission, validation, Coach review, and Athlete feedback.
4. Execute a documented manual device matrix for installed PWA behavior and a controlled isolated Strava account.
5. Store future CI outputs or signed test reports as durable research evidence so later audits can distinguish current from historical passes.

## Final verification

- Production data modified: **No**.
- Business logic changed: **No**.
- Database schema changed: **No**.
- Deployment performed: **No**.
- Every PASS has current automated execution evidence: **Yes**.
- Unsupported or unexecuted scenarios are explicitly marked: **Yes**.
- Summary totals match the matrix and CSV: **Yes**.
