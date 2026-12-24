"""Local streaming Zipformer preview; bounded sessions, no disk audio or transcript logs."""
import argparse, hashlib, secrets, time, re
from pathlib import Path
from urllib.parse import urlsplit,parse_qs
import numpy as np
from local_asr_service import Handler as BaseHandler,LocalServer,PINNED
import sherpa_onnx
from pronunciation_alignment import signal_gate
from benchmark_offline_asr import memory

PORT=3110
RATE=16000
MAX=127680 # 7.98 seconds, compatible with experimental tone service
class Session:
 def __init__(self,recognizer):
  self.stream=recognizer.create_stream();self.chunks=[];self.n=0;self.seq=0;self.touched=time.monotonic()
class Handler(BaseHandler):
 def valid_origin(self):
  h=self.headers
  return self.client_address[0]=="127.0.0.1" and h.get_all("Host")==[f"127.0.0.1:{PORT}"] and h.get_all("Origin") in [["http://127.0.0.1:3107"],["http://localhost:3107"]] and not any(h.get(k) is not None for k in ("Forwarded","X-Forwarded-For","X-Forwarded-Host","Transfer-Encoding"))
 def do_OPTIONS(self):
  if not self.valid_origin() or urlsplit(self.path).path not in ("/start","/chunk","/finish","/cancel") or self.headers.get("Access-Control-Request-Method")!="POST" or {v.strip().lower() for v in self.headers.get("Access-Control-Request-Headers","").split(",")}!={"content-type","x-local-live"}:self.reply(403);return
  self.send_response(204);self.send_header("Access-Control-Allow-Origin",self.headers["Origin"]);self.send_header("Vary","Origin");self.send_header("Access-Control-Allow-Methods","POST");self.send_header("Access-Control-Allow-Headers","Content-Type, X-Local-Live")
  if self.headers.get("Access-Control-Request-Private-Network")=="true":self.send_header("Access-Control-Allow-Private-Network","true")
  self.send_header("Cache-Control","no-store");self.end_headers();self.close_connection=True
 def do_POST(self):
  if not self.valid_origin() or self.headers.get_all("X-Local-Live")!=["1"]:self.reply(403);return
  if self.headers.get_all("Content-Type")!=["application/octet-stream"]:self.reply(415,{"error":"format"},True);return
  try:
   u=urlsplit(self.path);q=parse_qs(u.query,strict_parsing=True,max_num_fields=2);action=u.path
   n=self.headers.get_all("Content-Length") or []
   if len(n)!=1 or len(n[0])>6 or not n[0].isdigit() or int(n[0])>19200:raise ValueError("size")
   size=int(n[0])
   if action!="/chunk" and size:raise ValueError("body")
   if action=="/chunk" and (not size or size%2):raise ValueError("body")
   rec=self.server.recognizer;sessions=self.server.sessions
   self.server.prune()
   if action=="/start":
    if q:raise ValueError("query")
    if len(sessions)>=2:self.reply(429,{"error":"busy"},True);return
    sid=secrets.token_hex(16);sessions[sid]=Session(rec);self.server.last_use=time.monotonic()
    self.reply(200,{"session":sid,"scoringAllowed":False},True);return
   if action not in ("/chunk","/finish","/cancel") or set(q)!=({"id","seq"} if action=="/chunk" else {"id"}) or any(len(v)!=1 for v in q.values()):raise ValueError("query")
   sid=q["id"][0]
   if not re.fullmatch("[0-9a-f]{32}",sid):raise ValueError("id")
   s=sessions.get(sid)
   if action=="/cancel":
    sessions.pop(sid,None);self.reply(200,{"scoringAllowed":False},True);return
   if s is None:self.reply(409,{"error":"expired"},True);return
   if action=="/chunk":
    if q["seq"][0]!=str(s.seq) or s.n+size//2>MAX:raise ValueError("sequence")
    data=self.rfile.read(size)
    if len(data)!=size:raise ValueError("length")
    x=np.frombuffer(data,dtype="<i2").astype(np.float32)/32768
    s.chunks.append(x);s.n+=len(x);s.seq+=1
    s.stream.accept_waveform(RATE,x)
   else:
    sessions.pop(sid,None)
    x=np.concatenate(s.chunks) if s.chunks else np.zeros(0,dtype=np.float32)
    signal_gate(x)
    s.stream.accept_waveform(RATE,np.zeros(6400,dtype=np.float32));s.stream.input_finished()
   start=time.perf_counter()
   while rec.is_ready(s.stream):rec.decode_stream(s.stream)
   transcript=rec.get_result(s.stream)
   if not isinstance(transcript,str) or len(transcript)>256:raise ValueError("result")
   s.touched=self.server.last_use=time.monotonic()
   self.reply(200,{"transcript":transcript,"final":action=="/finish","samples":s.n,"decodeMs":round((time.perf_counter()-start)*1000,1),"scoringAllowed":False},True)
  except (BrokenPipeError,ConnectionResetError):pass
  except ValueError:self.reply(422,{"error":"input"},True)
  except Exception:self.reply(500,{"error":"recognition"},True)
class Server(LocalServer):
 def prune(self):
  now=time.monotonic()
  for k,s in list(self.sessions.items()):
   if now-s.touched>25:self.sessions.pop(k,None)
def main():
 p=argparse.ArgumentParser();p.add_argument("--model",type=Path,required=True);p.add_argument("--idle",type=int,default=600);a=p.parse_args()
 for name,digest in PINNED.items():
  path=a.model/name
  with path.open("rb") as f:
   if hashlib.file_digest(f,"sha256").hexdigest()!=digest:raise ValueError("Model mismatch")
 paths=[str(a.model/n) for n in PINNED]
 with Server(("127.0.0.1",PORT),Handler) as server:
  server.recognizer=sherpa_onnx.OnlineRecognizer.from_transducer(tokens=paths[3],encoder=paths[0],decoder=paths[1],joiner=paths[2],num_threads=2,sample_rate=RATE,feature_dim=80,decoding_method="greedy_search",provider="cpu")
  server.sessions={};server.timeout=1;server.last_use=time.monotonic()
  print("LIVE ready",memory(),flush=True)
  while time.monotonic()-server.last_use<a.idle:
   server.handle_request();server.prune()
if __name__=="__main__":main()
