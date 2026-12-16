# ProgrACE Black-Box Functional Testing Using Error Guessing

## 1. Testing objective and method

This assessment evaluates how the implemented ProgrACE application handles
invalid inputs, unauthorized operations, inconsistent training evidence, and
incomplete activity data. The testing method is **error guessing**: likely
failure conditions were derived from the implemented feature boundaries and
business rules, then exercised through existing application tests, public
database/RPC boundaries, and direct input-schema probes.

The assessment supports the proposed article:

> *ProgrACE: Evidence-Based Training Management for Athlete–Coach Collaboration*

This is an evidence-bounded report. A scenario is marked `PASS` only when the
invalid condition was executed and the observed behavior matched the confirmed
rule. Source inspection alone is not reported as execution evidence. The test
does not establish that ProgrACE is error-free.

## 2. Scope and safety controls

- Repository inspected: `/Users/jayidoans/GIT-Projects/progr-ace`
- Branch: `main`
- Tested commit: `08b0a2d7bb9e37482cabe17248c252aca8caba36`
- Test date: 23 November 2026 (Asia/Jakarta)
- Application stack: Next.js 15, TypeScript, Supabase PostgreSQL/Auth/RLS,
  OpenNext/Cloudflare Workers, Strava integration
- Database target: local Supabase only
- Database fixtures: synthetic test users and records inside pgTAP
  transactions; each test file ends with `rollback`
- Production data: not accessed or modified
- Deployment: not performed
- Product code and business logic: not modified

Pre-existing working-tree changes were present before this task:

- modified `supabase/migrations/20261026160000_training_schedule_revision.sql`
- untracked `docs/research/functional-testing/`

They were preserved and were not changed by this task.

## 3. Status definitions

| Status | Meaning |
|---|---|
| PASS | Scenario was executed; observed behavior matched the confirmed expected behavior. |
| FAIL | Scenario was executed; observed behavior differed from the confirmed expected behavior. |
| BLOCKED | Execution was attempted but could not be completed because of an environmental or infrastructure blocker. |
| NOT TESTED | Scenario was not executed; source inspection may define expected behavior, but no execution claim is made. |

## 4. Feature and business-rule inspection

### 4.1 Authentication and authorization

- Login input requires a syntactically valid email and a non-empty password.
- Authentication failure is converted to the generic message `Invalid email or
  password.`; provider details are not displayed.
- An unauthenticated protected-route request redirects to login.
- `next` navigation accepts only an internal path beginning with one slash; it
  rejects protocol-relative paths and backslashes.
- Authorization is enforced through authenticated server contexts, trusted
  RPCs, table/column grants, and forced RLS. Active UI mode is not the source of
  authorization.
- Evidence: `src/features/auth/actions.ts:14-17`,
  `src/features/auth/actions.ts:46-77`,
  `src/features/auth/session.ts:41-61`.

### 4.2 Training program management

- An Athlete cannot create a Training Program through the Coach-owned domain.
- An Athlete sees only their Published Program; Draft and unrelated Athlete
  programs remain hidden.
- Duplicate week identity is rejected.
- Training menu values are constrained; `REST` is represented by the absence of
  a prescription row, not a prescription menu value.
- Training import confirmation is atomic and idempotent. Invalid import content
  must not leave a partial Program.
- Evidence: `supabase/tests/database/milestone_3_training.test.sql:29-59`,
  `supabase/tests/database/milestone_3_training.test.sql:74-104`,
  `supabase/tests/database/milestone_3_training.test.sql:109-130`.

### 4.3 Training session configuration

- A week must begin on Monday, end on Sunday, and span exactly six elapsed days.
- Week number is a positive integer with a maximum of 52.
- Session title contains 2–160 trimmed characters.
- Each planned session requires 1–20 components.
- Component sequence is a positive integer with a maximum of 20.
- Numeric component targets are positive integers; pace minimum cannot exceed
  pace maximum.
- A component must contain at least one meaningful detail: distance, duration,
  repetitions, per-repetition distance, recovery, pace, or instruction.
- Evidence: `src/features/training/schemas.ts:5-18`,
  `src/features/training/schemas.ts:28-40`,
  `src/features/training/schemas.ts:42-109`,
  `src/features/training/schemas.ts:116-133`.

### 4.4 Strava activity synchronization

- OAuth callback, token, and provider payloads are schema-validated.
- OAuth state is one-time, user-bound, and expiry-bound.
- Browser-authenticated users cannot invoke privileged synchronization RPCs or
  forge `STRAVA` evidence rows.
- Synchronization uses a lease. A concurrent attempt receives `BUSY`.
- Duplicate provider activity IDs are idempotent.
- Submitted evidence remains locked against provider changes.
- Athlete-authored RPE and notes survive provider refreshes.
- A cross-Athlete provider import is rejected.
- Rate-limited or failed synchronization does not advance the cursor.
- Evidence: `src/features/strava/schemas.ts:3-35`,
  `supabase/tests/database/milestone_7_strava_oauth.test.sql:55-80`,
  `supabase/tests/database/milestone_8_strava_activity_sync.test.sql:74-115`,
  `supabase/tests/database/milestone_8_strava_activity_sync.test.sql:117-234`.

### 4.5 Manual activity recording

- Activity name contains 2–160 trimmed characters.
- Sport type must be from the supported enum.
- Browser-local time is converted using a bounded timezone offset.
- Running requires distance or duration.
- Distance and duration are non-negative and bounded.
- Heart-rate values are positive and at most 300 bpm; maximum heart rate cannot
  be lower than average heart rate.
- RPE is optional but, when present, is an integer from 1 to 10.
- Notes are optional and limited to 4,000 characters.
- An Athlete can create/update/delete only their own manual activities. Provider
  fields cannot be supplied by ordinary clients.
- Evidence: `src/features/activities/schemas.ts:10-68`,
  `src/features/activities/actions.ts:57-90`,
  `supabase/tests/database/milestone_4_activities.test.sql:25-88`.

### 4.6 Training claim submission

- A claim draft requires 1–20 distinct Activity IDs at the application schema
  boundary.
- The authoritative Athlete is derived from the authenticated user.
- An Athlete cannot claim another Athlete's prescription or unpublished Program.
- An Activity cannot be duplicated inside a claim or reused in another active
  claim.
- Only one claim may exist per prescription.
- A zero-evidence draft cannot be submitted.
- After submission, the claim, evidence links, submitted activities, and
  prescription evidence context are protected from mutation.
- Claim lifecycle remains `DRAFT` or `SUBMITTED`; validation outcome is stored
  separately.
- Evidence: `src/features/claims/schemas.ts:3-28`,
  `supabase/tests/database/milestone_5_training_claims.test.sql:92-193`,
  `supabase/tests/database/milestone_5_training_claims.test.sql:195-283`.

### 4.7 Rule-based validation

- Simple measurable distance, duration, or pace can be automatically evaluated.
- Multiple Activities can be aggregated for a single claim.
- Short evidence can be classified `PARTIAL`.
- Alternative/incompatible sport evidence is not automatically rejected; it is
  classified `NEEDS_REVIEW` for human judgment.
- Interval, tempo-segment, and composite-component structure are not fabricated
  from whole-activity totals. Insufficient structure is explicitly
  `NOT_EVALUABLE`, producing `NEEDS_REVIEW`.
- The automatic result remains preserved after Coach review.
- Evidence: `supabase/tests/database/milestone_6_validation.test.sql:160-182`,
  `supabase/migrations/20260915130000_implement_training_validation.sql:161-466`.

### 4.8 Coach review and feedback

- Only an authorized Program Coach or appropriately authorized Admin can review
  a claim or save weekly/activity feedback.
- Another Coach cannot inspect or review a different Coach's Program.
- Coach outcomes are `VERIFIED`, `PARTIAL`, or `REJECTED`.
- `PARTIAL` and `REJECTED` require a reviewer note.
- Automatically resolved claims do not accept an unnecessary Coach override.
- Week fulfilment rating is an integer from 0 to 10.
- Future weeks cannot be reviewed or commented on.
- Direct table mutation is denied; trusted RPCs derive reviewer identity from
  `auth.uid()`.
- Evidence: `src/features/validation/schemas.ts:5-24`,
  `src/features/training-review/schemas.ts:3-19`,
  `supabase/tests/database/milestone_6_validation.test.sql:184-230`,
  `supabase/tests/database/coach_weekly_training_review.test.sql:64-108`.

## 5. Execution evidence ledger

| Evidence ID | Execution | Result |
|---|---|---|
| E-APP-TRAINING | `npm run test:training` | PASS: 17 passed, 0 failed |
| E-APP-ACTIVITY | `npm run test:activities` | PASS: 18 passed, 0 failed |
| E-APP-VALIDATION | `npm run test:validation` | PASS: 4 passed, 0 failed |
| E-APP-STRAVA | `npm run test:strava` | PASS: 32 passed, 0 failed |
| E-APP-FOCUSED | `npx tsx --test src/features/training-review/schemas.test.ts src/features/auth/*.test.ts src/features/claims/candidates.test.ts` | PASS: 17 passed, 0 failed |
| E-DB-FOCUSED | `npx supabase test db --local` with seven selected domain test files | PASS: 7 files, 285 pgTAP assertions, 0 failed |
| E-SCHEMA-PROBE | Direct `safeParse` probes for seven invalid boundary inputs | PASS: all seven inputs rejected (`accepted=false`) |

The seven pgTAP files were:

1. `milestone_3_training.test.sql`
2. `milestone_4_activities.test.sql`
3. `milestone_5_training_claims.test.sql`
4. `milestone_6_validation.test.sql`
5. `milestone_7_strava_oauth.test.sql`
6. `milestone_8_strava_activity_sync.test.sql`
7. `coach_weekly_training_review.test.sql`

The automated suites contributed 373 passing assertions/tests in total
(88 application tests and 285 pgTAP assertions). Seven additional direct schema
probes were executed. These counts describe supporting evidence, not independent
research scenarios.

## 6. Error-guessing scenarios and observed results

| Test ID | Feature | Invalid or unexpected input | Expected behavior | Actual observed behavior | Method | Status | Evidence |
|---|---|---|---|---|---|---|---|
| EG-001 | Authentication | Incorrect email/password | Reject login and show generic error without provider detail | Not executed against a local browser/auth endpoint; source specifies `Invalid email or password.` | Source inspection only | NOT TESTED | `src/features/auth/actions.ts:59-77` |
| EG-002 | Program authorization | Athlete attempts Coach-owned Program creation | Database denies creation | Authenticated Athlete insert raised an error | Local pgTAP | PASS | E-DB-FOCUSED; `milestone_3_training.test.sql:33-44` |
| EG-003 | Program visibility | Athlete requests Draft or another Athlete's Program | Return no unauthorized Program rows | Draft and unrelated Program were hidden; Athlete saw only own Published Program | Local pgTAP | PASS | E-DB-FOCUSED; `milestone_3_training.test.sql:93-104` |
| EG-004 | Week configuration | Week starts Tuesday and does not match Monday–Sunday contract | Input validation rejects week | `addWeekSchema.safeParse` returned `accepted=false` | Direct schema probe | PASS | E-SCHEMA-PROBE; `training/schemas.ts:28-40` |
| EG-005 | Week configuration | Duplicate week for same Program/week identity | Database rejects duplicate | Duplicate insert raised an error | Local pgTAP | PASS | E-DB-FOCUSED; `milestone_3_training.test.sql:50-59` |
| EG-006 | Session configuration | Unsupported `REST` prescription or negative/empty component targets | Reject invalid prescription/component | `REST`, negative values, and component without details were rejected | pgTAP plus schema probe | PASS | E-DB-FOCUSED; E-SCHEMA-PROBE; `milestone_3_training.test.sql:74-91` |
| EG-007 | XLSX import | Non-XLSX, invalid date/menu/header, formula, ambiguous/negative value, or unsafe/oversized content | Reject before confirmation; do not execute formulas or guess values | All corresponding training-import tests passed; failed atomic import left no partial Program | Application tests plus pgTAP | PASS | E-APP-TRAINING; E-DB-FOCUSED; `milestone_3_training.test.sql:109-127` |
| EG-008 | Manual Activity | Running Activity has neither distance nor duration | Reject Activity | `activityFormSchema.safeParse` returned `accepted=false` | Direct schema probe | PASS | E-SCHEMA-PROBE; `activities/schemas.ts:47-59` |
| EG-009 | Manual Activity | Maximum HR below average HR; negative metrics; RPE outside 1–10 | Reject malformed values | HR-order probe was rejected; pgTAP rejected negative distance/duration and RPE 0/11 | Schema probe plus pgTAP | PASS | E-SCHEMA-PROBE; E-DB-FOCUSED; `milestone_4_activities.test.sql:66-77` |
| EG-010 | Strava evidence | Browser tries to insert forged `STRAVA` Activity | Deny provider-field forgery | Browser-authenticated insert raised an error | Local pgTAP | PASS | E-DB-FOCUSED; `milestone_8_strava_activity_sync.test.sql:84-100` |
| EG-011 | Strava transport | Malformed provider response, malformed JSON, or unsafe optional metric | Reject safely without accepting partial provider data | Transport/schema tests rejected malformed responses and provider failures through typed errors | Application tests | PASS | E-APP-STRAVA |
| EG-012 | Strava sync | Concurrent, duplicate, or third same-hour sync | Return `BUSY`, remain idempotent, or return `RATE_LIMITED` as applicable | Concurrent lease was `BUSY`; duplicate provider ID remained one row; third attempt was `RATE_LIMITED` | Local pgTAP | PASS | E-DB-FOCUSED; `milestone_8_strava_activity_sync.test.sql:103-115`, `:160-172`, `:244-277` |
| EG-013 | Strava isolation | Provider payload attempts to overwrite another Athlete's external Activity | Reject cross-Athlete import and preserve owner data | Cross-Athlete completion raised an error; failed sync did not advance the successful cursor | Local pgTAP | PASS | E-DB-FOCUSED; `milestone_8_strava_activity_sync.test.sql:203-234` |
| EG-014 | Claim submission | Submit a zero-evidence draft | Reject submission; retain non-submitted state | Submission RPC raised an error | Local pgTAP | PASS | E-DB-FOCUSED; `milestone_5_training_claims.test.sql:161-169` |
| EG-015 | Claim evidence | Same Activity ID appears twice inside one claim | Reject duplicate evidence atomically | Schema probe rejected duplicate IDs; database duplicate link also raised an error | Schema probe plus pgTAP | PASS | E-SCHEMA-PROBE; E-DB-FOCUSED; `milestone_5_training_claims.test.sql:114-117`, `:144-150` |
| EG-016 | Claim ownership | Athlete attaches another Athlete's Activity or claims another Athlete's prescription | Reject and leave no partial claim/evidence link | Both unauthorized cases raised errors; failed mixed evidence set left zero claim/link rows | Local pgTAP | PASS | E-DB-FOCUSED; `milestone_5_training_claims.test.sql:119-159` |
| EG-017 | Duplicate claim | Reuse Activity in a second claim or create a second claim for one prescription | Reject duplication | Both RPC attempts raised errors | Local pgTAP | PASS | E-DB-FOCUSED; `milestone_5_training_claims.test.sql:182-193` |
| EG-018 | Submitted evidence integrity | Edit/delete submitted claim, link, Activity, or prescription target | Reject mutation or affect zero rows | Submitted evidence, claim, and target context remained immutable | Local pgTAP | PASS | E-DB-FOCUSED; `milestone_5_training_claims.test.sql:171-181`; `milestone_6_validation.test.sql:266-276` |
| EG-019 | Validation | Long Run evidence is shorter than prescribed target | Produce `PARTIAL`, not a false verification | Stored validation result was `PARTIAL` with failed distance check | Local pgTAP | PASS | E-DB-FOCUSED; `milestone_6_validation.test.sql:160-168` |
| EG-020 | Validation | Alternative sport used for a running prescription | Preserve claim and route ambiguity to Coach | Automatic result was `NEEDS_REVIEW`, not automatic rejection | Local pgTAP | PASS | E-DB-FOCUSED; `milestone_6_validation.test.sql:175-176` |
| EG-021 | Complex validation | Interval, Tempo, or composite Activity has only aggregate totals and lacks segment structure | Mark structure `NOT_EVALUABLE`; final state `NEEDS_REVIEW` | Interval, tempo, and composite cases produced the expected review state without fabricated structure proof | Local pgTAP | PASS | E-DB-FOCUSED; `milestone_6_validation.test.sql:168-174` |
| EG-022 | Coach review | Unrelated Coach reviews another Coach's claim | Deny read/review operation | Unrelated Coach could not inspect Coach A validations and review RPC raised an error | Local pgTAP | PASS | E-DB-FOCUSED; `milestone_6_validation.test.sql:221-230` |
| EG-023 | Coach decision | `REJECTED` without reason or override of automatically resolved claim | Reject invalid decision | Missing-reason rejection and unnecessary override both raised errors | Schema probe plus pgTAP | PASS | E-SCHEMA-PROBE; E-DB-FOCUSED; `milestone_6_validation.test.sql:194-218` |
| EG-024 | Coach feedback | Athlete/unrelated Coach writes feedback; rating -1/11; future-week review | Deny unauthorized/out-of-range/future operation | All operations raised errors; owner feedback persisted only for eligible current/historical Published weeks | Local pgTAP | PASS | E-DB-FOCUSED; `coach_weekly_training_review.test.sql:64-108` |

Machine-readable results are available in
`docs/research/error-guessing-results.csv`.

## 7. Summary

| Classification | Count |
|---|---:|
| Designed scenarios | 24 |
| Executed scenarios | 23 |
| PASS | 23 |
| FAIL | 0 |
| BLOCKED | 0 |
| NOT TESTED | 1 |

The absence of observed failures applies only to the 23 executed scenarios and
the tested local commit. It does not demonstrate absence of defects outside the
selected invalid-input and authorization conditions.

## 8. Interpretation

The strongest observed behavior concerns the separation of training evidence
from validation judgment. Structurally valid claims can be submitted even when
evidence is short or sport-inconsistent. The validation engine then classifies
short measurable evidence as `PARTIAL` and routes ambiguous or structurally
unprovable evidence to `NEEDS_REVIEW`. This avoids two unsafe shortcuts: silently
discarding submitted evidence and automatically asserting completion when
aggregate metrics cannot prove the prescribed structure.

Authorization was observed at database boundaries. Athlete ownership,
Coach-Program ownership, submitted-evidence immutability, provider-only Strava
fields, and review operations were protected through RLS, grants, and trusted
RPCs. The selected pgTAP suite used transaction-scoped synthetic records and
verified final state after rejected operations.

## 9. Testing limitations

1. Invalid email/password behavior was inspected but not executed. No existing
   isolated browser/authentication test harness was available, and production
   authentication was excluded by the operating rules.
2. Most executed scenarios exercised schema, domain RPC, and database security
   boundaries. They did not reproduce every browser rendering, redirect, focus,
   toast, or network-timing behavior.
3. Strava transport tests use controlled provider responses; no live external
   Strava account or provider outage was used.
4. The test data are synthetic fixtures, not research participant records.
5. Error guessing is experience-based and non-exhaustive. Unimagined errors,
   concurrency combinations, browser differences, and infrastructure failures
   may remain.
6. The working tree contained a pre-existing modified migration. Database tests
   ran against the already-running local database schema; this task did not
   reset or replay all migrations.
7. No production load, deployment, production database, or destructive test was
   performed.

## 10. Academic Results and Discussion summary (Bahasa Indonesia)

Pengujian black-box dengan teknik *error guessing* dilakukan terhadap kondisi
kesalahan yang diperkirakan pada autentikasi, otorisasi, konfigurasi program dan
sesi latihan, pencatatan aktivitas manual, sinkronisasi Strava, pengajuan klaim,
validasi berbasis aturan, serta review Coach. Dari 24 skenario yang dirancang,
23 skenario dapat dieksekusi pada lingkungan lokal terisolasi dan seluruhnya
menunjukkan hasil sesuai aturan bisnis yang telah dikonfirmasi (`PASS`), sedangkan
1 skenario kredensial login tidak dieksekusi (`NOT TESTED`) karena tidak tersedia
harness autentikasi browser terisolasi. Bukti pendukung mencakup 88 test aplikasi,
285 assertion pgTAP, dan 7 probe batas skema; seluruh bukti yang dijalankan
tersebut lulus tanpa kegagalan.

Hasil yang paling relevan bagi kolaborasi Athlete–Coach terlihat pada penanganan
bukti latihan yang tidak konsisten atau tidak lengkap. Klaim tanpa bukti,
duplikasi Activity, bukti lintas Athlete, dan klaim ganda ditolak pada batas
otoritatif. Namun, bukti yang sah secara struktural tidak otomatis dianggap
berhasil: jarak yang kurang diklasifikasikan `PARTIAL`, sedangkan penggantian
jenis olahraga serta latihan interval, tempo, atau komposit yang tidak memiliki
bukti struktur memadai diklasifikasikan `NEEDS_REVIEW`. Dengan demikian, sistem
mempertahankan bukti aktual sekaligus menyerahkan kondisi ambigu kepada Coach,
bukan menghasilkan verifikasi otomatis yang tidak didukung data. Temuan ini
terbatas pada skenario dan commit yang diuji, tidak mencakup seluruh perilaku UI
atau layanan Strava nyata, dan tidak dapat digunakan untuk menyatakan bahwa
aplikasi bebas dari kesalahan.

## 11. Reproducibility notes

Commands used:

```text
npm run test:training
npm run test:activities
npm run test:validation
npm run test:strava
npx tsx --test src/features/training-review/schemas.test.ts src/features/auth/*.test.ts src/features/claims/candidates.test.ts
npx supabase test db --local <seven selected database test files>
npx tsx -e <seven fixed schema-boundary probes>
```

The direct schema probe contained only fixed synthetic values and performed no
database writes. The pgTAP fixtures used reserved synthetic UUIDs and rolled
back their transactions.

## 12. Scientific-use note

This report was prepared with procedural assistance from the Scientific Agent
Skills workflow. If this artifact materially contributes to a manuscript, the
accountable authors should verify and cite the current published/software record
for that tool according to the target journal's AI-use policy. Human authors
remain responsible for the reported methods, evidence interpretation, and final
submission.
