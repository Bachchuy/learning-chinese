# curriculum-pipeline

Kaggle-based "source-first" independent curriculum extraction pipeline using swappable open models.
Produces:
- Phase A (`<lesson>.pdf-catalog.json`, schema `sf-pdf-catalog-2`) from rendered PDF page images only (never the corrupted text layer).
- Phase B (`<lesson>.mp3-inventory.json`, schema `sf-mp3-inventory-2`) from dual ASR engines (`faster-whisper` + `FunASR`) without any lesson text prompt.

## Local Tests & Dry Run
```powershell
python -m unittest discover -s tests -v
python -m sfpipe.cli run --job jobs/pilot.json --backend mock --sources "D:\code\learning-chinese\_private-curriculum\AI_STUDIO_HANDOFF_20261216" --lessons v1-l7 --out out\dry
python -m sfpipe.cli validate out\dry
```

## Kaggle Bundle & Execution
1. Stage private source and code bundles:
   ```powershell
   python kaggle\build_bundle.py --user <kaggle-username>
   ```
2. Create/update private datasets via Kaggle CLI (`--dir-mode zip`).
3. Push and run `kaggle\kernel` (`is_private: true`, GPU T4 x2, internet enabled).
4. Fetch results to `_private-curriculum\kaggle-results\<runId>\`, validate, and compare:
   ```powershell
   python -m sfpipe.cli validate <results-dir>
   python -m sfpipe.cli compare --results <results-dir> --drafts "D:\code\learning-chinese\release-v9-rc1\_private-curriculum\local-curriculum-v6-rc1" --census "D:\code\learning-chinese\_private-curriculum\rea27-resolved-census.json" --baseline-asr "D:\code\learning-chinese\_private-curriculum\v7-asr"
   ```
