# Maintenance audit — 2026-12-08

## Scope and result

Reviewed the working tree, branches/stashes, FAQ integration, dependency advisories,
authentication/cookies/origins, Stripe webhook handling, checkout validation and
stock reservation, confirmation email delivery, public assets, and heartbeat
configuration. This is a targeted code review, not a penetration test or a claim
that every application path is defect-free.

Changes are on `maintenance/audit-cleanup`, based on `origin/main` at `f5e6d20`.
No production changes, migrations, real payments, or email sends were performed.

## Fixed

- **High — failed Stripe processing acknowledged as success.** In
  `server/routes/webhook.js`, database errors during payment finalization or
  expired-reservation release were logged and then returned HTTP 200. These
  failures now return 500 so Stripe can retry. Regression tests cover both paths.
  Existing transaction/row-lock and confirmation-claim behavior remains in place.
  See https://docs.stripe.com/webhooks for delivery retry behavior.
- **High — browser-origin enforcement missing on cookie-authenticated mutations.**
  Production cookies use SameSite=None. CORS alone does not prevent a cross-origin
  HTML form from executing a POST action such as logout or a body-independent
  admin action. Added an origin guard on `/api/admin` and `/api/main` mutations,
  using the existing configured origin allowlist. Untrusted/null origins and
  originless browser requests marked cross-site are rejected. CLI requests with
  no browser origin metadata remain supported. Signed webhooks are unaffected.
  An HTTP-level regression test covers malicious form requests and trusted clients.
- **Dependencies.** Updated compatible lockfile resolutions and removed unused
  Jest/Babel test packages; the project tests use Node's test runner. Full npm
  audits, including development dependencies, report zero known vulnerabilities
  in both packages as of the audit. This is not proof of zero security risk.
- **Local data hygiene.** Ignored `/data_for_the_ai/` and `/exports/`. Existing
  local customer/order/email exports were left untouched. No tracked `.env`
  secrets or CSV data files were found in the current index; history was not
  exhaustively scanned for secrets.
- **FAQ integration.** Merged `faq-pages-local` onto the current main baseline.
  Preserved the original branch. Consolidated the older `/poules-pondeuses` draft
  into a redirect to `/faq/laying-hens`; corrected the wrong city in metadata;
  added the three FAQ pages to the sitemap; replaced six pending placeholders
  with bilingual contact guidance; made the desktop dropdown operable by
  keyboard/click and exposed expanded state on both menus. Existing draft
  business claims were preserved, not independently verified.
- **Repository housekeeping.** Fast-forwarded local main to include the restored
  heartbeat, and pruned a stale worktree registration whose directory no longer
  existed. No branches or stashes were deleted.

## Preserved work

- `faq-pages-local`: original FAQ draft, including the older duplicate page.
- `stash@{0}` at audit time: FAQ Markdown/PDF reference exports plus another PDF.
- `stash@{1}`: substantial older admin/checkout changes based on `0f75891`.
  Do not blindly apply over current main; several corresponding features have
  evolved since that snapshot.
- `wip/admin-create-order`: one unique commit (`93c2394`), although main already
  contains manual order creation. Keep for comparison rather than merging the
  older implementation wholesale.
- `feature/invoices` and `failed-orders-only`: no commits ahead of current main;
  retained as historical references.

## Remaining findings and limitations

1. **Medium — confirmation email delivery is not crash-durable.**
   `server/logic/email.js` claims delivery by setting
   `confirmation_email_sent_at` before contacting the provider. A process crash
   between that claim and sending can leave an unsent message marked as claimed.
   Normal exceptions reset the claim, but process death cannot. In addition,
   `server/logic/order-lifecycle.js` logs confirmation failures after payment
   finalization without a durable retry queue. A follow-up should add an outbox
   or expiring delivery claim with a stable provider idempotency key. This is a
   separate delivery-state change requiring migration and failure-mode tests.
2. **Medium — live data integrity and recovery remain unverified.**
   The approved `/tmp/jowebsite-readonly-db-url` file was absent. Per AGENTS.md,
   no production database queries or migrations were attempted. Stock totals,
   paid/cancelled order reconciliation, schema/RLS/role privileges, backups and
   restore readiness have not been verified by this audit.
3. **Operational — heartbeat scheduling can be disabled.**
   GitHub's hourly database heartbeat is restored and its latest observed run
   succeeded. The separate Railway cron was offline in the supplied screenshots.
   The GitHub workflow can be disabled again by repository inactivity. These
   mechanisms are not a guarantee against free-tier pausing.
4. **Deployment — correct origins required.**
   Before deployment, confirm production `CLIENT_URL`/`CORS_ORIGINS` includes
   the intended frontend. The new guard uses the same origin comparison as CORS,
   including the existing www equivalence. Deployment configuration was not read
   from Railway because its CLI authentication had expired.
5. **Content — client confirmation still needed.**
   Vaccination information and lamb breeds/ages remain intentionally unspecified;
   the FAQ asks visitors to contact the farm. Verify the retained pickup, breed,
   age and transport copy with the client before publishing. Deposit thresholds,
   the 25-chick minimum, and the $100 lamb deposit match shared pricing rules.
6. **Architecture — startup performs schema DDL.**
   The server ensures several tables/columns at startup using the application
   connection. This requires DDL privileges and means a schema failure prevents
   startup. Moving schema changes into a separate migration process should be
   planned independently from this maintenance patch.

## Validation

- Server: 91 tests pass, using a deliberately unusable local DATABASE_URL and
  NODE_ENV=test; no production database access.
- Client: 14 tests pass, ESLint passes, production Vite build succeeds.
- Full dependency audits: 0 reported vulnerabilities in server and client.
- Chromium smoke checks: all three FAQ routes in English and French at 390px
  and 1440px; accordions, mobile navigation, keyboard dropdown/escape, legacy
  redirect, absence of pending text, no horizontal overflow and no page errors.
  API requests were intercepted with local fixtures. Screenshots inspected.
- `git diff --check` passes; local exports are ignored.
- No live checkout, refund, email dispatch, production admin mutation or database
  audit was performed. Browser testing used Chromium, not Safari or real devices.

## Follow-up rollout

- New paid orders enqueue confirmations in the same Postgres transaction as the
  order change. The worker restarts abandoned jobs after the lease expires and
  retries failures with the same Resend idempotency key and exact request body.
  Automatic sends stop before the provider's 24-hour key expires. Check
  `confirmation_outbox.outcome` for `manual_review` and reconcile with provider
  delivery history before choosing a manual resend. Existing orders were not
  backfilled to avoid emailing old orders unexpectedly.
- The Railway config runs `npm --prefix server run db:migrate` before deployment.
  Verify Railway loads the root `railway.json` and review the pre-deploy command
  before releasing. This upgrades an existing schema. The migration uses the
  Railway service's `DATABASE_URL` by default. To use a separate
  `MIGRATION_DATABASE_URL`, have the database administrator grant the runtime
  role its required DML access, including an RLS policy on the outbox if the role
  is neither its owner nor exempt from RLS. The startup process now performs no
  schema DDL.
- The configured Vercel daily cron now calls `/api/db-heartbeat`, an uncached
  database check. Deploy the backend route before verifying Vercel's next run.
  The existing hourly GitHub workflow remains in place. Confirm actual
  scheduled deliveries in both dashboards after rollout.
- The current production API responded to a preflight with the expected
  `https://www.lesfermessoulard.farm` origin. This verifies observed behavior,
  not the contents of Railway's variables.
- Live data integrity, backup/restore settings, and the remaining FAQ facts
  still require the approved audit credential, service access, or farm input.
