"""Local reference comparison; no source audio or per-frame contours are published.
Requires numpy, praat-parselmouth, ffmpeg and project npm dependencies.
Praat raw autocorrelation is an independent reference, not ground truth.
"""
import json, subprocess, sys
from pathlib import Path
import numpy as np
import parselmouth
ROOT=Path(__file__).resolve().parents[1]
def main():
    source=Path(sys.argv[1]).resolve()
    clips=[arg for arg in sys.argv[2:] if arg!="--gate"]
    gate="--gate" in sys.argv[2:]
    rows=json.loads(subprocess.check_output(["node",str(ROOT/"node_modules/tsx/dist/cli.mjs"),str(ROOT/"tools/pitch-reference.ts"),str(source),*clips],cwd=ROOT))
    allerr=[]; gross=0; matched=0; ref_count=0; disagreement=0; total=0; false_voiced=0; ref_unvoiced=0
    for row in rows:
        pcm=subprocess.check_output(["ffmpeg","-v","error","-i",str(source/(row["clip"]+".mp3")),"-ac","1","-ar","16000","-f","f32le","pipe:1"])
        sound=parselmouth.Sound(np.frombuffer(pcm,dtype="<f4").astype(float),sampling_frequency=16000)
        ref=sound.to_pitch_ac(time_step=.01,pitch_floor=55,pitch_ceiling=650)
        ts=ref.xs();hz=ref.selected_array["frequency"];errors=[];r=m=v=0
        for point in row["points"]:
            i=int(np.argmin(abs(ts-point["time"])))
            if abs(ts[i]-point["time"])>.012:continue
            truth=float(hz[i]);actual=point["hz"];total+=1
            if truth>0:r+=1;ref_count+=1
            else:
                ref_unvoiced+=1
                if actual:false_voiced+=1
            if bool(truth>0)!=bool(actual):v+=1;disagreement+=1
            if truth>0 and actual:
                err=abs(12*np.log2(actual/truth));errors.append(float(err));allerr.append(float(err));m+=1;matched+=1
                gross+=int(abs(actual/truth-1)>.2)
        print(row["clip"],"reference_voiced",r,"matched",m,"voicing_disagreement",v,"median_error_st",round(float(np.median(errors)),3) if errors else None)
    summary={"clips":len(rows),"matched_frames":matched,"reference_voiced_frames":ref_count,"compared_frames":total,"median_abs_semitones":round(float(np.median(allerr)),3) if allerr else None,"p90_abs_semitones":round(float(np.quantile(allerr,.9)),3) if allerr else None,"gross_error_pct":round(100*gross/max(1,matched),2),"voicing_disagreement_pct":round(100*disagreement/max(1,total),2),"praat_version":parselmouth.PRAAT_VERSION}
    summary["reference_voiced_recall_pct"]=round(100*matched/max(1,ref_count),2)
    summary["false_voiced_pct"]=round(100*false_voiced/max(1,ref_unvoiced),2)
    summary["voiced_precision_pct"]=round(100*matched/max(1,matched+false_voiced),2)
    summary["algorithm"]="adaptive-yin" if "--yin" in clips else "multi-candidate-nccf"
    # Proposed engineering targets, not clinical or pedagogical certification.
    checks={"median":bool(allerr) and float(np.median(allerr))<=.1,"p90":bool(allerr) and float(np.quantile(allerr,.9))<=.5,"gross":matched>0 and gross/matched<=.01,"recall":ref_count>0 and matched/ref_count>=.97}
    summary["gate_checks"]=checks
    summary["gate_pass"]=all(checks.values())
    print(json.dumps(summary))
    if gate and not summary["gate_pass"]:sys.exit(2)
if __name__=="__main__":main()
