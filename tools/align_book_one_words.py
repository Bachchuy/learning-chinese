"""Conservative matching of selected words to private textbook recordings.
Only accept exact ASR text bounded by an isolated speech interval after the
new-words heading. No synthetic substitution; missing matches remain absent.
"""
from pathlib import Path
import json,subprocess,re,unicodedata
ROOT=Path(__file__).resolve().parents[1]
private=ROOT.parent/"_private-curriculum"
source=private/"textbook-audio/hanyu/v1"
rows=[]
for line in (ROOT/"src/core/curriculum/book-one-practice.ts").read_text(encoding="utf-8").splitlines():
 if re.match(r"^\[\d+,",line): rows.append(json.loads(line.rstrip(",")))
def norm(s):
 return "".join(c for c in unicodedata.normalize("NFKC",s) if c.isalnum())
def spans(file,start,end):
 r=subprocess.run(["ffmpeg","-hide_banner","-ss",str(start),"-i",str(file),"-t",str(end-start),"-af","silencedetect=noise=-35dB:d=0.24","-f","null","-"],capture_output=True,text=True,check=True)
 cur=0;out=[]
 for typ,t in re.findall(r"silence_(start|end): ([0-9.]+)",r.stderr):
  t=float(t)
  if typ=="start":
   if t-cur>.15:out.append((start+cur,start+t))
  else:cur=t
 return out
for n,title,focus,words,lines in rows:
 asr=private/"book-one-asr"/f"l{n}.json"
 if not asr.exists(): continue
 seg=json.loads(asr.read_text(encoding="utf-8"))
 heading=next((r for r in seg if any(x in norm(r["text"]) for x in ["生词","生詞","生瓷","生慈"])),None)
 if not heading: print(n,"missing heading");continue
 # Word timestamps can contain leading pauses; use independent silence boundaries.
 anchor=next((w["end"] for w in heading["words"] if "词" in w["word"] or "詞" in w["word"] or "瓷" in w["word"]),heading["end"])
 end=min(135,next((r["start"] for r in seg if r["start"]>anchor and any(x in norm(r["text"]) for x in ["语音","語音","注释","注釋","语法","語法","练习","練習"])),135))
 if end-anchor<1:continue
 intervals=spans(source/f"l{n}.mp3",anchor,end)
 words_asr=[w for r in seg for w in r.get("words",[]) if w["end"]>anchor and w["start"]<end]
 out=source/f"l{n}-segments";out.mkdir(exist_ok=True)
 manifest={}
 for i,row in enumerate(words.split(";")):
  hanzi=row.split("|")[0]
  candidates=[]
  for a,b in intervals:
   overlapping=[w for w in words_asr if w["end"]>=a+.03 and w["start"]<=b-.03]
   spoken=norm("".join(w["word"] for w in overlapping))
   if spoken==hanzi and overlapping and sum(w["probability"] for w in overlapping)/len(overlapping)>=.64 and .18<=b-a<=2.8:
    candidates.append((a,b))
  if not candidates:continue
  a,b=candidates[0];a=max(anchor,a-.12);b=min(end,b+.18)
  id=f"w-{i}";dest=out/(id+".mp3")
  subprocess.run(["ffmpeg","-hide_banner","-loglevel","error","-y","-ss",str(a),"-i",str(source/f"l{n}.mp3"),"-t",str(b-a),"-c:a","libmp3lame","-b:a","96k",str(dest)],check=True)
  manifest[id]={"hanzi":hanzi,"start":round(a,3),"end":round(b,3),"status":"asr-exact"}
 (out/"manifest.json").write_text(json.dumps(manifest,ensure_ascii=False,indent=2),encoding="utf-8")
 print(n,len(manifest),"/",len(words.split(";")),flush=True)
