# Pronunciation Lab validation (2026-12-11)
Status: local recording and exploratory F0 visualization only. NO-GO for automatic scoring.

Capture: AudioWorklet mono Float32 at actual AudioContext sample rate, 8 s maximum; PCM16 WAV playback. Processing and playback in memory. Capture asks to disable automatic gain, suppression and echo cancellation; browser/device may not comply. No guarantee of hardware raw ADC stream. No server upload. No claim of lossless reference audio (original source MP3).

Estimator: YIN-inspired centered frames, adaptive short-window recovery, fixed 10 ms hop; 55–650 Hz. No automatic phoneme segmentation, context-aware tone grading, or phoneme assessment. Confidence is a periodicity metric, not a probability of pronunciation correctness.

Independent software reference: Praat 6.1.38 raw autocorrelation via Parselmouth; reference estimator is not ground truth. Compare nearest frames within 12 ms. Gross error counts relative F0 deviation >20% among matched voiced frames. Recall is matched/reference-voiced. Report voicing disagreement over all matched-time frames. No source audio or frame contours committed.

Development samples: 11 vocabulary clips, 654/688 voiced frames matched (95.06%); median 0.030 semitones, p90 0.149, gross 0%, voicing disagreement 3.73%.
Additional evaluation: 12 tone clips (a/i/u × four tones) from a different passage of the same book, not previously used for tuning. 601/694 (86.60%); median 0.042, p90 0.291, gross 5.49%, disagreement 9.33%. Tone-3-a matched 18/66. This is not a speaker-disjoint dataset.
Targets: median <=0.1 semitones, p90 <=0.5, gross <=1%, recall >=97%. Both sets fail the recall target; second also fails gross error. Do not tune on these evaluation samples and then call them independent.

Next: inspect octave errors and creaky voice, compare alternative estimators on training data, validate speaker-disjoint native and Vietnamese learner recordings with expert annotations; include mobile mic conditions and context-specific tone sandhi. Pre-register sample splits and thresholds. No automatic scoring until validity, reliability and failure-abstention tested; automatic ASR text match is not a pronunciation score.

Run tools/benchmark_pitch.py PRIVATE_CLIP_DIR [clip ids...] --gate with local ffmpeg, numpy, praat-parselmouth and npm dependencies. Exit 2 means target missed; omit --gate for exploratory reporting.

## Multi-candidate NCCF revision
The new default estimates candidates using centered normalized cross-correlation, two analysis window sizes and forward/backward low-pass filtering. Dynamic programming selects a temporally consistent path, with an explicit unvoiced state. It is not a faithful implementation of pYIN or Praat. Original adaptive YIN remains as a reproducible baseline (--yin).
Development: 672/688 matched (97.67%), median 0.056 st, p90 0.243 st, gross 0%. All four original aggregate targets pass. Prior 12 tone clips (now regression set, not independent): 664/694 matched (95.68%), median 0.040 st, p90 0.223 st, gross 0.15%. Recall gate still fails. Some frame center differences relative to the old estimator mean comparison-time counts differ. NO-GO for automatic scoring. No user voice data used.
Benchmark also reports false voiced rate and voiced precision; these supplement the original gates. Do not treat agreement with raw autocorrelation as ground truth.

Additional six lesson-2 clips (w-0, w-2, w-7, w-11, w-12, w-13), not used to choose the new estimator: old YIN 351/376 (93.35%), median 0.044 st, p90 0.226, gross 0.28%, false voiced 5.35%, voiced precision 97.23%; new NCCF 365/376 (97.07%), median 0.069 st, p90 0.337, gross 0%, false voiced 8.95%, voiced precision 95.55%. All four original aggregate targets pass on this small extra set, but weaker precision is a tradeoff; not speaker-disjoint. Tone regression recall still fails. UI distinguishes low periodicity (<0.8, illustrative threshold) from stronger candidates; does not assign accuracy probabilities. This is not a calibrated confidence interval. No changes to original gate thresholds.
