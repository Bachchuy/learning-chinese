# R3.1 — acceptance evidence (2026-12-10)

## Environment
Isolated Docker PostgreSQL at localhost:55439, separate from production and other projects. Applied all 3 migrations from scratch, verified RLS and seeded 151 words. No production mutations in this turn. Local app on port 3107 with isolated DB and local-only Auth endpoint; Auth service initialization failed because of schema permissions. Do not confuse service-level actor IDs with authenticated users.

## Passed
- Clean migration, db:health, seed on isolated database.
- 7 database subtests (8 Node test entries including parent): deck visibility and ownership A/B, direct public-role denial, four concurrent duplicate requests -> one log, distinct concurrent requests -> no lost update, independent user states, rollback on failed history insert.
- Browser smoke: Chromium at widths 360/768/1280, six routes each: /, /account, /dictionary, /decks, /practice, /review. 18 HTTP 200 route loads and no document horizontal overflow. Guest review displayed sign-in requirement. Local dictionary fixture returned 你好.
- Extracted review transaction to an internal service to test the real production code path; now captured after acquisition of advisory lock.
- R4 proposal in docs/R4_CURRICULUM_DESIGN.md.

## Not passed / pending
- Auth service failed to initialize in isolated Docker. Real signup/email confirmation/login/refresh/logout and authenticated two-account Server Action E2E NOT tested.
- Browser smoke is layout/route check, not visual design, keyboard accessibility, nor full exercise completion.
- CI not run remotely. No production deployment or push authorized under release gate until remaining checks pass. Old deployment still has legacy action-level authorization risk.
- Daily goal cross-device settings deferred.

## Reproduce
Use a dedicated local PostgreSQL test environment with Supabase roles on port 55439 and explicitly set TEST_DATABASE_URL and DATABASE_URL to its URL before migration/seed. Never use production for integration tests.
- npm run db:migrate; npm run db:health; npm run db:seed (test only)
- npx tsx --test tests/database.integration.ts
- Start local app against test DB, use local Auth endpoint, then node tests/browser.smoke.cjs (requires Playwright and Chromium; PLAYWRIGHT_MODULE may point to an installed package).
- npm test; npm run lint; npm run typecheck; npm run build.
