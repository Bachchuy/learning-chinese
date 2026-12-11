"""Private research manifest audit. No data collection, transmission or identity lookup."""
import argparse, hashlib, json, re, wave
from pathlib import Path
from pronunciation_alignment import PROMPTS

FIELDS={"recordingId","speakerId","promptId","split","take","deviceClass","recordingDate","relativeAudioPath","sha256","consentVersion","consentConfirmed","withdrawalStatus","sampleRate","duration"}
ID=re.compile(r"^[a-zA-Z0-9_-]{8,64}$")
def validate(rows,root,verify_audio=True):
    root=Path(root).resolve();repo=Path(__file__).resolve().parents[1]
    if root.is_relative_to(repo):raise ValueError("Private data root must be outside repository")
    if not rows:raise ValueError("Empty manifest")
    speakers={};ids=set();takes=set();hashes=set();counts={}
    for r in rows:
        if set(r)!=FIELDS:raise ValueError("Unexpected or missing fields")
        rid,sid,split=r["recordingId"],r["speakerId"],r["split"]
        if not isinstance(rid,str) or not isinstance(sid,str) or not ID.fullmatch(rid) or not ID.fullmatch(sid):raise ValueError("Invalid pseudonymous identifier")
        if rid in ids:raise ValueError("Duplicate recording identifier")
        ids.add(rid)
        if split not in ("development","calibration","holdout"):raise ValueError("Invalid split")
        if sid in speakers and speakers[sid]!=split:raise ValueError("Speaker leakage between splits")
        speakers[sid]=split
        if r["consentConfirmed"] is not True or r["withdrawalStatus"]!="active" or not isinstance(r["consentVersion"],str) or not r["consentVersion"].strip():raise ValueError("Consent missing or withdrawn")
        if r["promptId"] not in PROMPTS or type(r["take"]) is not int or not 1<=r["take"]<=20:raise ValueError("Unknown prompt or take")
        if r["deviceClass"] not in ("phone","laptop","headset","external-mic","other"):raise ValueError("Invalid device class")
        if not isinstance(r["recordingDate"],str) or not re.fullmatch(r"\d{4}-\d{2}",r["recordingDate"]):raise ValueError("Use coarse recording month YYYY-MM")
        key=(sid,r["promptId"],r["take"])
        if key in takes:raise ValueError("Duplicate speaker/prompt/take")
        takes.add(key)
        h=r["sha256"]
        if not isinstance(h,str) or not re.fullmatch("[0-9a-f]{64}",h) or h in hashes:raise ValueError("Invalid or duplicate audio hash")
        hashes.add(h)
        rel=Path(r["relativeAudioPath"])
        p=(root/rel).resolve()
        if rel.is_absolute() or not p.is_relative_to(root) or p.suffix.lower()!=".wav":raise ValueError("Unsafe audio path")
        rate,duration=r["sampleRate"],r["duration"]
        if type(rate) is not int or not 8000<=rate<=192000 or type(duration) not in (float,int) or not .25<=duration<=8:raise ValueError("Invalid sample dimensions")
        if verify_audio:
            if p.stat().st_size>4_000_000:raise ValueError("Audio exceeds size budget")
            if hashlib.sha256(p.read_bytes()).hexdigest()!=h:raise ValueError("Audio hash mismatch")
            with wave.open(str(p),"rb") as w:
                if w.getnchannels()!=1 or w.getsampwidth()!=2 or w.getframerate()!=rate or abs(w.getnframes()/rate-duration)>.01:raise ValueError("WAV metadata mismatch")
        counts[split]=counts.get(split,0)+1
    return {"recordings":len(ids),"speakers":len(speakers),"recordingsBySplit":counts,"speakersBySplit":{s:list(speakers.values()).count(s) for s in counts},"allThreeSplits":len(counts)==3,"audioVerified":verify_audio,"scoringAllowed":False}
def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument("manifest",type=Path);p.add_argument("--root",type=Path,required=True)
    a=p.parse_args()
    if a.manifest.resolve().is_relative_to(Path(__file__).resolve().parents[1]):raise ValueError("Private manifest must be outside repository")
    rows=[json.loads(line) for line in a.manifest.read_text(encoding="utf-8").splitlines() if line.strip()]
    print(json.dumps(validate(rows,a.root)))
if __name__=="__main__":main()
