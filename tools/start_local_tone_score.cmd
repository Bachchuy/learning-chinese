@echo off
setlocal
cd /d "%~dp0..\..\phoenix_n01b_build"
set "PYTHONIOENCODING=utf-8"
set "PYTHONPATH=..\_private-curriculum\phoenix-env;..\_private-curriculum\pitch-reference-env;..\_private-curriculum\forced-alignment-env"
set "PYTHONDONTWRITEBYTECODE=1"
set "OPENBLAS_NUM_THREADS=2"
python giants_score_service.py
endlocal
