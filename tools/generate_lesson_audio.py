"""Offline build-time audio for the greeting pilot; requires sherpa-onnx and ffmpeg.
Model: official sherpa conversion of MIT-licensed MeloTTS-Chinese.
Usage: python tools/generate_lesson_audio.py PATH_TO_EXTRACTED_MODEL
"""
import pathlib
import subprocess
import sys
import tempfile
import sherpa_onnx

model=pathlib.Path(sys.argv[1]).resolve()
output=pathlib.Path(__file__).resolve().parents[1]/"public"/"audio"/"hanyu"/"v1"/"l1"
output.mkdir(parents=True,exist_ok=True)
config=sherpa_onnx.OfflineTtsConfig(
    model=sherpa_onnx.OfflineTtsModelConfig(
        vits=sherpa_onnx.OfflineTtsVitsModelConfig(
            model=str(model/"model.onnx"),lexicon=str(model/"lexicon.txt"),
            tokens=str(model/"tokens.txt"),dict_dir=str(model/"dict")),
        num_threads=2,provider="cpu"),
    max_num_sentences=1)
assert config.validate()
tts=sherpa_onnx.OfflineTts(config)
items={"ni":"你","hao":"好","nihao":"你好","bai":"白","ma":"马",
       "tone1":"妈","tone2":"麻","tone3":"马","tone4":"骂",
       "bp":"八，趴","dt":"搭，他","gk":"哥，科"}
with tempfile.TemporaryDirectory() as tmp:
    for key,word in items.items():
        spoken=word if '，' in word else word+'，'+word
        candidates=[tts.generate(spoken+'。',sid=0,speed=0.65) for _ in range(3)]
        audio=max(candidates,key=lambda a:len(a.samples))
        assert len(audio.samples)>audio.sample_rate*0.2,(key,len(audio.samples),audio.sample_rate)
        wav=pathlib.Path(tmp)/(key+".wav")
        assert sherpa_onnx.write_wave(str(wav),audio.samples,audio.sample_rate)
        dest=output/(key+".mp3")
        subprocess.run(["ffmpeg","-hide_banner","-loglevel","error","-y","-i",str(wav),"-af","apad=pad_dur=0.12","-ac","1","-ar","24000","-b:a","64k",str(dest)],check=True)
        print(key,dest.stat().st_size,flush=True)
