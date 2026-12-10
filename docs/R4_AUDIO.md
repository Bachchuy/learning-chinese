# R4 audio recovery — 2026-12-10
Supersedes the synthetic MeloTTS preview at commit 58015f0. The previous browser test only verified decoding/playback and missed critically low signal levels. FFmpeg audit: bai peak -36 dBFS, ma -57.8, dt -68, tone3 -73.4; tone3 mean -91 dBFS. Do not reuse these assets.

## Replacement
- 10 open-licensed human recordings (5 vocabulary, 4 tone examples, b/p contrast). All sources verified through Wikimedia Commons file metadata. Single syllable tone examples changed to ji across four tones, same Beijing speaker. b/p uses bao/pao at tone 3. Original syllables retained intact. Pairs use a 450ms pause.
- Shtooka recordings by Wei Gao and Vion Nicolas, CC BY 2.0 France; greeting by Sjors Provoost, CC BY-SA 3.0. Full per-file attribution, source URLs, changes and license links: public/audio/hanyu/v1/l1-native-v2/credits.json, also accessible via lesson UI. These licenses apply to the respective audio assets, not application source code.
- Original textbook file Quyển 1 Bài 1.mp3 was retrieved into the analysis environment (759.704 s, 9,122,364 bytes), not redistributed or added to the repo because redistribution rights have not been confirmed.
- d/t and g/k clips are intentionally unavailable: Wikimedia returned HTTP 429, Retry-After 600 seconds. Download job stopped; cached verified assets processed without further requests. UI shows "Chưa có bản thu" rather than playing the broken synthetic audio. Importer supports --cached-only; run normal mode only when source rate limits permit. Never claim missing clips exist.
- Old TTS files and generator removed from working tree. New versioned asset URL prevents cached legacy files. Playback rate 0.75x or 1x, preservesPitch true.
## Validation
- FFmpeg/ffprobe gates: each clip duration 0.65–6s, peak -20 to -0.1 dBFS, mean >= -40 dBFS. Actual 10 clips: 0.87–2.45s, peaks -3.9 to -2.9 dBFS. SHA256 and measurements recorded in credits.json.
- npm run lint, typecheck, tests 13/13 PASS. Chromium 12 playback events PASS including slow mode; verifies both unavailable pairs are visibly labeled and no play control exists. Actual audible output / phonetic quality has not been independently listened to or reviewed by a native-language reviewer, so no claim of complete linguistic acceptance.
- Reused existing local dev server on port 3107. Production not deployed. Concurrent edits to AGENTS.md/package.json/package-lock.json left untouched.
