"""Import verified open-licensed human Mandarin recordings for lesson 1.
No TTS, no textbook recordings. Requires network, ffmpeg, ffprobe.
Only replaces the v2 asset directory after all clips pass validation.
"""
import hashlib
import json
import pathlib
import re
import subprocess
import tempfile
import urllib.parse
import urllib.request
import urllib.error
import time
import sys
CACHED_ONLY='--cached-only' in sys.argv

ROOT=pathlib.Path(__file__).resolve().parents[1]
OUT=ROOT/"public/audio/hanyu/v1/l1-native-v2"
USER_AGENT="NunepahoAudioResearch/2.0 (educational source verification)"
# Each tuple is (filename, exact expected reading/word, expected credit).
BEIJING="Wei Gao, Vion Nicolas"
LIAONING="Yue Tan"
SOURCES={
 "ni": [("Zh-nǐ.ogg","你",BEIJING)],
 "hao": [("Zh-hǎo.ogg","好",BEIJING)],
 "nihao": [("Zh nǐ hǎo.ogg","你好","Sjors Provoost")],
 "bai": [("Zh-bái.ogg","白",BEIJING)],
 "ma": [("Zh-mǎ.ogg","马",BEIJING)],
 "tone1": [("Zh-jī.ogg","鸡",BEIJING)],
 "tone2": [("Zh-jí.ogg","急",BEIJING)],
 "tone3": [("Zh-jǐ.ogg","几",BEIJING)],
 "tone4": [("Zh-jì.ogg","记",BEIJING)],
 "bp": [("Zh-bǎo.ogg","饱",BEIJING),("Zh-pǎo.ogg","跑",BEIJING)],
 "dt": [("Zh-dài.ogg","带",BEIJING),("Zh-tài.ogg","太",BEIJING)],
 "gk": [("Zh-gù.ogg","故",LIAONING),("Zh-kù.ogg","库",LIAONING)],
}
ALLOWED={"CC BY 2.0 fr":"https://creativecommons.org/licenses/by/2.0/fr/",
         "CC BY-SA 3.0 us":"https://creativecommons.org/licenses/by-sa/3.0/us/",
         "CC BY-SA 3.0":"https://creativecommons.org/licenses/by-sa/3.0/"}
def get(url):
    cache=ROOT.parent/"_private-curriculum"/"native-audio-cache"
    cache.mkdir(parents=True,exist_ok=True)
    path=cache/hashlib.sha256(url.encode()).hexdigest()
    if path.exists(): return path.read_bytes()
    if CACHED_ONLY: raise FileNotFoundError(url)
    request=urllib.request.Request(url,headers={"User-Agent":USER_AGENT})
    for attempt in range(3):
        time.sleep(4)
        try:
            with urllib.request.urlopen(request,timeout=30) as response:
                payload=response.read()
            path.write_bytes(payload)
            return payload
        except urllib.error.HTTPError as e:
            if e.code!=429 or attempt==2: raise
            delay=max(20,int(e.headers.get("Retry-After","20")) if e.headers.get("Retry-After","20").isdigit() else 60)
            print("Rate limited; respecting retry-after",delay,flush=True)
            time.sleep(delay)
    raise RuntimeError("Download failed")
def ff(*args):
    subprocess.run(["ffmpeg","-hide_banner","-loglevel","error","-y",*map(str,args)],check=True)
def metrics(path):
    raw=subprocess.check_output(["ffprobe","-v","error","-show_entries","format=duration:stream=codec_name,sample_rate,channels","-of","json",str(path)])
    d=json.loads(raw); duration=float(d["format"]["duration"])
    r=subprocess.run(["ffmpeg","-hide_banner","-i",str(path),"-af","volumedetect","-f","null","-"],capture_output=True,text=True,check=True)
    peak=float(re.search(r"max_volume: ([-.0-9]+) dB",r.stderr).group(1))
    mean=float(re.search(r"mean_volume: ([-.0-9]+) dB",r.stderr).group(1))
    assert 0.65<=duration<=6,(path,duration)
    assert -20<=peak<=-0.1 and mean>=-40,(path,peak,mean)
    return {"seconds":round(duration,3),"peakDb":peak,"meanDb":mean,"sha256":hashlib.sha256(path.read_bytes()).hexdigest()}
def main():
    all_sources=[x for group in SOURCES.values() for x in group]
    params=dict(action="query",titles="|".join("File:"+x[0] for x in all_sources),prop="imageinfo",iiprop="url|extmetadata",format="json",redirects=1)
    pages=json.loads(get("https://commons.wikimedia.org/w/api.php?"+urllib.parse.urlencode(params)))["query"]["pages"]
    pages={p["title"].removeprefix("File:"):p for p in pages.values()}
    manifest={}
    with tempfile.TemporaryDirectory() as temp:
        temp=pathlib.Path(temp)
        for key,group in SOURCES.items():
            if CACHED_ONLY and any(not (ROOT.parent/'_private-curriculum'/'native-audio-cache'/hashlib.sha256(pages[f]['imageinfo'][0]['url'].split('?')[0].encode()).hexdigest()).exists() for f,_,_ in group):
                print('SKIP missing source',key,flush=True)
                continue
            wavs=[]; credits=[]
            for i,(filename,expected,author) in enumerate(group):
                p=pages[filename]; info=p["imageinfo"][0]; meta=info["extmetadata"]
                license=meta["LicenseShortName"]["value"]
                assert license in ALLOWED and meta["Artist"]["value"]==author,(filename,license,meta["Artist"])
                assert expected in meta["ImageDescription"]["value"],(filename,expected)
                url=info["url"].split("?")[0]
                source=temp/(key+str(i)+".ogg");source.write_bytes(get(url))
                assert source.read_bytes()[:4]==b"OggS"
                wav=temp/(key+str(i)+".wav")
                # Keep complete original utterance, no cutting or speed distortion.
                ff("-i",source,"-af","volume=-2dB","-ar","44100","-ac","1",wav)
                wavs.append(wav)
                credits.append({"file":filename,"word":expected,"author":author,"license":license,"licenseUrl":ALLOWED[license],"source":"https://commons.wikimedia.org/wiki/File:"+urllib.parse.quote(filename),"originalUrl":url})
            dest=temp/(key+".mp3")
            if len(wavs)==1:
                ff("-i",wavs[0],"-af","apad=pad_dur=0.12","-c:a","libmp3lame","-b:a","96k",dest)
            else:
                ff("-i",wavs[0],"-i",wavs[1],"-f","lavfi","-t","0.45","-i","anullsrc=r=44100:cl=mono","-filter_complex","[0:a][2:a][1:a]concat=n=3:v=0:a=1[a]","-map","[a]","-c:a","libmp3lame","-b:a","96k",dest)
            manifest[key]={"sources":credits,"edits":"MP3 conversion, -2dB gain, mono 44.1kHz; 120ms tail padding for singles or 450ms gap for pairs",**metrics(dest)}
            print(key,manifest[key]["seconds"],manifest[key]["peakDb"],flush=True)
        OUT.mkdir(parents=True,exist_ok=True)
        for key in manifest: (OUT/(key+".mp3")).write_bytes((temp/(key+".mp3")).read_bytes())
        (OUT/"credits.json").write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    print("Imported",len(manifest),"verified clips")
if __name__=="__main__": main()
