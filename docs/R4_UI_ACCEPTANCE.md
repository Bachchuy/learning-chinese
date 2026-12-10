# R4 UI preview — acceptance (2026-12-10)

## Design gate
DESIGN_READ: self-study app; Vietnamese beginner; choose a curriculum and learn one lesson; primary action is open the next learning view. Existing Next.js and Focused Studio tokens; no database or Auth change.
TASTE_DIRECTION: existing app shell, typographic Chinese focal point, structured contents and focused lesson.
DIALS: variance 6 / motion 2 / density 5.
UI_PLAN: /learn library, /learn/hanyu outline, /learn/hanyu/1 focused interactive pilot. Mobile navigation uses six equally distributed items; hide bottom bar during pilot. Native radios, visible focus, explicit feedback, 44px targets, reduced motion. Static content has no network loading state; unavailable textbooks are visibly marked.
PRE_FLIGHT_LITE: brief, page type, primary action, direction, anti-slop, responsive, accessibility, states, copy: YES. Taste checkpoints: Chinese focal point, editorial layout, existing brand shell: YES. PASS_TO_CODE.
ANTI_SLOP: no gradient, stock mockups, invented progress or disabled-looking clickable entries.

## Implementation
- Library with independent Hanyu, Spoken and HSK track statuses.
- Hanyu book-one contents (15 verified topics), source-page references, six-volume inventory.
- Interactive original pilot: goals, tone diagrams, aspiration, vocabulary, quiz feedback, result and retry.
- Browser TTS only if a Chinese voice is available; explicitly reports missing voice.
- Session-only progress; no personal data persisted, no FSRS grade mutation.
- Dashboard links to curriculum and old review remains in navigation.
- No textbook PDF/MP3 redistributed, no production migration.

## Verification
npm run lint, typecheck, test (12 tests), build (20 static generation entries).
tests/curriculum.browser.cjs: Chromium, 360/768/1280. Each viewport checks library, outline, intro, tones, vocabulary, wrong answer, result layout and complete reset flow. All pass; no horizontal overflow or pageerror. Intentionally answered one wrong and two right, verified 2/3 and reset to 0. Voice button invoked; actual audio quality not validated.
QA: functional preview accepted. No screenshot-based visual score or comprehensive WCAG/assistive-tech audit claimed. Existing Lucide icon family and Geist typography retained rather than adding a new dependency. Full content review, persistent progress and real source audio rights remain open. HSK awaits supplied source.
Reproduce: npm run build; npm run start -- --port 3108 --hostname 127.0.0.1; node tests/curriculum.browser.cjs (requires Playwright and Chromium; PLAYWRIGHT_MODULE may point to an installed package).
