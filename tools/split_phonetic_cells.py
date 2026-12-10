"""Extract individual phonetic cells from the supplied private Hanyu lesson-one MP3.
Exact ordered speech intervals must match printed symbol counts; abort on mismatch.
Source alignment is automated; independent listening remains required.
"""
from pathlib import Path
import json,re,subprocess,hashlib
ROOT=Path(__file__).resolve().parents[1]
source=ROOT.parent/"_private-curriculum/textbook-audio/hanyu/v1/l1.mp3"
assert hashlib.sha256(source.read_bytes()).hexdigest()=="88e797861e8a11dd4c6ca052b7b9f88ea2c2c21ac1528c81238860cbdb6d1bab"
path=ROOT/"src/core/curriculum/lesson-one-audio.json"
data=json.loads(path.read_text(encoding="utf-8"))
def intervals(start,end):
    r=subprocess.run(["ffmpeg","-hide_banner","-ss",str(start),"-i",str(source),"-t",str(end-start),"-af","silencedetect=noise=-35dB:d=0.28","-f","null","-"],capture_output=True,text=True,check=True)
    events=re.findall(r"silence_(start|end): ([0-9.]+)",r.stderr)
    spans=[]; cur=0
    for typ,t in events:
        t=float(t)
        if typ=="start":
            if t-cur>.12:spans.append((start+cur,start+t))
        else:cur=t
    if events and events[-1][0]=="end" and end-start-cur>.12:spans.append((start+cur,end))
    return spans
def key(symbol):return symbol.replace("ü","v")
def add(prefix,labels,spans):
    assert len(labels)==len(spans),(prefix,len(labels),len(spans))
    for label,(start,end) in zip(labels,spans):
        data[prefix+key(label)]={"start":round(start-.16,3),"end":round(end+.22,3)}
rows=["ba bo bi bu bai bei bao","pa po pi pu pai pei pao pou","ma mo me mi mu mai mei mao mou","fa fo fu fei fou","da de di du dai dei dao dou","ta te ti tu tai tao tou","na ne ni nu nü nai nei nao nou","la le li lu lü lai lei lao lou","ga ge gu gai gei gao gou","ka ke ku kai kei kao kou","ha he hu hai hei hao hou","yi wu yu"]
add("initial-","b p m f d t n l g k h".split(),intervals(61.8,84.5))
add("final-","a o e i u ü ai ei ao ou".split(),intervals(88.2,110.2))
add("syllable-"," ".join(rows).split(),intervals(114.4,309))
# Four headings separate twelve examples a/i/u, identified by ASR and silence intervals.
spans=intervals(315,350)
assert len(spans)==15
for tone,indices in [(1,[0,1,2]),(2,[4,5,6]),(3,[8,9,10]),(4,[12,13,14])]:
    add(f"tone-{tone}-",["a","i","u"],[spans[i] for i in indices])
path.write_text(json.dumps(data,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
print("manifest",len(data),"clips")
