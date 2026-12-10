# Operation nunepaho — R0–R3

## Scope and status
- R0 recovered: initial pooler tenant/user-not-found and HTTP 500 resolved without changing credentials; connectivity and production dictionary HTTP 200 verified. Underlying cause not established. Supabase/Vercel CLI unavailable on PATH.
- R1 source implemented locally: session-bound ownership, email/password account screen, confirmation callback, server-only access. Live DB baseline reconciled after matching columns, defaults, keys and indexes to 0000; migrations 0001 and 0002 applied. Health check verifies 6/6 RLS-enabled tables, both new columns, no anon/authenticated/PUBLIC table grants. Application deployment and two-account tests remain pending.
- R2 implemented locally: FSRS learning_steps persistence, atomic review write, request UUID idempotency, per-user/word advisory lock, client error handling, updated Again card, Vietnam calendar. Daily goal remains browser-local; full cross-device preferences deferred.
- R3 local tests, typecheck, lint, build. CI workflow is local until pushed. Integration/E2E pending.

## R0 restore without data loss
1. Open the existing Supabase project dashboard; verify status, project reference, region and pooler connection string. Resume if paused. If it is missing, investigate account/organization and backups before creating anything.
2. Verify Supabase Auth URL and publishable/anon key belong to the same project. Update .env.local and Vercel environment through their secure UI; never commit secrets.
3. Run npm run db:health. Before migrations it may report missing columns/RLS and exit nonzero even if connection works.
4. Back up the existing database and confirm Drizzle migration history matches the existing schema. If 0000 was applied manually without journal entries, reconcile migration history before proceeding; do not blindly replay it.
5. Apply reviewed migrations with npm run db:migrate, NOT db:push (custom SQL privileges need migration execution). Verify npm run db:health passes. Verify counts and content before considering seed. Never reset or reseed a live project indiscriminately.
6. Configure Supabase Auth Site URL and allowlisted redirects for /auth/confirm (localhost and production); test email confirmation.
7. Use an isolated staging environment and run acceptance matrix. Deploy only after gates pass.

## Decisions
- Require a verified account to create/edit personal decks or persist reviews. Public dictionary, system deck details and practice remain available without login.
- Legacy guest_default_user states/logs and null-owner personal decks are preserved but not visible or adopted by arbitrary accounts. Any migration of these records requires an explicit ownership decision.
- Use Asia/Ho_Chi_Minh (UTC+7) day boundary for the Vietnamese MVP. Per-user timezone/settings not implemented.
- Deny direct Supabase Data API access for application tables; the backend uses a trusted PostgreSQL connection. Confirm the backend role can access those tables after enabling RLS. RLS is defense-in-depth, not a substitute for action-level authorization when using an owner/bypass role.
- Existing learning-step history is unknown; migration defaults legacy learning_steps to 0. No historical reconstruction.

## Release acceptance matrix (must use staging)
| Gate | Expected |
| --- | --- |
| Signup / confirm / login / refresh / logout | Session persists only while authenticated |
| Guest create/delete/review mutation | Rejected |
| Two test accounts A/B | Separate deck lists and review progress; B cannot read or mutate A's deck |
| Direct anon/authenticated Data API | No application table data access |
| Same review UUID submitted twice | One log and one state update |
| Parallel review submissions | No lost update or duplicate log for same request |
| Simulated DB write failure | Both state and log roll back; client retains card |
| Again | Returned card state matches persisted state |
| Midnight UTC+7 | Correct streak and daily count |
| Production API | /api/dictionary/search?q=nihao returns 200 and expected results |
| Build / lint / typecheck / test | Pass |
| Mobile | Account, review, dictionary, deck flow verified at 360px/768px/1280px |

On 2026-12-10, backed up all six application tables and schema metadata to D:\\code\\_archive\\nunepaho-db-backups\\app-tables-2026-12-10T14-03-13-823Z.json (logical application backup, not a complete Supabase/Auth dump). Initialized the missing Drizzle baseline journal and applied migrations 0001/0002. Before/after counts: words 151, decks 2, deck_cards 151, card_states 0, review_logs 0, users 0. No deletion, reseed, deployment, credential change, or legacy guest reassignment. The old production application still needs the new authorization code deployed following staging acceptance.
