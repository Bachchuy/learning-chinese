# Pronunciation Lab — PL-05A quality gate

Status: research only; do not release, score learners, or distribute weights yet.

## Evidence and decisions
- PL-04B teaching content: PolyU BEPTH initial groups https://www.polyu.edu.hk/bepth/introduction-to-phonetics/initials/initial-groups/?sc_lang=en ; Routledge Lesson 1 https://routledgetextbooks.com/textbooks/9781138101111/lesson1.php . Original schematic SVGs, not anatomical measurements, not reviewed by a phonetics expert.
- Taste direction: existing Focused Studio; variance 6, motion 1, density 5. Optional expandable module after the recording flow, four keyboard-operable 44px group buttons, no animation, textual alternatives and narrow-width tests.
- ASR candidate Zipformer Chinese 14M: https://k2-fsa.github.io/sherpa/onnx/pretrained_models/online-transducer/zipformer-transducer-models.html#csukuangfj-sherpa-onnx-streaming-zipformer-zh-14m-2023-02-23-chinese . Upstream lists about 24.5 MiB of INT8 ONNX files, excluding runtime/tokens. Archive transfer stopped at 6,910,200 / 74,004,050 bytes; private .part file, no model integration. License of weights and training data must be checked separately.
- Whisper WASM alternative https://github.com/ggml-org/whisper.cpp/blob/master/examples/whisper.wasm/README.md . No WASM ASR benchmark or integration.
- New tools/benchmark_offline_asr.py: explicit local model/cache, CPU 2 threads, no expected prompt passed to decoder, no downloads in the benchmark. Zipformer adapter is unexecuted. Whisper baseline uses cached faster-whisper 1.2.1 small INT8.

## Native CPU baseline (not mobile or browser)
Four known textbook clips, no learner recordings. Init 3720.3 ms; before RSS 32.0 MiB; loaded RSS 329.5 MiB; final RSS 342.9 MiB; peak working set 707.6 MiB (process lifetime, includes imports). Decode milliseconds 4582.0 / 4480.0 / 4254.5 / 4413.9. All four transcripts match after restricted pilot normalization. Same transcript with wrong target differs; silence rejected by signal gate. Not an accuracy estimate, acoustic diagnosis, or release evidence.

## Acceptance gates
| Gate | Requirement (proposed engineering targets, not validated educational standards) | Evidence |
|---|---|---|
| UI smoke | 360/768/1280 no overflow; group selection via keyboard; 44px controls; readable textual explanation | PASS automated articulation browser test; full visual/contrast review pending |
| Regression | typecheck, lint, unit tests, Lab/ASR browser flows, production build | PASS 54 unit tests; browser articulation, local-content mock and pronunciation-lab; 41/41 static pages |
| ASR performance | measure cold/warm p50/p95, peak RAM, RTF on desktop and real phones; provisional warm ASR p95 <= 1s for clips <= 2s, desktop extra ASR peak process memory <= 300 MiB | Whisper baseline not suitable; Zipformer untested |
| Independent transcript | same PCM take, unconstrained recognition; mismatch, silence, noise, wrong prompt and homophones; abstention; no automatic cloud fallback | native research only; browser same-take integration absent |
| Educational validity | consent, speaker-disjoint validation, expert annotation, calibrated abstention and feedback | BLOCKED; no learner data collected |
| Articulation validity | review schematic shapes and Vietnamese guidance by qualified Mandarin phonetics reviewer | BLOCKED |
| Resource/licensing | audit model license/weights/training rights, record hashes, no deployment of textbook assets | BLOCKED |
| Real device | actual Android/iOS/desktop microphone, memory, latency, cancel, background/foreground | BLOCKED |
| Privacy | no audio/voice data transmission or storage without explicit authorization; verify network and storage on actual integrated runtime | no new upload path; full ASR privacy acceptance pending |

## Next decision
Evaluate the lightweight Mandarin model privately before browser integration. Do not ship native Whisper as default. No score without independent learner validation. No merge/deploy authorized by this engineering gate.
