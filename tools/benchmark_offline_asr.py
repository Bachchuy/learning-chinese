"""Local, independent ASR feasibility benchmark; no learner audio, upload, or model downloads.
Run with a pre-existing cache / extracted model and private lesson-2 audio.
The expected text is used only AFTER decoding. Not a pronunciation scorer.
"""
import argparse
import hashlib
import json
import os
from pathlib import Path
import sys
import time
import unicodedata
os.environ["HF_HUB_OFFLINE"]="1"
os.environ["TRANSFORMERS_OFFLINE"]="1"
import numpy as np
import psutil
from pronunciation_alignment import REFERENCE_CASES,PROMPTS,decode,signal_gate

def memory():
    info=psutil.Process().memory_info()
    return {"rssMiB":round(info.rss/1048576,1),"peakWorkingSetMiB":round(info.peak_wset/1048576,1) if hasattr(info,"peak_wset") else None}

def create_decoder(backend,model):
    if backend=="whisper":
        from faster_whisper import WhisperModel
        recognizer=WhisperModel(str(model) if model else "small",device="cpu",compute_type="int8",cpu_threads=2,local_files_only=True)
        def run(x):
            segments,_=recognizer.transcribe(x,language="zh",beam_size=2,condition_on_previous_text=False,vad_filter=False)
            return "".join(s.text for s in segments)
        return run,None
    if model is None:raise ValueError("Zipformer requires a local extracted model directory")
    import sherpa_onnx
    names=["encoder-epoch-99-avg-1.int8.onnx","decoder-epoch-99-avg-1.int8.onnx","joiner-epoch-99-avg-1.int8.onnx","tokens.txt"]
    paths=[model/n for n in names]
    if not all(p.is_file() for p in paths):raise ValueError("Incomplete INT8 model")
    manifest=[{"name":p.name,"bytes":p.stat().st_size,"sha256":hashlib.sha256(p.read_bytes()).hexdigest()} for p in paths]
    recognizer=sherpa_onnx.OnlineRecognizer.from_transducer(tokens=str(paths[3]),encoder=str(paths[0]),decoder=str(paths[1]),joiner=str(paths[2]),num_threads=2,sample_rate=16000,feature_dim=80,decoding_method="greedy_search",provider="cpu")
    def run(x):
        stream=recognizer.create_stream()
        stream.accept_waveform(16000,np.concatenate([x,np.zeros(6400,dtype=np.float32)]))
        stream.input_finished()
        while recognizer.is_ready(stream):recognizer.decode_stream(stream)
        return recognizer.get_result(stream)
    return run,manifest

def normalize_content(text):
    # Match the browser pilot: preserve letters, digits and distinct homophones.
    return "".join(c for c in unicodedata.normalize("NFKC",text) if not c.isspace() and not unicodedata.category(c).startswith("P")).translate(str.maketrans({"嗎":"吗","難":"难","漢":"汉","語":"语"}))
def compare(raw,expected):
    actual=normalize_content(raw)
    return "unavailable" if not actual else "match" if actual==normalize_content(expected) else "different"

def main():
    sys.stdout.reconfigure(encoding="utf-8")
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("--backend",choices=["whisper","zipformer"],required=True)
    p.add_argument("--model",type=Path)
    p.add_argument("--lesson2",type=Path,required=True)
    p.add_argument("--repeat",type=int,default=1)
    args=p.parse_args()
    if not 1<=args.repeat<=20:p.error("--repeat must be 1..20")
    before=memory();start=time.perf_counter()
    recognize,manifest=create_decoder(args.backend,args.model)
    startup=round((time.perf_counter()-start)*1000,1);loaded=memory()
    rows=[];first=None
    clips=[(key,decode(args.lesson2,a,b)) for key,a,b,_ in REFERENCE_CASES]
    for repeat in range(args.repeat):
        for key,x in clips:
            signal_gate(x)
            t=time.perf_counter();raw=recognize(x);elapsed=round((time.perf_counter()-t)*1000,1)
            rows.append({"repeat":repeat+1,"prompt":key,"expected":PROMPTS[key],"transcript":raw,"status":compare(raw,PROMPTS[key]),"durationSec":round(len(x)/16000,3),"decodeMs":elapsed,"rtf":round(elapsed/1000/(len(x)/16000),3)})
            if first is None:first=raw
    warm=[r["decodeMs"] for r in rows[1:]]
    metrics={"n":len(rows),"matches":sum(r["status"]=="match" for r in rows),"warmN":len(warm),"warmP50Ms":round(float(np.median(warm)),1),"warmP95Ms":round(float(np.quantile(warm,.95)),1)}
    # Wrong expected prompt: same unconstrained transcript, only comparator changes.
    wrong=compare(first,PROMPTS["l2-b2"])
    try:signal_gate(np.zeros(16000,dtype=np.float32));silence="failed-to-abstain"
    except ValueError:silence="abstained"
    print(json.dumps({"backend":args.backend,"initMs":startup,"memoryBefore":before,"memoryLoaded":loaded,"memoryFinal":memory(),"files":manifest,"metrics":metrics,"cases":rows,"negativeControl":wrong,"silenceControl":silence,"scoringAllowed":False,"notes":"Four textbook clips only; peak working set is process lifetime; native CPU, not WASM/mobile."},ensure_ascii=False))
if __name__=="__main__":main()
