# R4.0 — Source ingestion and curriculum foundation
2026-12-10

## Inventory
A user-provided Drive folder named Tiếng Trung was enumerated recursively for the six MP3 subfolders. 11 PDF books and 76 MP3 files, 87 unique file IDs, 937,185,520 bytes. Full manifest with private source links is stored outside the Git repository at ../_private-curriculum/drive-inventory.json. The repository contains only aggregate metadata and original lesson-topic summaries. No PDF or MP3 bytes copied into the repository.

| Series | Volume | PDF | MP3 filename lesson numbers |
|---|---:|---:|---|
| Hanyu | 1 | 1 | 1–15 |
| Hanyu | 2 | 1 | 16–30 |
| Hanyu | 3 | 1 | 1–10 |
| Hanyu | 4 | 1 | 11–20 |
| Hanyu | 5 | 1 | 1–13 |
| Hanyu | 6 | 1 | 14–26 |
| Spoken Chinese | 1–5 | 5 | none in supplied folders |

## Actual reading
GT Hán Ngữ 1 .pdf (177 PDF pages, ~50.5 MB) was fetched into the analysis environment. The embedded text layer is corrupt/garbled, so visual inspection of rendered pages was used. Cover/title page: Giáo trình Hán ngữ, Tập 1 – Quyển thượng, Phiên bản mới. Publication year/ISBN not verified. PDF pp. 13–18: 15-lesson contents; printed lesson page starts 1,13,19,28,37,46,56,63,70,76,86,98,110,124,137. Printed p. 1 maps to PDF p. 19. First lesson pp. 19–21 inspected: greeting, basic words, initial/final combinations and four tones. This is not full content verification. Audio filename match is not audio-content verification. Remaining books only inventoried; do not infer edition, level equivalence or lesson coverage.

## Code
src/core/curriculum/source-inventory.json: sanitized inventory.
src/core/curriculum/catalog.ts: stable track/volume/lesson keys, source status, book 1 outline and independently authored draft pilot. HSK is a separate awaiting-source track. No public publishing status for unreviewed content, no copied dialogues/illustrations/audio.
tests/curriculum.test.ts: inventory, identities, outline and draft-state invariants.

## Next
When HSK files arrive, enumerate them, verify titles/editions and exam version, add a separate HSK source inventory and map curriculum units only after comparison. Review source pages and audio for each lesson before marking content verified; author original explanations/exercises, verify Chinese language quality and rights. R4.1 progress persistence/schema and R4.2 complete learning UI remain pending. R3.2 production release remains independently blocked until Vercel branch/redirect verification.
