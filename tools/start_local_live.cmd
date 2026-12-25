@echo off
setlocal
cd /d "%~dp0.."
set "PYTHONDONTWRITEBYTECODE=1"
set "PYTHONPATH=%CD%\..\_private-curriculum\forced-alignment-env"
python tools\local_live_asr.py --model "..\_private-curriculum\zipformer-zh-int8"
endlocal
