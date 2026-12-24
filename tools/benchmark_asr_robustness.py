"""Deterministic stress tests on four authorized textbook clips, not learner validation."""
import argparse,json,time,sys
from pathlib import Path
import run_zipformer_native
from benchmark_offline_asr import create_decoder,compare,memory
from pronunciation_alignment import REFERENCE_CASES,PROMPTS,decode,signal_gate
import numpy as np

def noise_at(x,snr,rng):
    noise=rng.normal(0,1,len(x)).astype(np.float32)
    noise*=np.sqrt(np.mean(x*x)/np.mean(noise*noise))*10**(-snr/20)
    return np.clip(x+noise,-.98,.98)

def main():
    sys.stdout.reconfigure(encoding="utf-8")
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("--model",type=Path,required=True)
    p.add_argument("--lesson2",type=Path,required=True)
    args=p.parse_args()
    rng=np.random.default_rng(1490)
    recognize,_=create_decoder("zipformer",args.model)
    cases=[]
    for key,a,b,_ in REFERENCE_CASES:
        x=decode(args.lesson2,a,b)
        variants={"clean":x,"noise20":noise_at(x,20,rng),"noise10":noise_at(x,10,rng),"noise0":noise_at(x,0,rng),"quiet":x*.001,"clipped":np.clip(x*100,-1,1),"silence":np.zeros_like(x),"truncated":x[:len(x)//2],"noise_only":rng.normal(0,.05,len(x)).astype(np.float32)}
        for variant,y in variants.items():
            try:signal_gate(y)
            except ValueError:
                cases.append({"prompt":key,"variant":variant,"status":"rejected"})
                continue
            t=time.perf_counter();raw=recognize(y)
            cases.append({"prompt":key,"variant":variant,"status":compare(raw,PROMPTS[key]),"transcript":raw,"wrongTargetsMatched":sum(compare(raw,PROMPTS[k])=="match" for k,_,_,_ in REFERENCE_CASES if k!=key),"ms":round((time.perf_counter()-t)*1000,1)})
    summary={}
    for row in cases:
        counts=summary.setdefault(row["variant"],{})
        counts[row["status"]]=counts.get(row["status"],0)+1
    print(json.dumps({"summary":summary,"cases":cases,"memory":memory(),"scope":"Synthetic perturbations of four clips; not real-world accuracy or tone assessment."},ensure_ascii=False))
if __name__=="__main__":main()
