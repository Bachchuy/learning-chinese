# PL-05 — Local research acceptance / public release HOLD

## Scope and final changes
This checkpoint is for a personal Windows development installation, not public release.
- Deterministic robustness benchmark: tools/benchmark_asr_robustness.py. Four textbook clips, nine variants each, no learner recordings. Seed 1490. Clean 4/4; additive white noise at 20 dB and 10 dB SNR 4/4 each; 0 dB 2/4 match and 2 different. Quiet, clipped and silence: 4/4 rejected each. Half-clip truncation: three different, one unavailable. Noise alone: four unavailable. Peak native process working set 112.1 MiB. No wrong-target matches among the other three pilot targets in this run. These are correlated perturbations, not real-world accuracy estimates.
- After explicit same-take ASR starts, forced alignment is hidden while pending, on mismatch, empty transcript, cancellation or service failure. Successful match permits alignment, not a pronunciation verdict. Before ASR is requested, optional manual alignment remains an unverified research tool. New take resets state. Unmount aborts pending browser work; switching tabs releases active microphone capture. Native decode may complete after browser cancellation.
- Homophone distinction is only a text comparison check, not phoneme recognition. Existing F0 tests cover synthetic contours, weak periodicity, clipped input and missing endpoints. A genuine tone-error detector remains unvalidated.
- Model license metadata checked at pinned revision https://huggingface.co/csukuangfj/sherpa-onnx-streaming-zipformer-zh-14M-2023-02-23/blob/204ad334e2e683fd295359930cc16fc0432a23ac/README.md (Apache-2.0). Upstream documentation https://k2-fsa.github.io/sherpa/onnx/pretrained_models/online-transducer/zipformer-transducer-models.html identifies WenetSpeech training corpus. https://wenet-e2e.github.io/WenetSpeech/ explicitly describes noncommercial dataset access under CC BY 4.0, whereas https://us.openslr.org/121/ lists CC BY 4.0. Do not infer commercial distribution clearance from the model tag or a repository software license. Retain weights privately; require rights/terms review before distribution.
- No cloud fallback, no new database changes, no public endpoint. No actual learner data collected. No production pronunciation score.

## Final acceptance matrix
| Gate | Status |
|---|---|
| Native local ASR feasibility and synthetic stress | PASS for tested sample set only |
| Same-take state, mismatch and empty response handling | PASS browser test, real match/mismatch plus mocked empty/recovery |
| Physical microphone / mobile devices | NOT TESTED |
| Noise/homophone/tones on independent learner speech | NOT VALIDATED |
| Articulation diagrams expert review | NOT VALIDATED |
| Distribution rights | HOLD |
| Public release | HOLD |

## Protocol for independent validation (not executed)
With explicit consent, recruit independent speakers and split by speaker before threshold tuning. Include different accents, devices, quiet/noisy rooms, complete/wrong/omitted syllables, minimal-pair and tone contrasts. Have two qualified Mandarin reviewers annotate content, syllable boundaries, perceived initial/final/tone, and uncertainty; adjudicate disagreements. Measure CER, false match/mismatch, abstention rate, boundary errors, per-tone and per-phoneme confusion, latency p50/p95 and peak combined browser + native RAM. Report speaker-level uncertainty and subgroup failures. Preserve consent, retention/deletion and license records; never place recordings in Git. Do not enable automated pronunciation grading before independent validation and agreed thresholds. This is a handoff checklist, not a claim that validation occurred.
