# R3.2 — Auth acceptance and release
Date: 2026-12-10

## Evidence
- Supabase CLI 3.6.0 initialized a dedicated local project (learning-chinese). API 55441, database 55439, Mailpit 55444; app 3107. No production credentials were used for the tests.
- Clean Drizzle migrations, db:health and 151-word seed passed.
- Chromium E2E: two independent contexts registered accounts, clicked real email confirmation links from local Mailpit, logged in again, preserved session after refresh, created a private deck, denied access to B and guest, rejected B's actual delete Server Action targeting A's disposable fixture, persisted review grade, verified B's separate review queue, and rejected review after logout.
- Earlier R3.1 integration and responsive results remain in their own report. The R3.2 test specifically addresses the previous Auth initialization blocker.
- Test script: tests/auth.e2e.cjs (requires Playwright and Chromium).

## Reproduction
1. Use Supabase CLI in this repository, not another project's workdir. Run `npx supabase start -x realtime,storage-api,imgproxy,postgres-meta,studio,edge-runtime,logflare,vector,supavisor`. Use only local keys reported by CLI; never commit them.
2. Set DATABASE_URL and TEST_DATABASE_URL to the local port 55439 connection string; run db:migrate, db:health and db:seed. Verify the host/port before seeding.
3. Set NEXT_PUBLIC_SUPABASE_URL to http://127.0.0.1:55441 and NEXT_PUBLIC_SUPABASE_ANON_KEY to the local publishable key. Start Next.js on port 3107. Keep origin localhost:3107 consistent for PKCE email confirmation.
4. Run `node tests/auth.e2e.cjs` with Playwright available (optionally PLAYWRIGHT_MODULE pointing to an installed package). Run database.integration.ts and browser.smoke.cjs.
5. Stop the local stack after testing; the CLI reports local dev services bind to all interfaces, so use a trusted local network.

## Release
- Existing production DB already received additive migrations during R0–R3. No new production database migration is needed for this Auth release.
- Local Auth acceptance passed. Confirm actual production Vercel deployment commit, Supabase Site URL/redirect allowlist for /auth/confirm and production smoke checks before marking release complete.
- Keep R4 schema/content implementation on a separate follow-up branch; release the security fixes without mixing in a curriculum rewrite.
- Remaining limits: production Auth callback has not been verified, real email deliverability and keyboard/assistive-technology testing remain outside this local E2E. Cross-device daily goal sync remains deferred.
