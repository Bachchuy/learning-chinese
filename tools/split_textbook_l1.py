"""Split the user's private original recording into aligned local clips.
No assets are written inside public/ or Git. Alignment: textbook ordering,
ASR anchor phrases and ffmpeg silence boundaries; isolated syllables are
not independently human-reviewed.
"""
import hashlib,json,pathlib,subprocess,re
ROOT=pathlib.Path(__file__).resolve().parents[1]
source=ROOT.parent/"_private-curriculum/textbook-audio/hanyu/v1/l1.mp3"
out=source.parent/"l1-segments"
assert hashlib.sha256(source.read_bytes()).hexdigest()=="88e797861e8a11dd4c6ca052b7b9f88ea2c2c21ac1528c81238860cbdb6d1bab"
manifest=json.loads((ROOT/"src/core/curriculum/lesson-one-audio.json").read_text(encoding="utf-8"))
out.mkdir(exist_ok=True)
for name,span in manifest.items():
    assert re.fullmatch(r"[a-z0-9-]+",name)
    start,end=span["start"],span["end"]
    assert 0<=start<end<=759.704
    dest=out/(name+".mp3")
    subprocess.run(["ffmpeg","-hide_banner","-loglevel","error","-y","-ss",str(start),"-i",str(source),"-t",str(round(end-start,3)),"-c:a","libmp3lame","-b:a","96k",str(dest)],check=True)
    duration=float(subprocess.check_output(["ffprobe","-v","error","-show_entries","format=duration","-of","default=nw=1:nk=1",str(dest)]))
    assert abs(duration-(end-start))<.12
    level=subprocess.run(["ffmpeg","-hide_banner","-i",str(dest),"-af","volumedetect","-f","null","-"],capture_output=True,text=True,check=True).stderr
    peak=float(re.search(r"max_volume: ([-.0-9]+) dB",level).group(1))
    assert peak>-30,(name,peak)
    print(name,round(duration,2),peak,flush=True)
