"""Offline Mandarin forced alignment research CLI. No network or automatic publication.
Pinned runtime sherpa-onnx==2.0.2; model zh-aishell3-pinyin from fa-models.
Use explicitly authorized local recordings only. Candidate boundaries are not human annotations.
"""
import argparse, hashlib, json, math, subprocess, sys, time
from pathlib import Path
import numpy as np

MODEL_NAME="zh-aishell3-pinyin"
MODEL_ARCHIVE_SHA="ed74fc6ab0bd051c24765dd79f5b28e83b95684e98940a3c42c86713c699d333"
PROMPTS={
 "l2-a1":"你忙吗","l2-b1":"很忙","l2-a2":"汉语难吗","l2-b2":"不太难",
 "tone-1":"八","tone-2":"白","tone-3":"马","tone-4":"大",
 "sandhi-3":"你好","sandhi-bu":"不是","sandhi-yi":"一个",
 "contrast-1":"妈妈骂马","contrast-2":"四是四十是十",
}
# Existing ASR-derived cues, NOT expert phonetic labels.
REFERENCE_CASES=[
 ("l2-a1",10.95,12.21,[(.14,.40),(.40,.82),(.82,1.08)]),
 ("l2-b1",13.95,14.91,[(.14,.33),(.33,.67)]),
 ("l2-a2",16.66,18.36,[(.14,.42),(.42,.72),(.72,1.26),(1.26,1.52)]),
 ("l2-b2",19.37,20.61,[(.14,.33),(.33,.61),(.61,.91)]),
]
def hanzi(text):
    return "".join(c for c in text if "\u3400"<=c<="\u9fff")
def validate_intervals(rows,duration,expected=None):
    if not math.isfinite(duration) or duration<=0:raise ValueError("Invalid duration")
    previous=0.
    for r in rows:
        a,b=r["start"],r["end"]
        if not isinstance(r["label"],str) or not math.isfinite(a) or not math.isfinite(b) or a<0 or b<=a or b>duration+.025 or a<previous-.0001:
            raise ValueError("Invalid or overlapping interval")
        previous=b
    if expected is not None:
        labels=[r["label"] for r in rows if r["label"]]
        if labels!=list(hanzi(expected)):raise ValueError("Word tier does not exactly cover the expected Hanzi")
    return rows
def decode(path,start=None,end=None):
    cmd=["ffmpeg","-v","error","-i",str(path)]
    if start is not None:cmd+=["-ss",str(start),"-t",str(end-start)]
    else:cmd+=["-t","8.05"]
    pcm=subprocess.check_output(cmd+["-ac","1","-ar","16000","-f","f32le","pipe:1"])
    return np.frombuffer(pcm,dtype="<f4").copy()
def signal_gate(x):
    if len(x)<4000 or len(x)>128800 or not np.isfinite(x).all():raise ValueError("Expected 0.25–8 seconds finite audio")
    if np.sqrt(np.mean(x*x))<.003:raise ValueError("Recording too quiet")
    if np.mean(np.abs(x)>=.995)>=.005:raise ValueError("Recording clipped")
def make_aligner(model):
    import sherpa_onnx
    from importlib.metadata import version
    if version("sherpa-onnx")!="2.0.2":raise RuntimeError("Expected sherpa-onnx==2.0.2")
    for f in ["final.alimdl","lda.mat","tree","lexicon.txt","phones.txt","meta.json"]:
        if not (model/f).is_file():raise ValueError("Incomplete local model package: "+f)
    cfg=sherpa_onnx.ForcedAlignerConfig()
    cfg.model_dir=str(model);cfg.lexicon=str(model/"lexicon.txt")
    return sherpa_onnx.ForcedAligner(cfg)
def align(aligner,x,text):
    signal_gate(x)
    target=hanzi(text)
    if not target or len(target)>40:raise ValueError("Invalid target")
    stream=aligner.create_stream()
    stream.accept_waveform(16000,x)
    begin=time.perf_counter()
    result=aligner.compute(stream,target)
    elapsed=time.perf_counter()-begin
    if len(result.tiers)<2:raise ValueError("Model returned no alignment")
    def read(tier):
        return [{"label":i.text,"start":round(float(i.start),6),"end":round(float(i.end),6)} for i in tier.intervals if i.text]
    words=validate_intervals(read(result.tiers[1]),len(x)/16000,target)
    phones=validate_intervals(read(result.tiers[0]),len(x)/16000)
    if not phones:raise ValueError("No phone intervals")
    return {"stage":"candidate","method":"sherpa-onnx-mfa-gmm","model":MODEL_NAME,"runtime":"2.0.2","target":target,"duration":len(x)/16000,"words":words,"phones":phones,"elapsedSeconds":round(elapsed,4),"contentVerified":False,"humanReviewed":False,"scoringAllowed":False}
# Restricted orthographic equivalences for the pilot prompt inventory only.
# Never equate distinct homophones; do not infer a pronunciation from these forms.
PILOT_VARIANTS=str.maketrans({"嗎":"吗","難":"难","漢":"汉","語":"语","馬":"马","個":"个","媽":"妈","罵":"骂"})
def normalize_content(text):
    return hanzi(text).translate(PILOT_VARIANTS)
def recognize_content(recognizer,x,target):
    # Separate, unconstrained ASR pass: never seed it with the expected text.
    segments,_=recognizer.transcribe(x,language="zh",beam_size=2,condition_on_previous_text=False,vad_filter=False)
    raw="".join(seg.text for seg in segments)
    text=normalize_content(raw)
    return {"status":"match" if text and text==normalize_content(target) else "different" if text else "unavailable","transcript":raw,"normalizedTranscript":text,"provesPronunciation":False}

def benchmark(aligner,source,recognizer=None):
    rows=[];errors=[]
    for key,a,b,asr in REFERENCE_CASES:
        x=decode(source,a,b)
        result=align(aligner,x,PROMPTS[key])
        content=recognize_content(recognizer,x,PROMPTS[key]) if recognizer else None
        err=[abs(r[k]-t)*1000 for r,pair in zip(result["words"],asr) for k,t in zip(("start","end"),pair)]
        errors.extend(err)
        rows.append({"prompt":key,"words":len(result["words"]),"phones":len(result["phones"]),"duration":result["duration"],"elapsedSeconds":result["elapsedSeconds"],"medianAsrDisagreementMs":round(float(np.median(err)),1),"intervals":result["words"],"contentCheck":content})
    negative=None
    if recognizer:
        x=decode(source,REFERENCE_CASES[0][1],REFERENCE_CASES[0][2]);wrong=PROMPTS["l2-b2"]
        content=recognize_content(recognizer,x,wrong)
        try:
            forced=align(aligner,x,wrong);negative={"forcedIntervals":len(forced["words"]),"target":wrong,"contentCheck":content,"scoringAllowed":False}
        except ValueError as e:negative={"forcedIntervals":0,"error":str(e),"contentCheck":content,"scoringAllowed":False}
    return {"negativeControl":negative,"cases":rows,"boundaryCount":len(errors),"medianAsrDisagreementMs":round(float(np.median(errors)),1),"p90AsrDisagreementMs":round(float(np.quantile(errors,.9)),1),"reference":"existing ASR estimates; not ground truth","scoringAllowed":False}
def main():
    sys.stdout.reconfigure(encoding="utf-8")
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("--model",type=Path,required=True)
    p.add_argument("--archive",type=Path,help="Optional original downloaded archive; verify published SHA256")
    p.add_argument("--benchmark-l2",type=Path)
    p.add_argument("--audio",type=Path);p.add_argument("--prompt",choices=PROMPTS)
    p.add_argument("--output",type=Path,help="Explicit local output file; never use tracked repository for learner data")
    p.add_argument("--content-check",action="store_true",help="Use cached faster-whisper small CPU model, offline only")
    args=p.parse_args()
    if args.archive and hashlib.sha256(args.archive.read_bytes()).hexdigest()!=MODEL_ARCHIVE_SHA:raise ValueError("Model archive hash mismatch")
    if bool(args.benchmark_l2)==bool(args.audio):p.error("Select exactly one of --benchmark-l2 or --audio")
    if args.audio and not args.prompt:p.error("--audio requires --prompt")
    aligner=make_aligner(args.model.resolve())
    recognizer=None
    if args.content_check:
        from faster_whisper import WhisperModel
        recognizer=WhisperModel("small",device="cpu",compute_type="int8",cpu_threads=2,local_files_only=True)
    if args.benchmark_l2:result=benchmark(aligner,args.benchmark_l2,recognizer)
    else:
        x=decode(args.audio)
        result=align(aligner,x,PROMPTS[args.prompt])
        if recognizer:result["contentCheck"]=recognize_content(recognizer,x,PROMPTS[args.prompt])
        result["promptId"]=args.prompt;result["audioSha256"]=hashlib.sha256(args.audio.read_bytes()).hexdigest()
    if args.output:
        out=args.output.resolve()
        repo=Path(__file__).resolve().parents[1]
        if out.is_relative_to(repo):raise ValueError("Private output must be outside the repository")
        with out.open("x",encoding="utf-8") as f:json.dump(result,f,ensure_ascii=False,indent=2)
    print(json.dumps(result,ensure_ascii=False))
if __name__=="__main__":main()
