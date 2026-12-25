"""Fetch only the pinned INT8 files into a private directory, never the repo."""
import argparse
from pathlib import Path
import hashlib
import json
from huggingface_hub import hf_hub_download
REPO="csukuangfj/sherpa-onnx-streaming-zipformer-zh-14M-2023-02-23"
REV="204ad334e2e683fd295359930cc16fc0432a23ac"
FILES=["encoder-epoch-99-avg-1.int8.onnx","decoder-epoch-99-avg-1.int8.onnx","joiner-epoch-99-avg-1.int8.onnx","tokens.txt"]
def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--dest",type=Path,required=True)
    dest=parser.parse_args().dest.resolve()
    if dest.is_relative_to(Path(__file__).resolve().parents[1]):raise ValueError("Use private directory outside repository")
    dest.mkdir(parents=True,exist_ok=True)
    result=[]
    for name in FILES:
        path=Path(hf_hub_download(REPO,name,revision=REV,local_dir=dest))
        result.append({"name":name,"bytes":path.stat().st_size,"sha256":hashlib.sha256(path.read_bytes()).hexdigest()})
        print(name, result[-1]["bytes"],flush=True)
    (dest/"model-manifest.json").write_text(json.dumps({"repo":REPO,"revision":REV,"files":result},indent=2),encoding="utf-8")
if __name__=="__main__":main()
