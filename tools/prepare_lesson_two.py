"""Prepare local-only source clips from verified lesson 2 recording.
Source PDF pages 31–36, printed 13–18. No assets in public/ or Git.
Individual clips use exact counted silence intervals + printed order.
Exercise group headings checked against ASR; no fabricated audio for silent tasks.
"""
from pathlib import Path
import hashlib,json,re,subprocess
ROOT=Path(__file__).resolve().parents[1]
source=ROOT.parent/"_private-curriculum/textbook-audio/hanyu/v1/l2.mp3"
assert hashlib.sha256(source.read_bytes()).hexdigest()=="beae3df51f3a4af04805485c7a78e90713acee50fd9dbe3fc4fca42d8a20e820"
out=source.parent/"l2-full-segments";out.mkdir(exist_ok=True)
manifest={}
def spans(start,end):
 r=subprocess.run(["ffmpeg","-hide_banner","-ss",str(start),"-i",str(source),"-t",str(end-start),"-af","silencedetect=noise=-35dB:d=0.25","-f","null","-"],capture_output=True,text=True,check=True)
 result=[];cur=0
 for typ,v in re.findall(r"silence_(start|end): ([0-9.]+)",r.stderr):
  v=float(v)
  if typ=="start":
   if v-cur>.13:result.append((start+cur,start+v))
  else:cur=v
 return result
def add(key,a,b):
 assert 0<=a<b<=422.776
 manifest[key]={"start":round(a,3),"end":round(b,3)}
def individual(ids,a,b):
 s=spans(a,b)
 assert len(ids)==len(s),(ids,len(s))
 for key,(x,y) in zip(ids,s):add(key,x-.14,y+.18)
add("reading",10.8,20.7)
individual([f"line-{i}" for i in range(4)],9.5,21.5)
add("words",26.2,58.6)
individual([f"word-{i}" for i in range(14)],25,60)
add("finals",69.7,80.15)
individual(["final-"+x for x in "an en ang eng ong".split()],68.5,80.5)
rows=["ban ben bang beng","pan pen pang peng","man men mang meng","fan fen fang feng","dan den dang deng dong","tan tang teng tong","nan nen nang neng nong","lan lang leng long","gan gen gang geng gong","kan ken kang keng kong","han hen hang heng hong"]
labels=" ".join(rows).split()
assert len(labels)==49
individual(["syllable-"+x for x in labels],83.4,195)
add("combinations",84.4,194)
for row,initial in zip(rows,"b p m f d t n l g k h".split()):
 a,b=row.split()[0],row.split()[-1]
 add("row-"+initial,manifest["syllable-"+a]["start"],manifest["syllable-"+b]["end"])
# ASR headings + silence gates; original recording contains groups 1–4 only.
add("exercise-tones",204.7,302.5)
add("exercise-neutral",308.3,348.05)
add("exercise-half",353.7,383.45)
add("exercise-contrast",388.55,419.35)
individual([f"drill-tones-{i}" for i in range(40)],204,303.5)
individual([f"drill-neutral-{i}" for i in range(16)],308,349)
individual([f"drill-half-{i}" for i in range(12)],353.3,383.6)
individual([f"drill-contrast-{i}" for i in range(12)],388.2,420)
for key,span in manifest.items():
 dest=out/(key+".mp3");length=span["end"]-span["start"]
 subprocess.run(["ffmpeg","-hide_banner","-loglevel","error","-y","-ss",str(span["start"]),"-i",str(source),"-t",str(length),"-c:a","libmp3lame","-b:a","96k",str(dest)],check=True)
 duration=float(subprocess.check_output(["ffprobe","-v","error","-show_entries","format=duration","-of","default=nw=1:nk=1",str(dest)]))
 assert abs(duration-length)<.13,(key,duration,length)
 r=subprocess.run(["ffmpeg","-hide_banner","-i",str(dest),"-af","volumedetect","-f","null","-"],capture_output=True,text=True,check=True)
 peak=float(re.search(r"max_volume: ([-.0-9]+) dB",r.stderr).group(1))
 assert peak>-30,(key,peak)
 span.update(duration=duration,peakDb=peak,sha256=hashlib.sha256(dest.read_bytes()).hexdigest())
(out/"manifest.json").write_text(json.dumps(manifest,indent=2)+"\n",encoding="utf-8")
print("PASS",len(manifest),"clips",flush=True)
