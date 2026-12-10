# R4 — Curriculum Engine: design proposal
Status: R4.0 source inventory and draft catalog started; R4.1 schema and R4.2 learning UI pending. See R4_SOURCE_INGESTION.md. The new textbook-based track is independent of HSK; the original 12-unit proposal below is illustrative, not the canonical Hanyu sequence.

## Product intent
nunepaho becomes a guided self-study course for Vietnamese beginners, not a collection of disconnected games. Keep HSK 2.0 level 1 as the repository's existing curriculum baseline. The 151 entries in seed are a candidate learning pool, not a verified official syllabus (150 vs 151 discrepancy). Do not advertise exam coverage until source reconciliation. HSK version is explicit; do not conflate newer HSK standards.

## Learning loop
Home -> continue lesson -> pronunciation/meaning input -> guided retrieval -> contextual practice -> completion checkpoint -> FSRS due review -> targeted remedial practice. Learner can always browse dictionary and free practice. Do not require AI or external paid inference.

## Proposed modules (illustrative, not yet a validated curriculum)
| Unit | Objective | Practice |
|---|---|---|
| 00 | Pinyin initials/finals, four tones, neutral tone | audio discrimination, tone marks |
| 01 | Greetings and introductions | dialogue, name/country, 是 |
| 02 | Numbers, age, family | measure words, counting |
| 03 | Time and daily routine | temporal expressions, word order |
| 04 | Places and directions | 在, location phrases |
| 05 | Food and drink | wants, polite requests, quantities |
| 06 | School and work | verbs, basic negation |
| 07 | Shopping and prices | money and demonstratives |
| 08 | People and objects | description, possession |
| 09 | Everyday questions | 吗, 什么, 谁, 哪儿 |
| 10 | Integrated short conversations | listening and reading |
| 11 | Consolidation | mixed exercises, diagnostic review |

Actual lesson count, ordering, grammar and vocabulary assignment require coverage audit against a named syllabus edition. A word may occur in several lessons but introduced once. Each lesson targets 6–12 words and 1–2 structures where appropriate, includes context and a checkpoint. Pronunciation unit does not force a vocabulary count.

## Domain model
- courses: stable code, curriculum version, level, locale, content revision, published state.
- lessons: course FK, stable slug, order, title, objective, prerequisite links (linear first).
- lesson_words: lesson FK, word FK, intro/review role, order; unique lesson+word.
- lesson_grammar: lesson FK, stable grammar catalog code (catalog remains source for MVP).
- lesson_steps: discriminated validated payload, order, version, content provenance. Step types pronunciation, vocabulary, dialogue, grammar, retrieval, checkpoint.
- lesson_progress: authenticated user ID + lesson ID, status, last completed step, content revision, updated_at; unique user+lesson.
- practice_attempts: request UUID, user ID, lesson/step, exercise ID, skill, outcome, timestamp; idempotent.
Start with only needed tables, server-side Drizzle access, migrations, user scoping and RLS deny-by-default. No CMS until content workflow is proven.

## API/use cases
getCourseOutline, getLesson, getMyProgress, recordStepResult, completeLesson. Never accept userId from browser. Grade exercises server-side where persistent scoring matters; allow curated alternative answers. Keep FSRS word-level memory distinct from course completion and skill accuracy. Do not auto-grade mere exposure as successful review. Do not infer speaking mastery from listening.

## Content quality
Every entry: simplified Hanzi, tone-marked Pinyin, Vietnamese meaning, Hán-Việt where accurate, part of speech, usage example and translation, source/license, review status. Mark polyphonic/multiple-sense entries separately when required. Audio must be tested for zh-CN voice availability; clearly label synthetic speech. Grammar explanations and distractors curated, not randomly unrelated. Track vocabulary coverage, duplicate entries, unsupported translations, grammar ambiguity, simplified/traditional consistency. Independent review by a competent Chinese speaker before publication. No scraping licensed textbooks or copying proprietary exercises.

## UX direction
Focused Studio preserved. Home primary action = continue lesson or start first lesson; due reviews separate. Lesson step shows progress, one clear action, feedback and retry, keyboard + mobile support. Dictionary and decks remain secondary navigation. Do not show fictional completion statistics. Add separate loading/error/empty states.

## R4 implementation sequence
1. R4.0 coverage audit and product brief; freeze syllabus version and scope.
2. R4.1 model and migration + validated content schema; fixtures only.
3. R4.2 one vertical slice (Unit 01): lesson page, step renderer, persistent progress, checkpoint.
4. R4.3 acceptance: independent language review, account A/B isolation, refresh/resume, retry, mobile, accessibility.
5. R4.4 expand curated units after vertical slice passes; no broad content generation before this.
6. R4.5 integrate review loop and progress reporting; validate end-to-end learner journey.

## Acceptance
- No data leak, no duplicate progress under retry, no migration data loss.
- New learner can follow a coherent lesson without instruction from developer.
- Resume after refresh and device switch for authenticated user.
- 100% of published content has provenance and review status; no known incorrect Chinese/Pinyin/translation.
- All required lesson steps accessible with keyboard and at 360px.
- FSRS and course-progress semantics remain independent.
- Release requires R3.1 auth integration gates, security regression, and approved content audit.
