import tempfile, unittest, hashlib, wave
from pathlib import Path
from validate_pronunciation_manifest import validate
def row(rid="record0001",speaker="speaker001",split="development",h="a"*64):
    return dict(recordingId=rid,speakerId=speaker,promptId="l2-a1",split=split,take=1,deviceClass="phone",recordingDate="2026-12",relativeAudioPath=rid+".wav",sha256=h,consentVersion="v1",consentConfirmed=True,withdrawalStatus="active",sampleRate=16000,duration=.5)
class ManifestTests(unittest.TestCase):
    def test_speaker_disjoint(self):
        with tempfile.TemporaryDirectory() as d:
            a,b=row(),row("record0002",split="holdout",h="b"*64)
            with self.assertRaisesRegex(ValueError,"Speaker leakage"):validate([a,b],d,False)
    def test_consent_and_path(self):
        with tempfile.TemporaryDirectory() as d:
            for patch in (dict(consentConfirmed=False),dict(withdrawalStatus="withdrawn"),dict(relativeAudioPath="../outside.wav"),dict(realName="unexpected")):
                with self.assertRaises(ValueError):validate([{**row(),**patch}],d,False)
    def test_wav_hash_and_split(self):
        with tempfile.TemporaryDirectory() as d:
            a=row();p=Path(d)/a["relativeAudioPath"]
            with wave.open(str(p),"wb") as w:w.setparams((1,2,16000,8000,"NONE","not compressed"));w.writeframes(b"\0\0"*8000)
            a["sha256"]=hashlib.sha256(p.read_bytes()).hexdigest()
            self.assertTrue(validate([a],d)["audioVerified"])
            p.write_bytes(p.read_bytes()+b"bad")
            with self.assertRaisesRegex(ValueError,"hash mismatch"):validate([a],d)
if __name__=="__main__":unittest.main()
